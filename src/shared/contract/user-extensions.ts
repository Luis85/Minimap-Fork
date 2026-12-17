/**
 * Vertrag der Nutzer-Erweiterungen für das Fenster (erweiterungen/10, Q16): Was der Lader an beiden Orten fand, mit
 * Zustand als Wort (bereit, nicht vertraut, fehlgeschlagen mit Grund). Das Manifest kommt als Daten; die Oberfläche
 * liest es wieder mit `readManifest`, wie alles Fremde.
 */
import * as v from 'valibot'
import { FAILURE_REASONS } from '../plugins/failure'
import { none, request } from './define'

const loadState = v.variant('kind', [
  v.object({ kind: v.literal('ready') }),
  v.object({ kind: v.literal('untrusted') }),
  v.object({ kind: v.literal('failed'), reason: v.picklist(FAILURE_REASONS) })
])

const userExtension = v.object({
  id: v.pipe(v.string(), v.maxLength(200)),
  place: v.picklist(['user', 'folder']),
  state: loadState,
  manifest: v.optional(v.unknown())
})

export const userExtensions = {
  /** Liest die Nutzerdaten und den Ordner dieses Fensters neu (Q16); Code der Erweiterungen läuft dafür nicht. */
  list: request('user-extensions.list', { in: none, out: v.array(userExtension), reads: true })
}
