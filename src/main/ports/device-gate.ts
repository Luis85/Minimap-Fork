/**
 * Wie ein gekoppeltes Gerät das Tor der Agenten-API erreicht (agenten-zugriff/49, 60). Das Tor prüft Token und Rechte je
 * Aufruf; welche Sessions und Projekte es gibt und wie ihr Terminal zu lesen ist, sagt ihm der Aufrufer über
 * `DeviceTargets`. So kennt das Tor weder Sessions noch Terminals, und die Fernsteuerung kennt das Tor nicht.
 */
import type { AgentApiAnswer } from '../../shared/agent-api/mcp-face'
import type { AbsolutePath } from '../../shared/brands'
import type { RemoteAction, RemoteReceipt, RemoteView } from '../../shared/remote'
import type { Disposable } from './disposable'

interface DeviceScreenView {
  readonly seq: number
  readonly value: RemoteView
}

/** Das Terminal einer Session für ein Gerät: sein Bildschirm als Strom und die Eingaben, gebunden an die gezeigte Fassung. */
export interface DeviceTerminal {
  screen(): {
    snapshot(): Promise<DeviceScreenView>
    subscribe(report: (view: DeviceScreenView) => void, fail?: () => void): Disposable
  }
  send(prompt: string, sequence: number): Promise<RemoteReceipt>
  act(input: RemoteAction): Promise<RemoteReceipt>
}

/** Der Bestand hinter den Kennungen, die ein Gerät nennt; ein Pfad kommt nie von ihm. */
export interface DeviceTargets {
  /** `live` sagt, ob das Gerät noch darf; ohne lesbares Terminal nichts. */
  terminal?(id: string, live: () => boolean): DeviceTerminal | undefined
  session(id: string): AbsolutePath | undefined
  project(id: string): AbsolutePath | undefined
  hasWindow(root: AbsolutePath): boolean
}

/** Ein Element eines Stroms; `ended` und `reason` sind immer das letzte. */
type DeviceStreamPart =
  | { readonly seq: number; readonly snapshot: unknown }
  | { readonly seq: number; readonly change: unknown }
  | { readonly ended: true }
  | { readonly reason: string }

/** Die Aufrufe eines Geräts am Tor. */
export interface DeviceConnection {
  call(operation: string, input: unknown): Promise<AgentApiAnswer>
  subscribe(
    operation: string,
    input: unknown,
    options?: { signal?: AbortSignal | undefined }
  ): Promise<AsyncIterable<DeviceStreamPart> | { reason: string }>
}

/** Der Zugang für das Token eines Geräts. */
export type DeviceGate = (token: string, targets: DeviceTargets) => DeviceConnection
