/**
 * Die Stelle, an der die Quellpolicy (S9, Ticket 11) in den Adapter greift: welche
 * Partition eine Quelle bekommt, welche Adresse der Gast lädt und was an Session
 * und Gast vor dem ersten Laden hängt. Ticket 10 bringt nur die Vorgabe: Partition
 * je Fenster und Quelle, Dev-URL als `http`/`https`, Rechte und Downloads
 * abgelehnt. Projekt-HTML lädt erst das Gastprotokoll aus Ticket 11.
 */
import type { Session, WebContents } from 'electron'
import type { BrowserReason } from '../../../shared/browser'
import type { Refused } from '../../../shared/file-problem'
import type { BrowserOwner, GuestAddress } from '../../ports/browser-host'

export interface GuestPolicy {
  /** Die flüchtige Partition der registrierten Quelle, nie mit `persist:`. */
  partitionOf(owner: BrowserOwner, address: GuestAddress): string
  /** Die Adresse, die der Gast lädt, oder warum nicht. */
  urlOf(owner: BrowserOwner, address: GuestAddress): string | Refused<BrowserReason>
  /** Einmal je Partition, vor ihrem ersten Gast: Rechte, Downloads, Netz. */
  prepareSession(session: Session): void
  /** Je Gast vor dem ersten Laden, der Debugger hängt schon (S16). */
  prepareGuest(contents: WebContents): void
  /** Nach jedem Anhängen des Debuggers, auch nach dem Lösen und Neuladen: CDP-Abfangregeln (Ticket 11). */
  debuggerAttached(contents: WebContents): void
}

/** Die Quelle als Schlüssel: Herkunft einer Dev-URL, Pfad einer Datei. */
function sourceKeyOf(address: GuestAddress): string {
  return address.kind === 'url' ? address.origin : `file:${address.path}`
}

/** Vorgabe bis Ticket 11: je Fenster und Quelle, flüchtig. */
export function defaultPartitionOf(owner: BrowserOwner, address: GuestAddress): string {
  return `studio:${owner.id}:${sourceKeyOf(address)}`
}

/** Vorgabe bis Ticket 11: eine Dev-URL über `http`/`https`; Projekt-HTML noch nicht. */
export function defaultUrlOf(_owner: BrowserOwner, address: GuestAddress): string | Refused<BrowserReason> {
  if (address.kind === 'file') return { reason: 'capability-unavailable' }
  try {
    const url = new URL(`${address.origin}${address.route}`)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : { reason: 'invalid-address' }
  } catch {
    return { reason: 'invalid-address' }
  }
}

export const defaultGuestPolicy: GuestPolicy = {
  partitionOf: defaultPartitionOf,
  urlOf: defaultUrlOf,
  prepareSession(session) {
    // Ohne Handler gewährt Electron jedes Recht (Spike 04); die der App gelten nur für `defaultSession`.
    session.setPermissionRequestHandler((_contents, _permission, grant) => grant(false))
    session.setPermissionCheckHandler(() => false)
    session.on('will-download', (event) => event.preventDefault())
  },
  prepareGuest() {},
  debuggerAttached() {}
}
