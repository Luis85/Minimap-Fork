/** Schreibzugriff des Gerätetors auf einzelne Chats und Starts in einem offenen Projekt. */
import type { AbsolutePath } from '../../shared/brands'
import type { RemoteAction, RemoteProvider, RemoteReceipt } from '../../shared/remote'
import type { RemoteAttached } from '../../shared/remote/images'
import type { RemoteStarts } from './remote-control'

/** Eine Kopplung gilt nach Annahme auch ohne Verbindung und ohne Fenster, bis sie endet. */
export interface DeviceOrder {
  id: string
  /** Endet nur beim Ausschalten dieser Freigabe, nicht bei Fenster- oder Verbindungsverlust. */
  stopped?: AbortSignal
  valid(): boolean
  /** Ob es jetzt das Recht für Freigaben hat; ohne beauftragt es keinen Chat, in dem etwas ohne Rückfrage geht (368). */
  approves(): boolean
  expired(): void
}

/** Was außer dem Text mit einer Nachricht kommt. */
export interface DeviceMessage {
  /** Die Kennung, unter der das Handy den Auftrag kennt; dieselbe kommt kein zweites Mal an. */
  request?: string | undefined
  attached?: RemoteAttached | undefined
  /** Ob das Gerät einen beendeten Chat mit ihr fortsetzen darf. */
  mayStart: () => boolean
}

export interface DeviceWriter {
  send(prompt: string, sequence: number, message: DeviceMessage): Promise<RemoteReceipt>
  steer(prompt: string, sequence: number, message: DeviceMessage): Promise<RemoteReceipt>
  act(input: RemoteAction): Promise<RemoteReceipt>
}

export interface DeviceStarts extends Pick<RemoteStarts, 'start'> {
  /** Eine Nachfrage zu einem laufenden oder abgeschlossenen Start legt keine weitere Session an. */
  known?(request: string, root: AbsolutePath): boolean
  worktree(project: string): Promise<boolean>
  /** Ob im Hauptordner des Projekts gerade jemand schreibt. */
  shared(project: string): Promise<boolean>
  connection(project: string): Promise<Pick<RemoteProvider, 'id' | 'state'>[] | undefined>
  capabilities(project: string): Promise<RemoteProvider[] | undefined>
}
