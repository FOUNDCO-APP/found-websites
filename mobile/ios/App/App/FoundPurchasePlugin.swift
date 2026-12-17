import Foundation
import StoreKit
import UIKit
import Capacitor

/// Apple in-app subscriptions for Found plans (StoreKit 2, Dec 17).
/// The dashboard shows the plans and asks this plugin to buy one. Found's
/// server then checks the purchase with Apple and turns the plan on.
///
/// products({ ids })                   { products: [{ id, name, price, trialDays, trialEligible }] }
/// purchase({ id, accountToken })      { status: "purchased" | "pending" | "cancelled", jws?, transactionId? }
/// restore()                           { purchases: [{ productId, transactionId, jws }] } after asking Apple
/// current()                           same list, without asking Apple to refresh
/// manage()                            opens Apple's Manage Subscription sheet
/// event "transaction"                 a renewal or a purchase approved later (Ask to Buy)
@objc(FoundPurchasePlugin)
public class FoundPurchasePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FoundPurchasePlugin"
    public let jsName = "FoundPurchase"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "products", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "current", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "manage", returnType: CAPPluginReturnPromise)
    ]

    private var updatesTask: Task<Void, Never>?

    public override func load() {
        // Renewals and purchases approved outside the app arrive here.
        updatesTask = Task.detached { [weak self] in
            for await result in Transaction.updates {
                guard case .verified(let transaction) = result else { continue }
                let data = FoundPurchasePlugin.describe(transaction, jws: result.jwsRepresentation)
                await transaction.finish()
                DispatchQueue.main.async {
                    self?.notifyListeners("transaction", data: data, retainUntilConsumed: true)
                }
            }
        }
    }

    deinit {
        updatesTask?.cancel()
    }

    @objc func products(_ call: CAPPluginCall) {
        let ids = (call.getArray("ids") ?? []).compactMap { $0 as? String }
        Task {
            do {
                let found = try await Product.products(for: ids)
                var list: [[String: Any]] = []
                for product in found {
                    var item: [String: Any] = [
                        "id": product.id,
                        "name": product.displayName,
                        "price": product.displayPrice,
                        "trialDays": 0,
                        "trialEligible": false
                    ]
                    if let subscription = product.subscription,
                       let offer = subscription.introductoryOffer,
                       offer.paymentMode == .freeTrial {
                        item["trialDays"] = FoundPurchasePlugin.days(offer.period)
                        item["trialEligible"] = await subscription.isEligibleForIntroOffer
                    }
                    list.append(item)
                }
                call.resolve(["products": list])
            } catch {
                call.reject("Plans couldn't load from the App Store.", "PRODUCTS_FAILED", error)
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else {
            call.reject("Missing plan.", "BAD_REQUEST")
            return
        }
        let token = call.getString("accountToken").flatMap { UUID(uuidString: $0) }
        Task {
            do {
                guard let product = try await Product.products(for: [id]).first else {
                    call.reject("That plan isn't available right now.", "NOT_FOUND")
                    return
                }
                var options: Set<Product.PurchaseOption> = []
                if let token { options.insert(.appAccountToken(token)) }
                let result = try await product.purchase(options: options)
                switch result {
                case .success(let verification):
                    switch verification {
                    case .verified(let transaction):
                        var data = FoundPurchasePlugin.describe(transaction, jws: verification.jwsRepresentation)
                        data["status"] = "purchased"
                        await transaction.finish()
                        call.resolve(data)
                    case .unverified:
                        call.reject("Apple couldn't confirm that purchase.", "UNVERIFIED")
                    }
                case .userCancelled:
                    call.resolve(["status": "cancelled"])
                case .pending:
                    call.resolve(["status": "pending"])
                @unknown default:
                    call.resolve(["status": "cancelled"])
                }
            } catch {
                call.reject("The purchase didn't go through.", "PURCHASE_FAILED", error)
            }
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        Task {
            // Asks Apple for the latest purchases (may ask for the Apple ID password).
            try? await AppStore.sync()
            call.resolve(["purchases": await FoundPurchasePlugin.entitlements()])
        }
    }

    @objc func current(_ call: CAPPluginCall) {
        Task {
            call.resolve(["purchases": await FoundPurchasePlugin.entitlements()])
        }
    }

    @objc func manage(_ call: CAPPluginCall) {
        Task {
            let scene = await MainActor.run { self.bridge?.viewController?.view.window?.windowScene }
            guard let scene else {
                call.reject("Couldn't open Apple's subscription page.", "NO_WINDOW")
                return
            }
            do {
                try await AppStore.showManageSubscriptions(in: scene)
                call.resolve()
            } catch {
                call.reject("Couldn't open Apple's subscription page.", "MANAGE_FAILED", error)
            }
        }
    }

    private static func entitlements() async -> [[String: Any]] {
        var list: [[String: Any]] = []
        for await result in Transaction.currentEntitlements {
            guard case .verified(let transaction) = result else { continue }
            guard transaction.productType == .autoRenewable else { continue }
            list.append(describe(transaction, jws: result.jwsRepresentation))
        }
        return list
    }

    private static func describe(_ transaction: Transaction, jws: String) -> [String: Any] {
        [
            "productId": transaction.productID,
            "transactionId": String(transaction.id),
            "originalTransactionId": String(transaction.originalID),
            "jws": jws
        ]
    }

    private static func days(_ period: Product.SubscriptionPeriod) -> Int {
        switch period.unit {
        case .day: return period.value
        case .week: return period.value * 7
        case .month: return period.value * 30
        case .year: return period.value * 365
        @unknown default: return period.value
        }
    }
}
