import type {
  RemoteAction,
  RemoteDetails,
  RemoteHistory,
  RemoteOffer,
  RemoteProject,
  RemoteReceipt,
  RemoteRow,
  RemoteStart,
  RemoteStarted,
  RemoteUnsaved,
  RemoteView
} from '../../shared/remote'
import type { RemoteAbout, RemoteLinked } from '../../shared/remote/about'
import type { LinkRef } from '../../shared/sessions/chat-links'
import type { FindScope, RemoteFound } from '../../shared/remote/mentions'
import type { RemoteAttached, RemoteImage } from '../../shared/remote/images'
import type {
  RemoteAgentAnswer,
  RemoteAgentDone,
  RemoteAgentOrder,
  RemoteAgentProject
} from '../../shared/remote/agents'
import type { RemoteGroup, RemoteGroupDone, RemoteGroupOrder } from '../../shared/remote/groups'
import type { RemoteInboxAnswer, RemoteInboxDone, RemoteInboxList, RemoteInboxOrder } from '../../shared/remote/inbox'
import type { RemoteKnownProject, RemoteProjectOpen, RemoteProjectOpened } from '../../shared/remote/projects'
import type { RemoteTarget, RemotePublish, RemotePublished } from '../../shared/remote/publish'
import type {
  RemotePage,
  RemotePageDone,
  RemotePageList,
  RemotePageOrder,
  RemotePageTicket
} from '../../shared/remote/pages'
import type { RemoteWork, RemoteWorkDone, RemoteWorkOrder } from '../../shared/remote/work'
import type {
  RemoteHanded,
  RemoteHandover,
  RemotePullAnswer,
  RemotePullList,
  RemotePullSessions,
  RemoteWaiting
} from '../../shared/remote/pulls'
import type { RemoteUpdate } from '../../shared/remote/update'
import type { Disposable } from './disposable'
import type { Logger } from './logger'

/**
 * Vorgang der Fehlversuche, die keine Einladung beenden und deren Menge offen ist: bei offener Einladung ohne Code oder
 * bei zu vielen Geräten, und jeder ohne offene Einladung (je Absender gedrosselt, aber für beliebig viele Absender). Das
 * Protokoll führt sie in einer eigenen Datei: Eine Flut verdrängte sonst alle übrigen Zeilen (agenten-zugriff/58).
 */
export const UNLIMITED_ATTEMPT = 'remote-control.pairing.unlimited'

