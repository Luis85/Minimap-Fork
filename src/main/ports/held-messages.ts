/**
 * Nachrichten vom Handy, die am Rechner warten, über das Ende der Freigabe und einen Neustart hinweg
 * (remote-control/157). Wer danach noch hier steht, ging nie hinaus: Das Handy zeigt ihn als nicht zugestellt.
 */
import type { RemoteAttached } from '../../shared/remote/images'
import type { RemoteMention } from '../../shared/remote/mentions'

export interface HeldMessage {
  /** Die Kennung, unter der das Handy sie schickte. */
  request: string
  /** Die Kennung ihres letzten Auftrags; steht er im Verlauf des Chats, kam sie an. */
  id: string
  text: string
  /** Das Gerät, das sie schickte: Wird es entfernt, geht ihr Text mit. */
  device?: string | undefined
  mentions?: RemoteMention[] | undefined
  /** So viele Bilder und diese Dateien trug sie. */
  images?: number | undefined
  files?: string[] | undefined
  /** Sie ging gerade hinaus; ob sie ankam, ist offen. */
  unclear?: true | undefined
  /** Ihre Anhänge, solange die App läuft; gespeichert werden sie nicht. */
  attached?: RemoteAttached | undefined
  /** Sie ging noch einmal hinaus. Ohne Text bleibt sie stehen, damit dieselbe Bitte des Handys nicht doppelt gilt. */
  done?: true | undefined
  /** Eine laufende Freigabe sorgt für sie: Sie wartet, oder sie geht gerade noch einmal hinaus. Gespeichert wird das nicht. */
  active?: 'waits' | 'goes' | undefined
  /** Sie stand schon da, als die App startete; gespeichert wird das nicht. */
  restarted?: true | undefined
}

export interface HeldMessages {
  /** Die nativen Chats, für die eine Nachricht hier steht. */
  sessions(): string[]
  /** Die eines nativen Chats, in ihrer Reihenfolge. */
  of(session: string): readonly HeldMessage[]
  /** Ohne Nachrichten verschwindet der Eintrag. Scheitert das Schreiben, gilt der Stand bis zum Ende der App. */
  save(session: string, messages: readonly HeldMessage[]): boolean
}
