/**
 * Verschwindet ein Knopf mit seiner Aufgabe („Erlauben“, „Unterbrechen“, „Platz schaffen“), fiele der Fokus ins Leere, und die Tastatur
 * finge oben an. Dann geht er an eine feste Stelle im Chat.
 */
import { useDomEvent } from '@src/renderer/src/composables/use-dom-event'

export function useKeptFocus(rest: () => HTMLElement | null | undefined | void): void {
  useDomEvent('document', 'click', ({ target }) => {
    const button = target instanceof Element ? target.closest('.native-chat button') : undefined
    if (!button) return
    window.setTimeout(() => !button.isConnected && document.activeElement === document.body && rest()?.focus({ preventScroll: true }), 60)
  }, { capture: true })
}
/** Am Handy nicht ins Feld: Sonst ginge die Bildschirmtastatur auf. */
export const lastRead = (): HTMLElement | undefined => [...document.querySelectorAll<HTMLElement>('.verlauf-zeilen :is(.antwort, .karte)')].at(-1)
