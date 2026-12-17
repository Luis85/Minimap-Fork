/**
 * Vertrag der Nutzer-Erweiterungen für das Fenster (erweiterungen/10, 11, Q16, Q7): Was der Lader an beiden Orten fand,
 * mit Zustand als Wort (bereit, nicht vertraut mit „neu“ oder „geändert“, fehlgeschlagen mit Grund). Das Manifest
 * kommt als Daten; die Oberfläche liest es wieder mit `readManifest`, wie alles Fremde. Aus dem Ordner dazu der
 * Inhalts-Hash, nach dem die Vertrauensfrage fragt, und für vertraute die Kennung der Umgebung in ihren Adressen.
 *
 * Vertrauen und Zurücknehmen gelten dem Ordner des Fensters; nur ein Fenster darf sie rufen (`clients`), nie eine
 * Erweiterung. Vertraut wird genau den Hashes, die die Frage zeigte: Was sich seitdem änderte, fragt erneut.
 */
import * as v from 'valibot'
import { CLI_NAME } from '../plugins/define'
import { FAILURE_REASONS } from '../plugins/failure'
import { HASH } from '../extension-api/trust'
import { none, request } from './define'

const loadState = v.variant('kind', [
  v.object({ kind: v.literal('ready') }),
  v.object({ kind: v.literal('untrusted'), change: v.optional(v.picklist(['new', 'changed'])) }),
  v.object({ kind: v.literal('failed'), reason: v.picklist(FAILURE_REASONS) })
])

const hash = v.pipe(v.string(), v.regex(HASH))

const userExtension = v.object({
  id: v.pipe(v.string(), v.maxLength(200)),
  place: v.picklist(['user', 'folder']),
  state: loadState,
  manifest: v.optional(v.unknown()),
  hash: v.optional(hash),
  scope: v.optional(v.pipe(v.string(), v.regex(/^[a-z0-9]+$/)))
})

/** Gespeichert, oder warum nicht: kein Ordner im Fenster, Schreiben gescheitert. */
const saved = v.union([v.object({ saved: v.literal(true) }), v.object({ reason: v.picklist(['no-folder', 'failed']) })])

export const userExtensions = {
  /** Liest die Nutzerdaten und den Ordner dieses Fensters neu (Q16); Code der Erweiterungen läuft dafür nicht. */
  list: request('user-extensions.list', { in: none, out: v.array(userExtension), reads: true }),
  /** Vertraut dem Ordner des Fensters mit den Hashes der Frage (Q7, erweiterungen/11). */
  trust: request('user-extensions.trust', {
    in: v.object({ hashes: v.record(v.pipe(v.string(), v.regex(CLI_NAME), v.maxLength(200)), hash) }),
    out: saved
  }),
  /** Nimmt das Vertrauen für den Ordner des Fensters zurück; dessen Erweiterungen hören auf. */
  revokeTrust: request('user-extensions.revoke-trust', { in: none, out: saved })
}
