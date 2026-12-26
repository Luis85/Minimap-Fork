import type { AbsolutePath, EntryPath, EventId } from '../../../shared/brands'
import type { CoreEvent } from '../../../shared/contract/events'
import { readTicket } from '../../../shared/workflow/markdown'
import { relativePath } from '../../../shared/workflow/paths'
import { UNREAD_BLOCKER } from '../../../shared/workflow/ticket-names'
import type { WatchedEvent } from '../../../shared/workflows/triggers'
import { agentView } from '../../ports/data-folder'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { GitWorkflow } from '../../ports/git'

/** Die Antwort von `events.since`: die Ereignisse nach dem Cursor, oder `expired`. */
type JournalPage = { events: CoreEvent[]; more: boolean } | { reason: 'expired' }

type Since = (cursor: EventId | undefined, keep?: (event: CoreEvent) => boolean) => Promise<JournalPage>

/**
 * Was Auslöser und Warteknoten von der Welt lesen (architecture/129): die Uhr für Zeitpläne und Zeitgeber, den Zustand
 * einer Kurzform (`read`) nur nach einem Ereignis oder einmal beim Öffnen, und das Journal der Ereignisse.
 */
export interface TriggerSources {
  /** Bei einer Lücke den Board-Stand erneuern, ohne daraus einen Auftrag zu erfinden. */
  refreshTickets?: () => void
  accepts?: ((event: CoreEvent) => boolean) | undefined
  /** Nennt das Ereignis etwas aus Minimaps Datenordner? Es startet dann nichts: Seine Felder gehen in den Auftrag (agenten-zugriff/65). */
  closed?: ((event: CoreEvent) => Promise<boolean>) | undefined
  now: () => number
  read: (event: WatchedEvent) => Promise<string | undefined>
  /** Die `id` des neuesten Ereignisses, das der Hauptprozess sah: der Cursor einer neuen Aktivierung. */
  latest?: (() => EventId | undefined) | undefined
  /**
   * Nachlesen aus dem Journal, wie eine Verbindung es sieht. Ohne Cursor ab dem ältesten Ereignis, das es hält; mit
   * `keep` nur, was es will (Port `EventJournal`).
   */
  since?: Since | undefined
}

/** Den Pfad nennt die BPMN-Datei, die ein Agent schreiben kann: Minimaps Datenordner liegt außerhalb (agenten-zugriff/65). */
export function projectEvents(
  environment: AbsolutePath,
  given: EnvironmentFiles,
  git: Pick<GitWorkflow, 'head'>
): TriggerSources {
  const files = agentView(given)

  async function readHead() {
    const result = await git.head(environment)
    if ('value' in result) return result.value.trim()
    // Noch kein Commit: wie eine fehlende Datei. Jeder andere Grund heißt „nicht lesbar“.
    return result.reason === 'no-commit' ? 'missing' : undefined
  }

  /** Ob das Ticket für Agenten bereit ist; `undefined`, wenn es sich nicht lesen lässt. */
  async function readyState(path: EntryPath) {
    const result = await files.readText(environment, path)
    if ('reason' in result) return undefined
    const ticket = readTicket(path, result.text, result.version)
    // Ein Kopf, der sich nicht sicher lesen lässt, meldet nichts: Was den Start verböte, fehlte vielleicht.
    if (ticket?.blockedBy.includes(UNREAD_BLOCKER)) return undefined
    return ticket?.status === 'ready-for-agent' ? 'ready' : 'other'
  }

  async function read(event: WatchedEvent) {
    if (event.kind === 'git') return readHead()
    const path = relativePath(event.path)
    if (!path) return undefined
    const info = await files.stat(environment, path)
    if ('reason' in info) return info.reason === 'missing' ? 'missing' : undefined
    if (info.kind !== 'file') return undefined
    if (event.kind === 'feature') return 'exists'
    if (event.kind === 'file') return JSON.stringify([info.identity, info.stamp])
    return readyState(path)
  }
  return { now: Date.now, read }
}
