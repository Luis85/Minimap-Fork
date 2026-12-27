import type { RemoteAction, RemoteReceipt, RemoteView } from '../../shared/remote'
import type { Disposable } from './disposable'

interface Frame {
  seq: number
  value: RemoteView
}

/** Eine Freigabe teilt die Bildschirmfassungen. Das Tor bindet jede Eingabe und jeden Strom an den jeweiligen Aufruf. */
export type DeviceTerminal = (
  session: string,
  current: () => boolean,
  allowed: () => Promise<boolean>
) =>
  | {
      screen(): {
        snapshot(): Promise<Frame>
        subscribe(report: (frame: Frame) => void, fail?: () => void): Disposable
      }
      send(prompt: string, sequence: number): Promise<RemoteReceipt>
      act(input: RemoteAction): Promise<RemoteReceipt>
    }
  | undefined
