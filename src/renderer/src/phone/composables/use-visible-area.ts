/**
 * Der Teil des Bildschirms, den die Tastatur frei lässt (remote-control/28). Safari verkleinert für sie nur das sichtbare
 * Fenster, nicht die Seite: `100dvh` reichte dann hinter die Tastatur, und Kopf und Verlauf rutschten hinaus. Maße und
 * Zustand stehen am Wurzelelement, `phone.css` richtet sich danach.
 */
import { onScopeDispose } from 'vue'

/** So viel niedriger als sonst heißt: Die Tastatur ist offen. Die Leisten des Browsers machen weniger aus. */
const KEYBOARD = 120
/** Darunter bleibt neben Reitern, Kopf und Eingabefeld kaum Verlauf. */
const LOW = 480

/** Ohne Fokus im Text wurde nur das Fenster kleiner, etwa geteilt am Tablet oder am Rechner. */
const isTyping = (): boolean => !!document.activeElement?.matches('textarea, input')

export function useVisibleArea(area = window.visualViewport): void {
  if (!area) return
  const { style, dataset } = document.documentElement
  /** Die größte Höhe je Breite: Quer ist eine andere als hoch. */
  const tallest = new Map<number, number>()

  function measure(): void {
    // Wer die Seite vergrößert, verschiebt nur den Ausschnitt.
    if (!area || area.scale > 1.01) return
    const { height, offsetTop } = area
    const width = Math.round(area.width)
    const full = Math.max(tallest.get(width) ?? 0, height)
    tallest.set(width, full)
    const keyboard = isTyping() && full - height > KEYBOARD
    style.setProperty('--visible-height', `${height}px`)
    // Nach dem Schließen meldet Safari den alten Versatz manchmal weiter.
    style.setProperty('--visible-top', `${keyboard ? offsetTop : 0}px`)
    dataset['keyboard'] = String(keyboard)
    dataset['low'] = String(keyboard || height < LOW)
  }
  measure()
  area.addEventListener('resize', measure)
  area.addEventListener('scroll', measure)
  onScopeDispose(() => {
    area.removeEventListener('resize', measure)
    area.removeEventListener('scroll', measure)
  })
}
