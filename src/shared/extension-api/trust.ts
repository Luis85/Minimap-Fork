/**
 * Die Vertrauensfrage je Ort (erweiterungen/11, 97, Q7, E227, Architektur §7): Eine Erweiterung eines Nutzers startet
 * erst, wenn ihr vertraut wird. Aus `.minimap/extensions/` gilt das Vertrauen je Umgebung, aus den Nutzerdaten für das
 * ganze Profil. Es ist an den Hash über den Inhalt jeder Erweiterung gebunden (jede Datei ihres Ordners, also Manifest
 * und Bündel). Ändert sich der Inhalt, fragt Minimap erneut, je Erweiterung mit „neu“ oder „geändert“.
 *
 * Gespeichert in `userData/extension-trust.json`: je Umgebung (ihr Pfad) und unter `USER_DATA` für die Nutzerdaten die
 * vertrauten Hashes je `id`. Gelesen mit Valibot; was nicht passt, fällt weg und gilt als nicht vertraut. Ohne Node: Den
 * Hash rechnet der Lader.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../brands'
import { isRecord } from '../util/as-object'
import type { LoadState } from './discover'

/** Der Schlüssel für das Vertrauen in die Nutzerdaten; nie der Pfad einer Umgebung, denn der ist absolut. */
export const USER_DATA = 'user-data'

/** Wofür ein Vertrauen gilt: eine Umgebung oder die Nutzerdaten des Profils. */
export type TrustOwner = AbsolutePath | typeof USER_DATA

/** Die vertrauten Hashes eines Orts, je `id` der Erweiterung. */
export type TrustedHashes = Readonly<Record<string, string>>

/** SHA-256 als Hex. */
export const HASH = /^[0-9a-f]{64}$/

const id = v.pipe(v.string(), v.regex(/^[a-z][a-z0-9-]*$/))
const hash = v.pipe(v.string(), v.regex(HASH))

/** Die vertrauten Hashes von `owner`; `undefined`, wenn ihm (noch) nicht vertraut wurde. */
export function trustedIn(stored: unknown, owner: string): TrustedHashes | undefined {
  const own = isRecord(stored) ? stored[owner] : undefined
  if (!isRecord(own)) return undefined
  return Object.fromEntries(
    Object.entries(own).filter(([key, value]) => v.is(id, key) && v.is(hash, value)) as [string, string][]
  )
}

/** Ob eine Erweiterung mit diesem Hash starten darf, sonst warum gefragt wird. */
export function trustState(extension: string, current: string, trusted: TrustedHashes | undefined): LoadState {
  if (!trusted) return { kind: 'untrusted' }
  const known = trusted[extension]
  if (known === current) return { kind: 'ready' }
  return { kind: 'untrusted', change: known === undefined ? 'new' : 'changed' }
}

/** Nach „Vertrauen und starten“: die bestätigten Hashes zu den bisherigen, nur für Erweiterungen, die es noch gibt. */
export function trustedAfter(
  current: TrustedHashes | undefined,
  confirmed: TrustedHashes,
  present: readonly string[]
): Record<string, string> {
  const merged = { ...current, ...confirmed }
  return Object.fromEntries(present.flatMap((one) => (merged[one] === undefined ? [] : [[one, merged[one]]])))
}

/** Woraus der Hash einer Erweiterung entsteht: je Datei ihr Pfad im Ordner und der Hash ihrer Bytes, nach Pfad. */
export const contentText = (files: readonly { readonly path: string; readonly digest: string }[]): string =>
  files
    .toSorted((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map(({ path, digest }) => `${JSON.stringify(path)} ${digest}\n`)
    .join('')
