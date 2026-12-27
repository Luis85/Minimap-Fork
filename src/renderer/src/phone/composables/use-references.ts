/**
 * Wohin die Verweise des offenen Berichts (remote-control/143) oder Chats (275) führen, für jeden Text darin. Was der
 * Rechner nicht nennt, bleibt Text.
 */
import { inject, provide, ref, type InjectionKey, type Ref } from 'vue'
import type { RemotePageLink, RemotePageLinks } from '../../../../shared/remote/page-link'

interface References {
  links: Readonly<Ref<RemotePageLinks>>
  /** `from`: die Stelle im Chat, auf die „Zurück“ den Fokus setzt; in einem Bericht genügt das Ziel. */
  open: (to: RemotePageLink, from?: string) => void
}
const key: InjectionKey<References> = Symbol('references')
export const provideReferences = (references: References): void => provide(key, references)

/** `place`: die Nachricht, in der der Text steht; derselbe Verweis kommt in einem Chat oft mehrmals vor. */
export function useReferences(place: () => number | undefined) {
  const none: References = { links: ref({}), open() {} }
  const { links, open } = inject(key, none)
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
      if (to) open(to, place() === undefined ? undefined : idOf(text))
    }
  }
}
