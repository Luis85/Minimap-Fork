/** Schreibzugriff des Gerätetors auf einzelne Chats und Starts in einem offenen Projekt. */
import type { AbsolutePath } from '../../shared/brands'
import type { RemoteAction, RemoteProvider, RemoteReceipt } from '../../shared/remote'
import type { RemoteStarts } from './remote-control'

/** Eine Kopplung gilt nach Annahme auch ohne Verbindung und ohne Fenster, bis sie endet. */
export interface DeviceOrder {
  id: string
  /** Endet nur beim Ausschalten dieser Freigabe, nicht bei Fenster- oder Verbindungsverlust. */
  stopped?: AbortSignal
  valid(): boolean
  expired(): void
}

export interface DeviceWriter {
  send(prompt: string, sequence: number): Promise<RemoteReceipt>
  steer(prompt: string, sequence: number): Promise<RemoteReceipt>
  act(input: RemoteAction): Promise<RemoteReceipt>
}

export interface DeviceStarts extends Pick<RemoteStarts, 'start'> {
  /** Eine Nachfrage zu einem laufenden oder abgeschlossenen Start legt keine weitere Session an. */
  known?(request: string, root: AbsolutePath): boolean
  worktree(project: string): Promise<boolean>
  connection(project: string): Promise<Pick<RemoteProvider, 'id' | 'state'>[] | undefined>
  capabilities(project: string): Promise<RemoteProvider[] | undefined>
}
