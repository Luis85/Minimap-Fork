/**
 * Nach dem Senden will man lesen (remote-control/202): Der Fokus geht vom Eingabefeld auf den Inhalt der Ansicht. Damit
 * schließt sich die Bildschirmtastatur, ein leeres Feld wird eine Zeile, und Vorleser stehen beim Inhalt statt am Anfang
 * der Seite.
 */
import { inject, provide, type InjectionKey, type Ref } from 'vue'

const readingKey: InjectionKey<Readonly<Ref<HTMLElement | null>>> = Symbol('reading')

/** Für den Rahmen einer Ansicht. */
export const provideReading = (content: Readonly<Ref<HTMLElement | null>>): void => provide(readingKey, content)

/** Sofort nach dem Absenden aufrufen. Wo ein Zeiger statt eines Fingers tippt, verdeckt nichts den Inhalt: Der Fokus bleibt. */
export function useReading(): () => void {
  const content = inject(readingKey, undefined)
  return () => {
    const box = content?.value
    if (!box || !matchMedia('(pointer: coarse)').matches) return
    // Nur für diesen Augenblick: Sonst nähme der Inhalt bei jedem Tipper den Fokus.
    box.tabIndex = -1
    box.addEventListener('blur', () => box.removeAttribute('tabindex'), { once: true })
    box.focus({ preventScroll: true })
  }
}
