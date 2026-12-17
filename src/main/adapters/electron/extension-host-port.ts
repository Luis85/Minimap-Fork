/**
 * Port `ConnectionIpc` über `MessageChannelMain` (architecture/115, ADR 0024):
 * die Verbindung zum Erweiterungs-Host, einem `utilityProcess`. `start`
 * startet den Prozess selbst, baut ein Kanalpaar, gibt die eine Seite nur
 * diesem Prozess (mit dem Build für sein `hello`) und meldet die andere als
 * Verbindung der Art `extension-host` an. Die Berechtigung ist der Port
 * selbst: kein Listener, kein Token, und niemand sonst bekommt eine Seite.
 *
 * Endet der Prozess (auch durch einen Absturz) oder schließt der Port, endet
 * die Verbindung mit `closed`, und der Router beendet ihren Bereich.
 * Neustarten heißt erneut `start`: ein neuer Prozess, eine neue Verbindung.
 * Wer den Host wann startet, entscheidet der Zusammenbau (erweiterungen/12).
 */
import { MessageChannelMain, utilityProcess, type MessagePortMain } from 'electron'
import { portStream, type HostHandover, type MessagePortLike } from '../../../shared/contract/message-port'
import type { ConnectionIpc, OpenedStream } from '../../ports/connection-ipc'
import type { Disposable } from '../../ports/disposable'

/** Der gestartete Prozess, wie `UtilityProcess` ihn zeigt. */
export interface HostChild<Port extends MessagePortLike> {
  postMessage(message: unknown, transfer: Port[]): void
  once(event: 'exit', listener: (code: number) => void): unknown
  kill(): boolean
}

/** Was der Adapter von Electron braucht: ein Kanalpaar und einen neuen Prozess. */
export interface HostSpawn<Port extends MessagePortLike> {
  channel(): { port1: Port; port2: Port }
  fork(): HostChild<Port>
}

export interface ExtensionHostIpc extends ConnectionIpc {
  /** Startet den Host-Prozess und verbindet ihn; der Abbau schließt die Verbindung und beendet den Prozess. */
  start(build: string): Disposable
}

/** Electron selbst: `MessageChannelMain` und `utilityProcess.fork` mit dem gebauten Einstieg des Hosts. */
export function electronHostSpawn(modulePath: string): HostSpawn<MessagePortMain> {
  return {
    channel: () => new MessageChannelMain(),
    fork: () => utilityProcess.fork(modulePath, [], { serviceName: 'Minimap Extension Host' })
  }
}

export function extensionHostIpc<Port extends MessagePortLike>(spawn: HostSpawn<Port>): ExtensionHostIpc {
  const listeners = new Set<(stream: OpenedStream) => void>()
  return {
    onConnection(listener) {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    start(build) {
      const child = spawn.fork()
      const { port1, port2 } = spawn.channel()
      const stream = portStream(port1)
      const handover: HostHandover = { build }
      // Die eine Seite geht nur an den Prozess, den dieser Aufruf gestartet hat.
      child.postMessage(handover, [port2])
      // Ein Absturz schließt den Port nicht immer sichtbar: Das Ende des Prozesses beendet die Verbindung selbst.
      child.once('exit', () => stream.close('closed'))
      const opened: OpenedStream = { kind: 'extension-host', ...stream }
      for (const listener of listeners) listener(opened)
      return {
        dispose() {
          stream.close('closed')
          child.kill()
        }
      }
    }
  }
}
