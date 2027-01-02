/**
 * Was die Fernsteuerung vom übrigen Hauptprozess braucht. Der Zusammenbau der Routen (`src/main/ipc/routes/all.ts`)
 * füllt es; hier stehen nur Typen.
 */
import type { RemoteCertificateStock, RemoteDeviceStock } from '../remote-control'
import type { BranchRefusal } from '../../shared/agent-api/operations/branch-your-own-chat'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { ImplOf } from '../../shared/capabilities'
import type { AccountLimit, QuotaWindow } from '../../shared/provider-quota'
import type { Serially } from '../../shared/util/serially'
import type { RemoteUpdate } from '../../shared/remote/update'
import type { RecentEnvironment } from '../../shared/environment'
import type { PathPlatform } from '../../shared/path-containment'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { NativeIdea } from '../../shared/sessions/native-idea'
import type { CoreEvent } from '../../shared/contract/events'
import type { BacklogFeatures } from '../ports/backlog-features'
import type { LinkMarks, LinkPlaces } from '../ports/chat-links'
import type { ChatWakes } from '../ports/chat-wakes'
import type { EventJournal } from '../ports/event-journal'
import type { Connection } from '../ports/connection'
import type { DataFolder } from '../ports/data-folder'
import type { DeviceGate } from '../ports/device-gate'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { FileWatcher } from '../ports/file-watcher'
import type { HandedPulls } from '../ports/handed-pulls'
import type { HeldMessages } from '../ports/held-messages'
import type { AnswerSenders } from '../ports/answer-senders'
import type { IdeaPublish } from '../ports/idea-publish'
import type { Logger } from '../ports/logger'
import type { MentionPlaces } from '../ports/mention-places'
import type { PhoneKey } from '../ports/phone-key'
import type { RemoteControl } from '../ports/remote-control'
import type { ChatGroups } from '../ports/chat-groups'
import type { SessionAgents } from '../ports/session-agents'
import type { ChatOrder } from '../ports/chat-order'
import type { PullOrder } from '../ports/pull-order'
import type { ServeShare } from '../ports/served-share'
import type { SessionFavorites } from '../ports/session-favorites'
import type { OpenEnvironment, WindowRegistry } from '../ports/window-registry'
import type { WorkPublish } from '../ports/work-publish'
import type { NativeSessions, Sessions } from '../sessions'
import type { Terminals } from '../terminal'
import type { AskForPages } from './agent-pages'
import type { ChatReads } from './chat-reads'
import type { LinkOwnChat } from './chat-links'
import type { AgentWakes } from './wake-subscribe'

/** Ein nativer Chat, wie der Session-Manager ihn führt. */
export type NativeItem = Extract<ReturnType<NativeSessions['find']>, { value: unknown }>['value']

export type PullViews = ImplOf<'pull-request-view', 'main'>
export type PullSessions = ImplOf<'pull-request-sessions', 'main'>
export type PullHandover = ImplOf<'pull-request-handover', 'main'>
export type InboxChats = ImplOf<'inbox-chats', 'main'>
export type AgentProfiles = ImplOf<'agent-profiles', 'main'>
export type AgentPages = ImplOf<'agent-pages', 'main'>
export type AgentQuestions = ImplOf<'agent-questions', 'main'>

/** `setup`: Die Befehle der Vorbereitung brauchen eine Zustimmung. `branch`: der Worktree, der dabei entstand und bleibt. */
export type NewChatWorktree = { path: string; branch: string } | { reason: 'setup' | 'worktree'; branch?: string }

/** Der Branch eines Pull Requests auf GitHub und sein Commit. */
export interface PullBranch {
  branch: string
  head: string
  /** Den Branch gibt es hier schon, nur in keinem Worktree. */
  existing?: true
}

/**
 * Neue Worktrees für Starts ohne Dialog; sie gehören dem, den der Aufrufer nennt. Der einer Idee
 * (`idea`) heißt nach ihrem Bereich und beginnt beim Hauptbranch, der eines Pull Requests (`pull`) checkt dessen Branch aus.
 */
export interface ChatWorktrees {
  available(root: AbsolutePath): Promise<boolean>
  create(
    root: AbsolutePath,
    start: {
      providerId: string
      owner: Connection
      current: () => boolean
      idea?: NativeIdea | undefined
      pull?: PullBranch
      /** Bricht das Anlegen und die Befehle der Vorbereitung ab. */
      signal?: AbortSignal
      /** Die Befehle der Vorbereitung beginnen. */
      preparing?: () => void
    }
  ): Promise<NewChatWorktree>
  /** Der angelegte Worktree blieb unbenutzt; der nächste Start am selben Ort nimmt ihn, solange ihn niemand anfasst. */
  leave(root: AbsolutePath, unused: { path: string; branch: string }, idea?: NativeIdea): Promise<void>
}

