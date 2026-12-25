/**
 * Der Platz, den eine auf iOS installierte Seite oben mindestens frei lässt (remote-control/39). Ab iOS 26.1 meldet
 * `env(safe-area-inset-top)` dort oft 0, obwohl die Statusleiste über der Seite liegt (WebKit 301994).
 */

/** So weit reicht der dunkle Verlauf unter der Statusleiste in die Seite, auch wenn sie erst darunter beginnt. */
const FADE = 32
/** Die Statusleiste neben Kamera oder Dynamic Island. */
const BAR = 62
/** Ab dieser Höhe hat ein iPhone eine Kamera im Bildschirm; darunter ist die Statusleiste kürzer als der Verlauf. */
const TALL = 812
/** Breiter ist es ein iPad; seine Statusleiste ist auch quer da. */
const PHONE = 500

interface Page {
  width: number
  height: number
  /** Die Höhe des ganzen Bildschirms; iOS nennt immer die im Hochformat. */
  screen: number
}

/** Quer hat ein iPhone keine Statusleiste. */
export function leastTop({ width, height, screen }: Page): number {
  if (width > height && height < PHONE) return 0
  const covered = width < PHONE && screen >= TALL && height > screen - FADE
  return covered ? BAR : FADE
}

/** Ob die Seite vom Home-Bildschirm eines iPhones oder iPads läuft; nur dort gibt es diese Angabe. */
export const fromHomeScreen = (): boolean => 'standalone' in navigator && navigator.standalone === true
