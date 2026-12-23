/**
 * Vertrag der Konten in den Einstellungen (mehrere-konten/02, 06, ADR 0037): auflisten, eintragen, umbenennen,
 * entfernen und ihren Zustand lesen.
 * Ohne `clients`: Nur ein Fenster ruft ihn, nie eine Erweiterung, die CLI oder ein Agent. Eine E-Mail-Adresse und die
 * gehashte Kontokennung stehen in keinem Eintrag.
 */
import * as v from 'valibot'
import { ACCOUNT_REASONS, accountSchema, accountView } from '../accounts/account'
import { instanceId } from '../sessions/provider-target'
import { event, none, nothing, request } from './define'

// Die Eingaben haben hier nur Grenzen; Form und Grund prüft das Register.
const typedName = v.pipe(v.string(), v.maxLength(200))
const reason = v.picklist(ACCOUNT_REASONS)
const saved = v.union([v.object({ account: accountView }), v.object({ reason })])

export const accounts = {
  /** Alle Konten in der Reihenfolge des Eintragens, das erste Konto vorn. */
  list: request('accounts.list', { in: none, out: v.array(accountView), reads: true }),
  /**
   * Trägt einen Ordner als Konto ein, einen vorhandenen so, wie er ist. Fehlt er, kommt `folder-missing`; erst mit
   * `create` (nach der Bestätigung des Nutzers) legt Minimap ihn leer an.
   */
  add: request('accounts.add', {
    in: v.object({
      provider: accountSchema.entries.provider,
      name: typedName,
      folder: v.pipe(v.string(), v.maxLength(4096)),
      create: v.boolean()
    }),
    out: saved
  }),
  rename: request('accounts.rename', { in: v.object({ id: instanceId, name: typedName }), out: saved }),
  /** Trägt das Konto nur aus Minimap aus, der Ordner bleibt. `running`: wie viele seiner Sessions noch laufen. */
  remove: request('accounts.remove', {
    in: v.object({ id: instanceId }),
    out: v.union([v.object({ removed: v.literal(true) }), v.object({ reason, running: v.exactOptional(v.number()) })])
  }),
  /**
   * Liest den Kontozustand neu, ein Konto nach dem anderen; ohne `id` für alle. Was sich ändert, kommt mit `changed`.
   * Der eine Weg zum Zustand für Einstellungen, Anmeldung und Startdialog (mehrere-konten/06 bis 08).
   */
  check: request('accounts.check', { in: v.object({ id: v.exactOptional(instanceId) }), out: nothing }),
  /** Der Ordnerdialog des Systems für „Wählen …“; der Pfad für die Anzeige, im Heimatordner mit `~`. */
  chooseFolder: request('accounts.choose-folder', {
    in: none,
    out: v.union([v.object({ folder: v.string() }), v.object({ reason: v.literal('cancelled') })]),
    reads: true
  }),
  /** Die Liste nach jeder Änderung, auch aus einem anderen Fenster. */
  changed: event('accounts.changed', v.array(accountView), { role: 'state' })
}