/** Die Aufgabe, die ein Agent aus seinem eigenen Chat auslagert (remote-control/211). */
export interface BranchOrder {
  environment: AbsolutePath
  /** Der Chat, dessen Agent fragt; er steht im Token, nie in der Eingabe. */
  session: SessionId
  task: string
  name?: string | undefined
}
export type BranchOutcome = { value: { chat: SessionId; name?: string } } | { reason: BranchRefusal }
export type AgentBranches = (order: BranchOrder) => Promise<BranchOutcome>

/** `instance`: das Konto. `native`: ein Chat der App; bei Codex hat er eine eigene Anmeldung. */
interface ChatAccount {
  instance: string
  native: boolean
}
interface ChatQuota {
  /** Das zuletzt Gelesene; fragt nichts ab. */
  known(account: ChatAccount): { windows: QuotaWindow[]; limit?: AccountLimit | undefined }
  /** Liest über den Zwischenspeicher nach; `known` nennt danach den Stand, auch wenn es scheiterte. */
  renew(account: ChatAccount): Promise<unknown>
}

interface RemoteStartSources {
  /** Das Standardkonto des Ordners für Claude, wie bei jedem Start ohne Wahl eines Kontos. */
  account(root: AbsolutePath): string | undefined
  worktrees: ChatWorktrees
}

/** Die Uhr des Rechners; Tests geben eine eigene, statt zu warten. */
interface Clock {
  now(): number
  wait(ms: number): Promise<void>
}

/** Der Strom der Ereignisse und sein Journal, wie ihn die Auslöser der Workflows lesen (138). */
export interface WakeFeed {
  every(handler: (event: CoreEvent) => void): () => void
  since: EventJournal['since']
  /** Ob das Ereignis zum Katalog gehört, also seine Erweiterung läuft. */
  accepts(name: string): boolean
}

