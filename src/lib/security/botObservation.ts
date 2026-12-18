import { checkBotId } from "botid/server"

// Observation only: never reject an inquiry based on a verdict or SDK failure.
export async function observePublicBot(action: "lead" | "reservation"): Promise<void> {
  try {
    const result = await checkBotId()
    console.info("[botid-observe]", action, result.isBot ? "bot" : "human")
  } catch {
    console.warn("[botid-observe]", action, "unavailable")
  }
}
