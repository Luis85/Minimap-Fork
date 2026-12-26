/**
 * Port „Chats eines Minimap-Agenten“ (agents-actors-and-personas/71): Der Mensch schreibt dem Agenten im Composer der
 * Agent Inbox; die Laufzeit der Agenten liest hier seine Nachrichten und schreibt ihre Antwort. Die Inbox ist eine
 * eigene Erweiterung: Sie bietet den Port über den Behälter der Beiträge (`agentChats`), abgeschaltet fehlt er, und
 * der Agent hat keine Chats.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { AgentHalt } from '../../shared/contract/minimap-agents'
import type { Refused } from '../../shared/file-problem'
import type { Disposable } from './disposable'

/** Eine Nachricht des Menschen an den Agenten, die Minimap auf diesem Rechner aus dem Composer veröffentlichte. */
export interface AgentChatMessage {
  chat: string
  id: string
  text: string
  /**
   * Die Umgebung des Fensters, in dem der Mensch schrieb (E250); sie übersteht einen Neustart. Ein Worktree teilt sich
   * den Chat mit seinem Hauptordner. Fehlt bei Nachrichten, zu denen Minimap sie nicht festhielt.
   */
  environment?: AbsolutePath
  /** Gerade kann niemand sie lesen, etwa weil ein Programm ihre Datei hält: ohne Text. Bald erneut fragen (AG4). */
  unreadable?: true
}

/** Eine Antwort; `key` ist je Antwort fest: Eine Wiederholung mit gleichem Inhalt legt keine zweite Nachricht an. */
export interface AgentChatReply {
  chat: string
  message: string
  key: string
  text: string
  /** Die `key` seiner früheren Antworten auf dieselbe Nachricht, falls sein Baum mehrere vorsieht. */
  earlier?: readonly string[]
}

/**
 * Gerade nicht festzustellen: Ein Commit läuft (`.git/index.lock`), oder etwas ließ sich nicht lesen. Bald erneut
 * fragen; es sagt nichts darüber, wem die Adresse gehört oder ob etwas offen ist.
 */
type AgentChatsUnsure = Refused<'unavailable'>

type AgentChatRefusal = 'chat-archived' | 'chat-missing' | 'answer-unconfirmed'

/** Was die Inbox anhält: mit `all` den ganzen Agenten, sonst die einzeln pausierten Chats. */
export interface AgentHalts {
  all?: AgentHalt
  chats: readonly string[]
}

/** Was der Nutzer in der Inbox anhält oder fortsetzt. */
export interface AgentPauseListener {
  /**
   * Die Pause oder `halt` unter diesem Ordner ist anders, oder ihr Stand ist erst jetzt lesbar; ebenso, wenn ein Profil
   * des Projekts entstand oder verschwand und `rootOf` darum etwas anderes sagen kann.
   */
  changed(root: AbsolutePath): void
  /**
   * Notstopp unter diesem Ordner: Laufendes endet, ohne auf das Speichern der Pause zu warten. Bis sie steht oder das
   * Speichern scheiterte, hält `paused` hier schon alles an; danach kommt `changed`.
   */
  emergency(root: AbsolutePath): void
}

export interface AgentChats {
  /**
   * Wo die Chats zu einer Umgebung liegen (ein Worktree teilt sie mit seinem Hauptordner), wenn dieser Rechner dort
   * schreibt und die Adresse des Agenten nicht schon einem Profil des Projekts gehört. `undefined` ist also eine
   * Antwort, `unavailable` keine.
   */
  rootOf(environment: AbsolutePath, agentId: string): Promise<AbsolutePath | undefined | AgentChatsUnsure>
  /**
   * Die Nachrichten des Menschen an den Agenten, die noch keine Antwort haben, auch schlichte. Nur belegte: Was ein
   * anderer als Datei ablegt, etwa mit einem geklonten Ordner, ist nie dabei, auch wenn es den Menschen als Absender
   * nennt. Was gerade nicht zu lesen ist, steht als `unreadable` darin und hält die übrigen Chats nicht auf.
   */
  open(root: AbsolutePath, agentId: string): Promise<readonly AgentChatMessage[] | AgentChatsUnsure>
  /**
   * Schreibt die Antwort in den Chat, oder sagt, warum er sie nicht annahm. Steht dort unter der Adresse des Agenten
   * schon eine, die nicht von ihm ist, bleibt es bei dieser einen (`ok`): Ein Profil des Projekts war inzwischen da.
   * Das zeigt immer der Chat, auch wenn der Agent nach einem Absturz nur weiß, dass er zu schreiben begann.
   * `unavailable`: Ein Commit kam dazwischen, oder der Chat ist gerade nicht zu lesen; vielleicht steht sie schon darin.
   * Dieselbe Antwort bald erneut schicken.
   */
  reply(
    root: AbsolutePath,
    agentId: string,
    reply: AgentChatReply
  ): Promise<{ ok: true } | { reason: AgentChatRefusal } | AgentChatsUnsure>
  /**
   * Welche Chats der Nutzer gerade anhält: mit der Pause der Inbox alle, sonst die einzeln pausierten. Ist der Stand
   * nicht lesbar, gelten alle als pausiert, wie bei der Zustellung der Inbox.
   */
  paused(root: AbsolutePath, agentId: string): Promise<(chat: string) => boolean>
  /** Warum `paused` hier anhält, für die Anzeige; nichts, solange der Stand noch nicht bekannt ist. */
  halt(root: AbsolutePath, agentId: string): Promise<AgentHalts | undefined>
  /** Meldet Pausen und Notstopps aller Ordner; das Ergebnis meldet ab. */
  follow(listener: AgentPauseListener): Disposable
}
