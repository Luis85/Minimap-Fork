import type {
  RemoteAction,
  RemoteHistory,
  RemoteOffer,
  RemoteProject,
  RemoteReceipt,
  RemoteRow,
  RemoteStart,
  RemoteStarted,
  RemoteView
} from '../../shared/remote'
import type { RemoteDetails } from '../../shared/remote/settings'
import type { StartProgress } from '../../shared/remote/start-steps'
import type { DeviceRights } from '../../shared/agent-api/devices'
import type { RemoteAbout, RemoteAgentLinks, RemoteLinked } from '../../shared/remote/about'
import type { LinkRef } from '../../shared/sessions/chat-links'
import type { FindScope, RemoteFound } from '../../shared/remote/mentions'
import type { RemoteAnswer, RemoteAnswered } from '../../shared/remote/question'
import type { RemoteSeen } from '../../shared/remote/seen'
import type { RemoteSight } from '../../shared/remote/sight'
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
  RemoteArranged,
  RemoteArrangement,
  RemoteHanded,
  RemoteHandover,
  RemotePullAnswer,
  RemotePullList,
  RemotePullSessions,
  RemotePullTicketAnswer,
  RemoteWaiting
} from '../../shared/remote/pulls'
import type { RemoteRanked, RemoteRanking } from '../../shared/remote/ranking'
import type { RemoteRoadmap } from '../../shared/remote/roadmap'
import type { RemoteUpdate } from '../../shared/remote/update'
import type { Logger } from './logger'
import type { RemoteGrant, RemoteGrantDecision, RemoteGrantRefusal } from '../../shared/remote/grants'
import type {
  RemoteAccess,
  RemoteAccessDecision,
  RemoteCheckContent,
  RemoteCheckDocument,
  RemoteCheckOrder,
  RemoteCheckProject,
  RemoteCheckRefusal,
  RemoteCheckGroupOrder,
  RemoteCheckGroupRefusal,
  RemotePullChecks
} from '../../shared/remote/checks'
import type { RemotePullCheckDone, RemotePullCheckOrder } from '../../shared/remote/pull-checks'
import type { RemoteAssigned, RemoteAssignment } from '../../shared/remote/agent-sessions'
import type { RemotePullTicketsDone, RemotePullTicketsOrder } from '../../shared/remote/pull-tickets'
import type { WriteFailure } from './write-failure'

/**
 * Vorgang der Fehlversuche, die keine Einladung beenden und deren Menge offen ist: bei offener Einladung ohne Code oder
 * bei zu vielen Geräten, und jeder ohne offene Einladung (je Absender gedrosselt, aber für beliebig viele Absender). Das
 * Protokoll führt sie in einer eigenen Datei: Eine Flut verdrängte sonst alle übrigen Zeilen (agenten-zugriff/58).
 */
export const UNLIMITED_ATTEMPT = 'remote-control.pairing.unlimited'

