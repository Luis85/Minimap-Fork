/**
 * Der Teil des Bildschirms, den die Tastatur frei lässt (remote-control/28). Safari verkleinert für sie nur das sichtbare
 * Fenster, nicht die Seite: `100dvh` reichte dann hinter die Tastatur, und Kopf und Verlauf rutschten hinaus. Dazu schiebt
 * es die Seite, und nach dem Schließen bleibt davon oft ein Rest (WebKit 297779): Der Kopf folgt ihm darum immer. Maße und
 * Zustand stehen am Wurzelelement, `phone.css` richtet sich danach.
 */
import { onScopeDispose } from 'vue'
import { useDomEvent } from '../../composables/use-dom-event'
import { fromHomeScreen, leastTop } from '../status-bar'

/** So viel niedriger als sonst heißt: Die Tastatur ist offen. Die Leisten des Browsers machen weniger aus. */
const KEYBOARD = 120
/** Darunter bleibt neben Reitern, Kopf und Eingabefeld kaum Verlauf. */
const LOW = 480
/** So lange braucht die Tastatur zum Schließen; ein letztes Ereignis kommt nicht immer. */
const CLOSING_MS = 350

/** Ohne Fokus im Text wurde nur das Fenster kleiner, etwa geteilt am Tablet oder am Rechner. */
const isTyping = (): boolean => !!document.activeElement?.matches('textarea, input')

export function useVisibleArea(area = window.visualViewport): void {
  if (!area) return
  const { style, dataset } = document.documentElement
  const installed = fromHomeScreen()
  /** Die größte Höhe je Breite: Quer ist eine andere als hoch. */
  const tallest = new Map<number, number>()

  function measure(): void {
    // Wer die Seite vergrößert, verschiebt nur den Ausschnitt.
    if (!area || area.scale > 1.01) return
    const { height, pageTop } = area
    const width = Math.round(area.width)
    const full = Math.max(tallest.get(width) ?? 0, height)
    tallest.set(width, full)
    const keyboard = isTyping() && full - height > KEYBOARD
    style.setProperty('--visible-height', `${height}px`)
    style.setProperty('--visible-top', `${Math.max(0, pageTop)}px`)
    // Die Höhe der Seite, nicht des sichtbaren Teils: Die Tastatur ändert an der Statusleiste nichts.
    const page = { width, height: window.innerHeight, screen: window.screen.height }
    if (installed) style.setProperty('--least-top', `${leastTop(page)}px`)
    dataset['keyboard'] = String(keyboard)
    dataset['low'] = String(keyboard || height < LOW)
  }
  let closing: ReturnType<typeof setTimeout> | undefined
  /** Ohne Tastatur gehört die Seite an ihren Anfang; was sich nicht zurückschieben lässt, gleicht `measure` aus. */
  function settle(): void {
    clearTimeout(closing)
    closing = setTimeout(() => {
      if (!isTyping() && area && area.scale <= 1.01 && area.pageTop) window.scrollTo(0, 0)
      measure()
    }, CLOSING_MS)
  }
  measure()
  useDomEvent('document', 'focusout', settle)
  area.addEventListener('resize', measure)
  area.addEventListener('scroll', measure)
  onScopeDispose(() => {
    clearTimeout(closing)
    area.removeEventListener('resize', measure)
    area.removeEventListener('scroll', measure)
  })
}
