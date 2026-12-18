# FoundCo App Store submission kit

**Dec 16, 2026: submitted (build 127) at 4:13 PM Arizona, then canceled by Shawn to add Apple in-app payments before launch. Resubmit with the new build; set Version Release to Manual first.** The kit below includes updates for the next submission. Confirm the current settings in App Store Connect.

Drafted December 15, 2026. Paste each block into App Store Connect. Fix anything that isn't accurate before you submit.

## 1. Reviewer sign-in (App Review Information)

- Sign-in required: Yes
- Username: review@foundco.app
- Password: the one you set (see "Set up the reviewer password" below)
- Contact: Shawn Lopez, Found Co Apps LLC, your phone and email

Demo business: "Audio Pro" at demo-audio.foundco.app. It is a separate test business, hidden from Google, comped (no billing). It has 3 sample estimate requests, a job with 6 photos ("Spring Concert Sound" for Maria Gonzalez), a draft $9,565.60 estimate #1001 (6 work lines, each with details, plus "About this job" with measurements) and 16 photos and videos. All customer names, phones and emails are made up.

### Set up the reviewer password (one time, about 2 minutes)

1. In the FoundCo app (or my.foundco.app), sign out.
2. Tap "Forgot password?" and enter review@foundco.app.
3. The code goes to review@foundco.app (the Namecheap catch-all delivers it to your inbox). Type it in.
4. Choose a password, Save. Sign out and sign back in once to confirm.
5. Put that password in App Store Connect only.

## 2. Review Notes

> FoundCo lets small business owners run their business website and customer requests from their phone. The website is a live service (my.foundco.app), and the app adds native iPhone features:
>
> 1. Camera: tap the camera button on Home. FoundCo has its own photo and video camera (zoom, flash, 16:9 / 4:3 / 1:1). Photos save on the phone first and upload in the background, even with no signal.
> 2. Face ID: sign in with the demo account, then accept "Sign in with Face ID next time?". Sign out and the next sign-in uses Face ID.
> 3. Push notifications: on Home, tap "Turn on" in the "Know the moment a lead comes in" card (or tap the gear at the top right of Home, then App settings > New lead alerts). A new customer request on the business's website (demo-audio.foundco.app/estimate) sends an alert that opens that request.
> 4. Photos: native photo grid with pinch to zoom and a full-screen viewer.
>
> Requests: tap Requests in the bottom bar to see sample customer requests and open one. Estimates shows a sample estimate; open it and tap Review & send to see the page the customer gets.
>
> Account deletion: gear on Home > Account > "Delete my whole account" (or Business Info > Delete this business). Please don't complete deletion on the demo account.
>
> In-app purchase: Found plans (Found Starter, Found Pro, Found Business; monthly auto-renewing subscriptions in the group "Found Plans") are sold in the app. The demo business "Audio Pro" already has a plan, so to see the purchase screen: tap the gear on Home > Account > Your businesses > "Audio Pro Plan Test" (a second demo business with no plan), then More > Plan & Billing > Choose your plan. Restore Purchases and the Terms and Privacy links are on the same screen. Business owners who signed up on our website (foundco.app) keep paying there; the app shows their plan without a purchase button. Customer payments for real-world work (estimates, deposits) are not digital goods and use Stripe. This app is offered on the United States storefront only.

## 3. Store page

- Name: FoundCo
- Subtitle (30 max): Your website, from your phone
- Category: Business (secondary: Productivity)
- Age rating: 18+ (questionnaire gives 4+; overridden to 18+ because our Terms require owners to be 18+)
- Privacy Policy URL: https://foundco.app/privacy
- Support URL: https://foundco.app/support
- Marketing URL: https://foundco.app
- Copyright: 2026 Found Co Apps LLC
- Price: Free, with in-app subscriptions ($29 / $49 / $79 a month; also sold on foundco.app)
- Availability: United States only for this version

### Promotional text (170 max)

New requests land on your phone the moment a customer asks. Snap job photos, send an estimate, and keep your website fresh without a computer.

### Description

