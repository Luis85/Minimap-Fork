/** Die Texte einer Definition im Katalog `src/shared/i18n/` (app-rahmen/117): Die Definition nennt nur den Weg dorthin. */
import type { Messages } from '../i18n'
import { isRecord } from '../util/as-object'

/** Der Weg zu jedem festen Text darin, etwa `settingsPage.ribbon`; Texte mit Parametern zählen nicht. */
type TextPath<M> = {
  [K in keyof M & string]: M[K] extends string
    ? K
    : M[K] extends readonly unknown[] | ((...args: never[]) => unknown)
      ? never
      : `${K}.${TextPath<M[K]>}`
}[keyof M & string]

export type CatalogText = TextPath<Messages>

/** Der Text zu `path`, oder `undefined`, wenn der Katalog ihn nicht hat. */
export function catalogText(messages: Messages, path: string): string | undefined {
  const found = path
    .split('.')
    .reduce<unknown>((at, name) => (isRecord(at) && Object.hasOwn(at, name) ? at[name] : undefined), messages)
  return typeof found === 'string' ? found : undefined
}