/** Neue Sessions vom Handy (remote-control/10). Das Recht dazu prüft der Server je Gerät, alles andere der Hauptprozess. */
export interface RemoteStarts {
  projects(): RemoteProject[]
  /** Ohne offenes Projekt mit dieser Kennung nichts. */
  offer(project: string): Promise<RemoteOffer | undefined>
  start(input: RemoteStart, authorized: () => boolean): Promise<RemoteStarted>
}
/** Die Projektauswahl (remote-control/83). */
export interface RemoteProjects {
  /** Die offenen Projekte, dann die zuletzt geöffneten; `closed` nimmt der Server Geräten ohne das Recht zu starten. */
  list(): RemoteKnownProject[]
  /** Öffnet am Rechner ein Fenster für das Projekt; braucht wie ein Start das Recht dazu. */
  open(order: RemoteProjectOpen, authorized: () => boolean): Promise<RemoteProjectOpened>
}
/** Eigene Gruppen für Chats (remote-control/120). Lesen darf sie jedes gekoppelte Gerät; ändern braucht das Recht wie ein Favorit. */
export interface RemoteGroups {
  /** Nach Namen geordnet. */
  list(): RemoteGroup[]
  order(order: RemoteGroupOrder, authorized: () => boolean): RemoteGroupDone
}
/** Der Draft-PR einer Idee (remote-control/22); braucht wie ein Start das Recht dazu. */
export interface RemoteIdeas {
  /** Wohin ein Draft-PR aus diesem Chat ginge, ob Idee oder nicht. */
  place(id: string): Promise<RemoteTarget>
  publish(input: RemotePublish, authorized: () => boolean): Promise<RemotePublished>
}
/** Der Draft-PR aus den Änderungen eines anderen Chats (remote-control/212), mit demselben Recht. */
export interface RemoteWorks {
  look(id: string): Promise<RemoteWork>
  publish(input: RemoteWorkOrder, authorized: () => boolean): Promise<RemoteWorkDone>
}
/** Eine eigene Seite zum Ansehen: welche Fassung, und die Datei, mit der sie beginnt (remote-control/144). */
export interface RemoteDrawn {
  version: number
  entry: string
}
/** Eine gelesene Seite; woher das Handy eine eigene lädt, bestimmt der Server. */
export type RemotePageRead = (Omit<RemotePage, 'draft'> & { drawn?: RemoteDrawn }) | { reason: 'unavailable' }
/** Die Berichte der offenen Projekte (remote-control/143). Lesen darf sie jedes gekoppelte Gerät. */
export interface RemotePages {
  list(): Promise<RemotePageList>
  /** Ohne diese Seite in einem offenen Projekt nichts. */
  read(id: string): Promise<RemotePageRead | undefined>
  /** Eine Datei aus dem veröffentlichten Stand einer eigenen Seite. */
  file(id: string, version: number, file: string): Promise<{ data: Uint8Array; type: string } | undefined>
  /** Ein Ticket, das die Seite nennt. */
  ticket(id: string, ticket: string): Promise<RemotePageTicket | undefined>
  /** Ob die Chats eines Projekts welche anlegen dürfen; braucht das Recht, Freigaben zu erteilen. */
  allow(order: RemotePageOrder, authorized: () => boolean): Promise<RemotePageDone>
}
/** Die Pull Requests der offenen Projekte (remote-control/12). Ändern lässt sich nur die Übergabe an den Autopiloten. */
export interface RemotePulls {
  /** Ob eine Erweiterung sie anbietet; ohne sie gibt es den Bereich auf dem Handy nicht. */
  available(): boolean
  list(): Promise<RemotePullList>
  /** Welche auf eine Antwort warten. Dafür sieht der Rechner nur alle paar Minuten auf GitHub nach. */
  waiting(): Promise<RemoteWaiting>
  /** Gleicht jetzt mit GitHub ab; die nächste Liste nennt den Stand oder den Grund. */
  sync(): Promise<object>
  /** Ohne diesen Pull Request in einem offenen Projekt nichts. */
  read(id: string): Promise<RemotePullAnswer | undefined>
  /** Dasselbe, ohne auf die Plattform zu warten: der letzte Stand oder der aus Git (remote-control/214). */
  readAtOnce(id: string): Promise<RemotePullAnswer | undefined>
  /** Seine laufenden Sessions; `startIn` nimmt der Server Geräten ohne das Recht zu starten. */
  sessions(id: string): Promise<RemotePullSessions | undefined>
  /** Übergabe an den Autopiloten und zurück (remote-control/23); braucht wie ein Start das Recht dazu. */
  hand(input: RemoteHandover, authorized: () => boolean): Promise<RemoteHanded>
}
/** Die Inbox der offenen Projekte (remote-control/80). Lesen darf sie jedes gekoppelte Gerät; schreiben braucht das Recht zu starten. */
export interface RemoteInbox {
  /** Ob eine Erweiterung sie anbietet; ohne sie gibt es den Bereich auf dem Handy nicht. */
  available(): boolean
  list(): Promise<RemoteInboxList>
  /** Ohne diese Unterhaltung in einem offenen Projekt nichts. */
  read(id: string): Promise<RemoteInboxAnswer | undefined>
  act(order: RemoteInboxOrder, authorized: () => boolean): Promise<RemoteInboxDone>
}
/** Die Agenten der offenen Projekte (remote-control/81). Ändern braucht beide Rechte: Es bestimmt, was künftige Läufe dürfen. */
export interface RemoteAgents {
  available(): boolean
  list(): Promise<RemoteAgentProject[]>
  read(project: string, id: string): Promise<RemoteAgentAnswer | undefined>
  order(order: RemoteAgentOrder, authorized: () => boolean): Promise<RemoteAgentDone>
}
/** Die Rechte, die ein Gerät einzeln bekommt; anfangs hat es keines. */
export interface RemoteRights {
  control: boolean
  start: boolean
}
/** Kontingent, Verbrauch und Umgebung eines Chats (remote-control/221). Lesen darf sie jedes gekoppelte Gerät. */
export interface RemoteAbouts {
  /** Was der Rechner schon weiß. */
  readAtOnce(id: string): Promise<RemoteAbout | undefined>
  /** Dasselbe mit frisch gelesenem Kontingent; das kann viele Sekunden dauern. */
  read(id: string): Promise<RemoteAbout | undefined>
  /** Was dieser Chat verknüpft hat, zum Lesen (remote-control/238); nichts anderes aus dem Projekt. */
  linked(id: string, link: LinkRef): Promise<RemoteLinked | undefined>
}
export interface RemoteChat {
  id: string
  current(): boolean
  list(): Promise<RemoteRow[]>
  read(id: string): Promise<RemoteView | undefined>
  /** Der Verlauf vor dem Eintrag `before`, für Sessions, die das Handy nur liest. */
  earlier(id: string, before: number): Promise<RemoteHistory | undefined>
  /** Das `index`-te Bild, das mit dem Auftrag `turn` in diesem Chat gesendet wurde. */
  image(id: string, turn: string, index: number): Promise<RemoteImage | undefined>
  /** Sucht Einträge im Projekt dieses Chats oder in diesem offenen Projekt (remote-control/246); sonst nichts. */
  find(scope: FindScope, query: string): Promise<RemoteFound | undefined>
  /** `mayStart`: ob das Gerät Sessions starten darf; der Chat einer Idee beginnt nach seinem Ende einen neuen Lauf. */
  send(
    id: string,
    prompt: string,
    sequence: number,
    authorized?: () => boolean,
    mayStart?: () => boolean,
    attached?: RemoteAttached,
    /** Die Kennung, unter der das Handy den Auftrag kennt; an ihr findet es ihn im Verlauf wieder. */
    request?: string,
    /** Das Gerät, wenn eine wartende Nachricht nur ihm gehört; ohne ihn gehört sie allen Geräten. */
    sender?: string
  ): Promise<RemoteReceipt>
  /** `sender`: wie bei `send`; es nimmt dann nur eigene Nachrichten zurück und setzt nur eigene fort. */
  act(input: RemoteAction, authorized: () => boolean, sender?: string): Promise<RemoteReceipt>
  projects: RemoteProjects
  groups: RemoteGroups
  /** Was zum letzten Update der App zu sagen ist (remote-control/122); beim Entwickeln, sonst leer. */
  update(): RemoteUpdate
  starts: RemoteStarts
  ideas: RemoteIdeas
  works: RemoteWorks
  abouts: RemoteAbouts
  pulls: RemotePulls
  inbox: RemoteInbox
  agents: RemoteAgents
  pages: RemotePages
  watch(id: string, changed: () => void): { dispose(): void }
}
export interface RemoteShare {
  url: string
  code: string
  remembered(): boolean
  details(): RemoteDetails
  invite(): void
  /** Ändert die genannten Rechte; ohne `rights` entfernt es das Gerät. Ein Entzug gilt mit dem Aufruf, auch ungespeichert. */
  manage(id: string, rights?: Partial<RemoteRights>): Promise<RemoteUnsaved | undefined>
  /** Entfernt alle Geräte; geht auch nach `dispose` und noch einmal, wenn es sich nicht speichern ließ. */
  forget(): Promise<RemoteUnsaved | undefined>
  /** Der Entzug, der gilt, aber noch nicht in der Datei steht; stimmt auch nach `dispose`. */
  unsaved(): RemoteUnsaved['reason'] | undefined
  /** Schreibt diesen Entzug noch einmal und ändert sonst nichts; geht auch nach `dispose`. */
  save(): Promise<void>
  /** Meldet jede Änderung an Geräten und Rechten, sobald sie gilt. */
  watch(changed: () => void): Disposable
  dispose(): void
}

/**
 * Beginnt die Freigabe. `log` nennt Fehlversuche beim Koppeln und das Ende jeder Einladung, nie den Code.
 * `invites`: Ohne gekoppeltes Gerät steht sofort eine Einladung offen; `false`, wenn niemand vor dem Rechner sitzen muss.
 * `unbuilt`: Die Handyseite fehlt in dieser Installation.
 */
export type RemoteControl = (
  chat: RemoteChat,
  log: Pick<Logger, 'info' | 'warn' | 'error'>,
  invites?: boolean
) => Promise<RemoteShare | { reason: 'certificate' | 'network' | 'unbuilt' }>
