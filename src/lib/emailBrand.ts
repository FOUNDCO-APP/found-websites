// The real FOUND wordmark (with the green mini O) for email headers.
// Hosted image so every mail app shows the actual logo instead of typed
// letters. If a mail app blocks images, the alt text still reads FOUND.
const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "foundco.app"

// 579 x 72 source, drawn at 4x for sharp Retina screens.
const ASPECT = 579 / 72

export function foundEmailLogo(height = 18): string {
  const width = Math.round(height * ASPECT)
  return `<img src="https://${ROOT_DOMAIN}/icons/found-email-wordmark-v1.png" width="${width}" height="${height}" alt="FOUND" style="display:inline-block;border:0;outline:none;text-decoration:none;height:${height}px;width:${width}px;color:#ffffff;font-size:${Math.round(height * 0.9)}px;font-weight:300;letter-spacing:6px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;" />`
}
