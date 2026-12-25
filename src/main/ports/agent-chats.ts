/**
 * Port „Chats eines Minimap-Agenten“ (agents-actors-and-personas/71): Der Mensch schreibt dem Agenten im Composer der
 * Agent Inbox; die Laufzeit der Agenten liest hier seine Nachrichten und schreibt ihre Antwort. Die Inbox ist eine
 * eigene Erweiterung: Sie bietet den Port über den Behälter der Beiträge (`agentChats`), abgeschaltet fehlt er, und
 * der Agent hat keine Chats.
 */
import type { AbsolutePath } from '../../shared/brands'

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
}

/** Eine Antwort; `key` ist je Antwort fest: Eine Wiederholung mit gleichem Inhalt legt keine zweite Nachricht an. */
export interface AgentChatReply {
  chat: string
  message: string
  key: string
  text: string
  /**
   * Der Agent hat auf diese Nachricht noch nichts geschrieben. Steht im Chat trotzdem schon eine Antwort unter seiner
   * Adresse, ist sie von einem Profil des Projekts, das inzwischen da war: Dann bleibt es bei dieser einen (`ok`).
   */
  first?: true
}

export type AgentChatRefusal = 'chat-archived' | 'chat-missing' | 'answer-unconfirmed'

export interface AgentChats {
  /**
   * Wo die Chats zu einer Umgebung liegen (ein Worktree teilt sie mit seinem Hauptordner), wenn dieser Rechner dort
   * schreibt und die Adresse des Agenten nicht schon einem Profil des Projekts gehört.
   */
  rootOf(environment: AbsolutePath, agentId: string): Promise<AbsolutePath | undefined>
  /**
   * Die Nachrichten des Menschen an den Agenten, die noch keine Antwort haben, auch schlichte. Nur belegte: Was ein
   * anderer als Datei ablegt, etwa mit einem geklonten Ordner, ist nie dabei, auch wenn es den Menschen als Absender
   * nennt.
   */
  open(root: AbsolutePath, agentId: string): Promise<readonly AgentChatMessage[]>
  /** Schreibt die Antwort in den Chat, oder sagt, warum er sie nicht annahm. */
  reply(
    root: AbsolutePath,
    agentId: string,
    reply: AgentChatReply
  ): Promise<{ ok: true } | { reason: AgentChatRefusal }>
}