/** Neue Sessions vom Handy (remote-control/10). Das Recht dazu prüft der Server je Gerät, alles andere der Hauptprozess. */
export interface RemoteStarts {
  projects(): RemoteProject[] | Promise<RemoteProject[]>
  /** Ohne offenes Projekt mit dieser Kennung nichts. */
  offer(project: string): Promise<RemoteOffer | undefined>
  /** `report` erfährt jeden Schritt, `cancelled` bricht ihn ab; ein zweiter Aufruf mit derselben Kennung wartet nur mit. */
  start(
    input: RemoteStart,
    authorized: () => boolean,
    report?: (progress: StartProgress) => void,
    cancelled?: AbortSignal,
    /** Das Gerät, das ihn beginnt. */
    by?: string
  ): Promise<RemoteStarted>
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
/** Die Pull Requests der offenen Projekte (remote-control/12). Ändern lassen sich nur die Übergabe an den Autopiloten, ihre eigene Ordnung und die Rangfolge der Features. */
export interface RemotePulls {
  /** Ob eine Erweiterung sie anbietet; ohne sie gibt es den Bereich auf dem Handy nicht. */
  available(): boolean
  list(): Promise<RemotePullList>
  /** Dieselbe Liste mit Epics und Features (remote-control/325). */
  withFeatures(): Promise<RemotePullList>
  /** Die erledigten der offenen Projekte, die neuesten zuerst: je Projekt eine Seite ab der Stelle `from` (remote-control/321). */
  past(from: number): Promise<RemotePullList>
  /** Welche auf eine Antwort warten. Dafür sieht der Rechner nur alle paar Minuten auf GitHub nach. */
  waiting(): Promise<RemoteWaiting>
  /** Gleicht jetzt mit GitHub ab; die nächste Liste nennt den Stand oder den Grund. */
  sync(): Promise<object>
  /** Ohne diesen Pull Request in einem offenen Projekt nichts. */
  read(id: string): Promise<RemotePullAnswer | undefined>
  /** Dasselbe, ohne auf die Plattform zu warten: der letzte Stand oder der aus Git (remote-control/214). */
  readAtOnce(id: string): Promise<RemotePullAnswer | undefined>
  /** Eines seiner Tickets zum Lesen (remote-control/532); `path`: im Projekt. */
  ticket(id: string, path: string): Promise<RemotePullTicketAnswer | undefined>
  /** Seine laufenden Sessions; `startIn` nimmt der Server Geräten ohne das Recht zu starten. */
  sessions(id: string): Promise<RemotePullSessions | undefined>
  /** Übergabe an den Autopiloten und zurück (remote-control/23); braucht wie ein Start das Recht dazu. */
  hand(input: RemoteHandover, authorized: () => boolean): Promise<RemoteHanded>
  /** Setzt ihn im eigenen Baum an eine andere Stelle (318); braucht das Recht zu steuern. */
  arrange(input: RemoteArrangement, authorized: () => boolean): Promise<RemoteArranged>
  /** Legt einen eigenen Check an ihm an, ändert oder löscht ihn (checks/21); braucht dasselbe Recht. */
  changeCheck(input: RemotePullCheckOrder, authorized: () => boolean): Promise<RemotePullCheckDone>
  /** Verknüpft Tickets mit ihm oder löst sie (remote-control/530); braucht dasselbe Recht. */
  linkTickets(input: RemotePullTicketsOrder, authorized: () => boolean): Promise<RemotePullTicketsDone>
  /** Ordnet Epics und Features in der Konfiguration des Boards (327); braucht dasselbe Recht. */
  rank(input: RemoteRanking, authorized: () => boolean): Promise<RemoteRanked>
}
/** Bitten um eine Freigabe aus den offenen Projekten (checks/11); das Recht dazu prüft das Tor bei jedem Aufruf. */
export interface RemoteGrants {
  list(): Promise<RemoteGrant[]>
  decide(
    decision: RemoteGrantDecision,
    authorized: () => boolean
  ): Promise<{ value: true } | { reason: RemoteGrantRefusal }>
}
type CheckAnswer = Promise<{ value: true } | { reason: RemoteCheckRefusal }>
/** Die Checks der offenen Projekte (checks/14). Lesen darf sie jedes gekoppelte Gerät; alles andere braucht das Recht, Freigaben zu erteilen. */
export interface RemoteChecks {
  list(): Promise<RemoteCheckProject[]>
  /** Der Inhalt eines Checks vor der Freigabe. */
  content(project: string, name: string, pull?: string): Promise<RemoteCheckContent>
  /** Die eigenen Checks eines Pull Requests (checks/23). */
  ofPull(project: string, pull: string): Promise<RemotePullChecks>
  /** Das Dokument eines Checks, wie es in diesem Commit steht (checks/24). */
  document(at: {
    project: string
    name: string
    commit: string
    pull?: string | undefined
  }): Promise<RemoteCheckDocument>
  order(order: RemoteCheckOrder, authorized: () => boolean): CheckAnswer
  /** Eine offene Gruppe des Projekts anlegen oder ändern (checks/25). */
  saveGroup(
    order: RemoteCheckGroupOrder,
    authorized: () => boolean
  ): Promise<{ value: true } | { reason: RemoteCheckGroupRefusal }>
  /** Welche Agenten um Zugriff bitten; leer ohne das Recht, Freigaben zu erteilen. */
  access(): Promise<RemoteAccess[]>
  /** Ob einer davon ihn bekommt. */
  decideAccess(decision: RemoteAccessDecision, authorized: () => boolean): CheckAnswer
}
/** Die Inbox der offenen Projekte (remote-control/80). Lesen darf sie jedes gekoppelte Gerät; schreiben braucht das Recht zu starten. */
export interface RemoteInbox {
  /** Ob eine Erweiterung sie anbietet; ohne sie gibt es den Bereich auf dem Handy nicht. */
  available(): boolean
  list(search?: { project: string; term: string }): Promise<RemoteInboxList>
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
/** Kontingent, Verbrauch und Umgebung eines Chats (remote-control/221). Lesen darf sie jedes gekoppelte Gerät. */
export interface RemoteAbouts {
  /** Was der Rechner schon weiß. */
  readAtOnce(id: string): Promise<RemoteAbout | undefined>
  /** Dasselbe mit frisch gelesenem Kontingent; das kann viele Sekunden dauern. */
  read(id: string): Promise<RemoteAbout | undefined>
  /** Was dieser Chat verknüpft hat, zum Lesen (remote-control/238); nichts anderes aus dem Projekt. */
  linked(id: string, link: LinkRef): Promise<RemoteLinked | undefined>
  /** Die Ziele aller Chats, die in diesem offenen Projekt an diesem Agenten hängen, jedes einmal (536). */
  ofAgent(project: string, address: string): Promise<RemoteAgentLinks | undefined>
}
export interface RemoteChat {
  withToken(token: string): RemoteChat
  /** Bereits vom Server abgewiesen, ein Start (`start`) noch vor dem Lesen: Das Tor protokolliert den Versuch, ohne ihn auszuführen. */
  refused(input: 'start' | RemoteAction): Promise<void>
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
  /**
   * Eine Nachricht an eine Session. Welches Gerät sie schickt und was es darf, weiß das Tor: Der Chat einer Idee beginnt nach
   * seinem Ende einen neuen Lauf nur mit dem Recht zu starten.
   */
  send(
    id: string,
    prompt: string,
    sequence: number,
    authorized?: () => boolean,
    attached?: RemoteAttached,
    /** Die Kennung, unter der das Handy den Auftrag kennt; an ihr findet es ihn im Verlauf wieder. */
    request?: string
  ): Promise<RemoteReceipt>
  act(input: RemoteAction, authorized: () => boolean): Promise<RemoteReceipt>
  /** Welche Session das Gerät gerade zeigt (252); ob es ankam: Ohne Kopplung nimmt das Tor nichts. */
  show(sight: RemoteSight): Promise<boolean>
  /** Bis hierhin war ein Chat zu sehen (294); ob es ankam. */
  markRead(seen: RemoteSeen): Promise<boolean>
  /** Beantwortet die Frage eines Agenten (431); braucht das Recht zu steuern. */
  answer(order: RemoteAnswer): Promise<RemoteAnswered>
  /** Hängt Sessions an einen Agenten oder löst sie (535); braucht das Recht zu steuern. */
  assign(order: RemoteAssignment): Promise<RemoteAssigned>
  /** Die Roadmap dieses offenen Projekts, mit der Kopplung am Tor gelesen. */
  roadmap(project: string): Promise<RemoteRoadmap | undefined>
  projects: RemoteProjects
  groups: RemoteGroups
  /** Was zum letzten Update der App zu sagen ist (remote-control/122); beim Entwickeln, sonst leer. */
  update(): RemoteUpdate
  starts: RemoteStarts
  ideas: RemoteIdeas
  works: RemoteWorks
  abouts: RemoteAbouts
  pulls: RemotePulls
  grants: RemoteGrants
  checks: RemoteChecks
  inbox: RemoteInbox
  routines?(
    order: import('../../shared/remote/routines').RoutineOrder
  ): Promise<import('../../shared/remote/routines').RoutineReply>
  agents: RemoteAgents
  pages: RemotePages
  watch(id: string, changed: () => void, ended?: () => void): { dispose(): void }
}
/** Ein Gerät, das der Rechner an seinem Token erkennt, mit den Rechten von jetzt. */
export interface PairedDevice extends DeviceRights {
  readonly id: string
}
/**
 * Die gekoppelten Geräte, wie der Server sie braucht (agenten-zugriff/59). Den Bestand führt der Kern
 * (`src/main/agent-api/paired-devices.ts`); der Server erkennt daraus Aufrufer und koppelt, er verwaltet nicht.
 */
export interface PairedDevices {
  /** Das Gerät zu diesem Token; ein widerrufenes, abgelaufenes oder fremdes Token ergibt nichts. */
  recognize(token: string): PairedDevice | undefined
  /** Ist mindestens eines gekoppelt, und passt noch eines dazu? */
  any(): boolean
  full(): boolean
  /** Koppelt ein neues Gerät ohne Rechte; das Token kommt nur hier, einmal. */
  pair(name: string): Promise<{ token: string } | { reason: 'full' | 'not-saved' }>
  /** Meldet jede Änderung an Kopplungen und Rechten, sobald sie gilt; zurück kommt das Abmelden. */
  onChange(listener: () => void): () => void
}

/** Ein Zertifikat, das der Server vorzeigen will. */
export interface PresentedCertificate {
  readonly fingerprint: string
  /** Hinterlegt als `cert.pem`, nicht von Minimap erzeugt. */
  readonly custom: boolean
  /** Nur wenn Minimap es eben erzeugt hat, weil dieses abgelaufen war oder zur Adresse nicht passte. */
  readonly replaces?: string
  /**
   * Nur bei einem eben erzeugten: legt es im Ordner des Kontos ab. Erst danach liegt es beim
   * nächsten Einschalten wieder vor; darum ruft der Kern es, bevor er das Zertifikat als bekannt merkt.
   */
  keep?(): Promise<{ ok: true } | WriteFailure>
}
/**
 * Ob der Server mit einem Zertifikat starten darf (agenten-zugriff/63); den bekannten Fingerabdruck führt der Kern
 * (`src/main/agent-api/remote-certificate.ts`). `certificate-changed`: erst, wenn der Besitzer es am Fenster bestätigt.
 * `certificate-not-saved`: Es ließ sich nicht festhalten, `certificate`: Es ließ sich nicht ablegen; er startet nicht.
 */
export interface CertificateTrust {
  check(
    presented: PresentedCertificate
  ): Promise<{ ok: true } | { reason: 'certificate' | 'certificate-changed' | 'certificate-not-saved' }>
}

/** Wie die Kennung des Profils entsteht, aus der Seite und alter Bestand ihren Prüfwert bilden. */
export const remoteProfileId = (profile: string): string => 'minimap-app:' + profile

export interface RemoteShare {
  url: string
  code: string
  details(): RemoteDetails
  invite(): void
  /** Beendet den Server und eine offene Einladung; `forgotten`: weil der Nutzer alle Geräte entfernt hat. */
  dispose(cause?: 'forgotten'): void
}

/**
 * Beginnt die Freigabe. `log` nennt Fehlversuche beim Koppeln und das Ende jeder Einladung, nie den Code.
 * `invites`: Ohne gekoppeltes Gerät steht sofort eine Einladung offen; `false`, wenn niemand vor dem Rechner sitzen muss.
 * `unbuilt`: Die Handyseite fehlt in dieser Installation.
 */
export type RemoteControl = (
  chat: RemoteChat,
  devices: PairedDevices,
  certificate: CertificateTrust,
  log: Pick<Logger, 'info' | 'warn' | 'error'>,
  invites?: boolean
) => Promise<
  RemoteShare | { reason: 'certificate' | 'certificate-changed' | 'certificate-not-saved' | 'network' | 'unbuilt' }
>