FoundCo is the business website you run from your phone.

Answer a few questions and FoundCo builds a professional site for your business. Then run it from the app:

- Get every request in one place. When someone fills out your website form, your phone buzzes and the request opens with everything they typed: what they need, budget, timeline and address.
- Call, text or email a customer in one tap.
- Take photos and video with the built-in camera. They save on your phone first and upload by themselves when you have signal.
- Put your best work on your website. Choose a photo and the spot on your site; it's live right away.
- Turn a request into an estimate and send it. Customers can accept and pay a deposit online.
- Change your website from the driver's seat: specials, photos, services, menu or products, hours and contact info.
- Sign in with Face ID.

Made for your kind of business. Your site uses the right words and buttons for what you do, like "Get a Free Estimate", "Reserve a Table" or "Book Now":

- Contractors, home services, cleaning and landscaping
- Audio and video installers
- Restaurants and home bakers
- Salons, spas and fitness studios
- Healthcare and pet care
- Auto shops and real estate
- Photographers and creatives
- Event pros, DJs and musicians
- Tutors and childcare
- Shops and makers
- Professional services and nonprofits

Plans are available at foundco.app.

### Keywords (100 max)

website,small business,leads,estimates,contractor,salon,restaurant,landscaping,cleaning,booking

### What's New

First release.

## 4. App Privacy (nutrition label)

Tracking: No. FoundCo does not track people across other companies' apps or websites.

Data linked to the user, used for App Functionality (and Customer Support where noted):

| Data | Collected | Why |
|---|---|---|
| Contact Info: Name, Email, Phone | Yes | Account, business profile, support |
| Contact Info: Physical Address | Yes | Business address on the website; job addresses on requests |
| User Content: Photos or Videos | Yes | Job photos and website photos |
| User Content: Emails or Text Messages | Yes | Emails owners send customers through FoundCo (copy kept) |
| User Content: Customer Support, Other User Content | Yes | Estimates, notes, business website text |
| Identifiers: User ID | Yes | Account |
| Identifiers: Device ID | Yes | Push notification token |
| Usage Data: Product Interaction | Yes | Which dashboard features an owner uses, for support and product improvement |
| Diagnostics: Crash Data, Performance Data | Yes, not linked | Error reporting (Sentry) |
| Purchases | Yes, linked to the user | App Functionality: Apple subscriptions and plan access |
| Location | No (address is typed, not GPS) | — |

Contact info of the business's own customers (requests) is stored for the business owner as "Other User Content".

Sentry is not set to attach the signed-in user (checked Dec 15), so Diagnostics stays "not linked".

Push (Review Notes item 3): the Apple push key is saved in Vercel and one iPhone is registered. Confirm a real alert buzzes on the TestFlight build before submitting; if it doesn't, remove item 3 from the Review Notes.

## 5. Screenshots (6.9" iPhone, 1320 x 2868)

Take on an iPhone 17 Pro Max signed in as the demo account, in this order:

1. Requests list (rows with the green "new" dot)
2. A request opened (service, budget, timeline, Call/Text/Email)
3. The camera
4. Photos grid
5. Estimate for Maria Gonzalez
6. My website editor
7. Home

## 6. Before you press Submit

- [ ] Reviewer password set and tested (section 1)
- [ ] Apple Sandbox can update only explicitly approved test businesses. Use a dedicated inactive test business for the team’s purchases and keep Audio Pro Plan Test available for Apple.
- [ ] Both Apple Server Notifications V2 URLs verified with a delivered Sandbox subscription event.
- [ ] Latest submission-eligible TestFlight build tested on an iPhone: purchase, plan activation, restore, manage and cancel, sign-in, Face ID, camera, and a test request that buzzes. Test deletion on a throwaway test business.
- [ ] Upload the Choose your plan review screenshot for each of the three subscriptions, then attach all three to version 1.0.
- [ ] Set Version Release to Manual.
- [ ] Export compliance answered (done Dec 11)
- [ ] Storefront limited to United States
- [ ] Screenshots uploaded
- [ ] Privacy label and URLs filled in
