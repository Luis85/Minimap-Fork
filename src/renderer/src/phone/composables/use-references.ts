/**
 * Wohin die Verweise des offenen Berichts (remote-control/143) oder Chats (275) führen, für jeden Text darin. Was der
 * Rechner nicht nennt, bleibt Text.
 */
import { inject, provide, ref, type InjectionKey, type Ref } from 'vue'
import type { RemotePageLink, RemotePageLinks } from '../../../../shared/remote/page-link'

/** `from`: die Stelle im Chat, auf die „Zurück“ den Fokus setzt; in einem Bericht genügt das Ziel. */
type OpenReference = (to: RemotePageLink, from?: string) => void
const openKey: InjectionKey<OpenReference> = Symbol('open-reference')
/** Einmal, mit der Handyseite. */
export const provideOpening = (open: OpenReference): void => provide(openKey, open)

const linksKey: InjectionKey<Readonly<Ref<RemotePageLinks>>> = Symbol('references')
/** Je Bericht und je Chat. */
export const provideReferences = (links: Readonly<Ref<RemotePageLinks>>): void => provide(linksKey, links)

/** `place`: die Nachricht, in der der Text steht; derselbe Verweis kommt in einem Chat oft mehrmals vor. */
export function useReferences(place: () => number | undefined) {
  const links = inject(linksKey, () => ref<RemotePageLinks>({}), true)
  const open = inject(openKey, undefined)
  const targetOf = (text: string): RemotePageLink | undefined =>
    Object.hasOwn(links.value, text) ? links.value[text] : undefined
  /** Woran „Zurück“ die Stelle wiederfindet. */
  function idOf(text: string): string {
    if (place() !== undefined) return `${place()} ${text}`
    const to = targetOf(text)
    return to?.kind === 'pull' ? `#${to.pull.number}` : (to?.ticket ?? text)
  }
  return {
    leads: (text: string): boolean => !!targetOf(text),
    idOf,
    open(text: string): void {
      const to = targetOf(text)
      if (to) open?.(to, place() === undefined ? undefined : idOf(text))
    }
  }
}