export interface RemoteSources {
  /** Meldet, wenn sich die Anzeige eines Terminals ändert. */
  screenChanges(): { on(listener: () => void): { dispose(): void }; emit(): void }
  clock: Clock
  favorites: SessionFavorites
  /** Bis wohin jeder Chat gelesen ist, am Handy oder am Rechner. */
  reads: ChatReads
  groups: ChatGroups
  order: ChatOrder
  /** Zu welchem Agenten eine Session gehört (535). */
  sessionAgents: SessionAgents
  /** Die eigene Ordnung der Pull Requests. */
  pullOrder: PullOrder
  /** Die wartenden Nachrichten, auch nach dem Ende der Freigabe (157). */
  heldMessages: HeldMessages
  /** Das Gerät je Antwort, die ihr Agent noch nicht hat (432). */
  answerSenders: AnswerSenders
  phoneKey: PhoneKey
  /** Welche Chats Minimap bei einer Änderung weckt (124), und der Wächter für ihre Dateien. */
  wakes: ChatWakes
  watcher: Pick<FileWatcher, 'watch'>
  /** Die Ereignisse, die ein Agent für seinen Chat abonniert (138); ohne sie gibt es nur Dateien. */
  events?: WakeFeed | undefined
  /** Der lokale Server; fehlt er, lässt sich nichts freigeben. */
  host?: RemoteControl | undefined
  /** Welche Ordner für Geräte gesperrt sind (E267, E278) und welche Dateien Zugangsdaten enthalten (agenten-zugriff/73). */
  dataFolder?: Pick<DataFolder, 'closed' | 'credentials'> | undefined
  /** Das Tor der Agenten-API für das Token eines Geräts. */
  deviceGate?: DeviceGate | undefined
  /** Die gekoppelten Geräte und das Zertifikat; fehlt eines, lässt sich nichts freigeben. */
  devices?: RemoteDeviceStock | undefined
  certificate?: RemoteCertificateStock | undefined
  /** Nimmt entgegen, womit das Terminal von `minimap serve --remote` die Freigabe bedient, sobald es sie gibt (369). */
  serveShare?: ((share: ServeShare) => void) | undefined
  profile: string
  /** Nimmt entgegen, wo die laufende Freigabe steht und ob in ihr Nachrichten warten (64); die jüngste gilt. */
  shared?: ((current: () => { messageWaits(): boolean } | undefined) => void) | undefined
  /** Nimmt entgegen, womit ein Agent aus seinem eigenen Chat abzweigt (211); unabhängig von der Freigabe. */
  agentBranches?: ((branch: AgentBranches) => void) | undefined
  /** Nimmt entgegen, womit ein Agent seinen eigenen Chat wecken lässt (138). */
  agentWakes?: ((wakes: AgentWakes) => void) | undefined
  /** Nimmt entgegen, womit ein Agent um das Anlegen von Berichten bittet (143); unabhängig von der Freigabe. */
  askForPages?: ((ask: AskForPages) => void) | undefined
  /** Nimmt entgegen, womit ein Agent seinen eigenen Chat verknüpft (238); unabhängig von der Freigabe. */
  linkOwnChat?: ((link: LinkOwnChat) => void) | undefined
  /** Wo Verknüpfungen stehen und welche davon Agenten setzten (238); Änderungen an einem Chat gehen nacheinander. */
  links: { places: LinkPlaces; marks: LinkMarks; serially: Serially }
  /** Woraus die Suche nach Einträgen aus Minimap schöpft (246). */
  mentions: MentionPlaces
  /** Die Features des Boards (325); ohne sie zeigt das Handy keine. */
  features?: BacklogFeatures | undefined
  /** Was der Dienst beim Entwickeln zum letzten Update sagt (122); ohne ihn nichts. */
  updateNews?: (() => RemoteUpdate) | undefined
  /** Öffnet die App ihre Projekte nach einem Update selbst wieder (121): erfüllt, wenn das geschehen ist. */
  projectsOpened?: Promise<unknown> | undefined
  /** Ob die Freigabe mit der App beginnt (Einstellung `remoteControlAutoStart`). */
  autoStart?: boolean
  pathPlatform: PathPlatform
  registry: Pick<WindowRegistry, 'environmentPages'>
  /**
   * Wem ein Start im Projekt gehört: seinem Fenster, oder dem Kern, wenn es ohne Fenster offen ist (145). Ist es zu,
   * beginnt dort nichts.
   */
  ownerOf(root: AbsolutePath): Connection | undefined
  /** Alle offenen Projekte, auch die ohne Fenster (`minimap serve`), aber keines, das nur ein Client-Token öffnete. */
  openEnvironments(): readonly AbsolutePath[]
  /** Die zuletzt geöffneten Projekte, für die Namen der geschlossenen. */
  recentEnvironments(): readonly (OpenEnvironment & Pick<RecentEnvironment, 'missing'>)[]
  /** Öffnet ein zuletzt geöffnetes Projekt, in seinem Fenster oder am Server ohne; ob es gelang, sagt danach `openEnvironments`. */
  openProject(path: AbsolutePath): Promise<void>
  /** Der ausgecheckte Branch eines Ordners; ohne Git oder ohne Branch nichts. */
  branchOf?: ((cwd: string) => Promise<string | undefined>) | undefined
  /** Die Webadresse des Repositorys, aus dem ein Projekt stammt (275); ohne `origin` nichts. */
  repositoryOf?: ((root: AbsolutePath) => Promise<string | undefined>) | undefined
  /** Das Kontingent des Kontos, mit dem ein Chat läuft (remote-control/221); fehlt es, ist keines bekannt. */
  quota?: ChatQuota | undefined
  permitted(root: string, cwd: string, model?: string, instanceId?: string): boolean
  /** Was ein Start vom Handy braucht (remote-control/10). */
  start: RemoteStartSources
  /** Wer die Pull Requests anbietet (remote-control/12), bei jeder Frage neu gelesen; ohne Anbieter nichts. */
  pulls: () => PullViews | undefined
  /** Wer ihre Worktrees und Sessions kennt (remote-control/13), ebenso. */
  pullSessions: () => PullSessions | undefined
  /** Wer sie dem Autopiloten übergibt (remote-control/23), ebenso. */
  pullHandover: () => PullHandover | undefined
  /** Wer die Unterhaltungen der Inbox (remote-control/80) und ihre Agenten (81) kennt, ebenso. */
  inboxChats: () => InboxChats | undefined
  routines?: import('./routines').RoutineService | undefined
  agentProfiles: () => AgentProfiles | undefined
  /** Wer die Berichte der Projekte kennt (remote-control/143), ebenso. */
  agentPages: () => AgentPages | undefined
  /** Was Agenten den Nutzer fragen (431); fehlt, solange die Erweiterung aus ist. */
  agentQuestions: () => AgentQuestions | undefined
  /** Die Prompttexte aus dem einen Dienst, für die Übergabe an einen neuen Chat (remote-control/11). */
  promptText: PromptTextOf
  /** Für den Entwurf einer Idee in ihrem Worktree (remote-control/21). */
  files: Pick<EnvironmentFiles, 'list' | 'readText' | 'dataFolder' | 'guarded'>
  /** Legt aus einer Idee den Draft-PR an (remote-control/22); fehlt es, geht das hier nicht. */
  publish?: IdeaPublish | undefined
  /** Legt aus den Änderungen eines Chats den Draft-PR an (remote-control/212); fehlt es, geht das hier nicht. */
  publishWork?: WorkPublish | undefined
  /** Gleicht den Worktree eines Pull Requests mit seinem Branch auf GitHub ab, bevor und nachdem jemand den Autopiloten berät (25), und holt den Branch für einen neuen (29). */
  branches?: Pick<HandedPulls, 'advance' | 'pushed' | 'start'> | undefined
  log: Pick<Logger, 'info' | 'warn' | 'error'>
  list: Pick<
    Sessions,
    | 'onListed'
    | 'keepWatching'
    | 'sessionInEnvironment'
    | 'listedNow'
    | 'environmentList'
    | 'runningElsewhere'
    | 'listedAfresh'
    | 'cwdInEnvironment'
    | 'sessionHistory'
  >
  terminals: Pick<
    Terminals,
    'observeOutput' | 'terminalForInput' | 'terminalOwner' | 'beginPrompt' | 'endPrompt' | 'isChanging'
  > &
    Partial<Pick<Terminals, 'inputRevision' | 'currentWriter'>>
}
