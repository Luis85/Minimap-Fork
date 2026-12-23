/**
 * Veröffentlicht die Rückfrage eines Autopilot-Laufs (agent-inbox/13): Der Wächter hat eine neue Zeile `**Frage:**` im
 * Ticket gesehen und nennt Lauf, Zeile und Text; die Inbox stellt sie dem Nutzer und meldet den Lauf bei ihrem
 * Koordinator an. Der Schlüssel ist fest je Lauf und Zeile: Endet die App dazwischen, veröffentlicht die nächste
 * Lesung dieselbe Frage, nie eine zweite. Geht es nicht (kein beschreibbarer Stamm in diesem Ordner, etwa in einem
 * verknüpften Worktree), nennt sie `unavailable`, und der Lauf endet wie ohne Inbox.
 */
import { setTimeout as pause } from 'node:timers/promises'
import { INBOX_OWNER } from '../../../../shared/agent-inbox/questions'
import type { AbsolutePath } from '../../../../shared/brands'
import { sameFolder, type PathPlatform } from '../../../../shared/path-containment'
import type { InboxCoordinator } from '../../../agent-inbox'
import type {
  AskAutopilotQuestion,
  AutopilotQuestionAsk,
  AutopilotQuestionRuns
} from '../../../ports/autopilot-questions'
import type { Logger } from '../../../ports/logger'

/** Der Absender; kein Profil trägt ihn, darum bekommt kein Agent die Antwort zugestellt. */
export const AUTOPILOT_ACTOR = 'agent:minimap-autopilot'
/** So oft versucht sie es, wenn der Stamm kurz gesperrt ist (Git schreibt gerade, ein anderer Vorgang läuft). */
const ATTEMPTS = 3

interface Parts {
  coordinator: Pick<InboxCoordinator, 'resolve' | 'publish'>
  runs: Pick<AutopilotQuestionRuns, 'list' | 'register'>
  platform: PathPlatform
  log: Pick<Logger, 'error'>
  /** Wartezeit vor einem neuen Versuch; ab Werk 250 ms. */
  wait?: () => Promise<unknown>
}

export function autopilotAsks({ coordinator, runs, platform, log, wait = () => pause(250) }: Parts) {
  async function publish(root: AbsolutePath, ask: AutopilotQuestionAsk) {
    const resolved = await coordinator.resolve(root)
    if ('reason' in resolved) return resolved
    // Unterhaltungen und Läufe gehören zu einem Ordner; ein verknüpfter Worktree hat keine eigene Inbox.
    if (!sameFolder(resolved.value.root, root, platform)) return { reason: 'elsewhere' } as const
    return coordinator.publish(
      root,
      {
        inboxId: resolved.value.id,
        actor: AUTOPILOT_ACTOR,
        idempotencyKey: `autopilot-question:${ask.sessionId}:${ask.startedAt}:${ask.line}`,
        kind: 'question',
        to: [INBOX_OWNER],
        title: ask.title,
        body: ask.text,
        expectsResponse: true,
        replyTo: null,
        references: [{ kind: 'ticket', path: ask.ticket }]
      },
      async () => true
    )
  }

  async function attempt(root: AbsolutePath, ask: AutopilotQuestionAsk) {
    const receipt = await publish(root, ask)
    if ('reason' in receipt) return receipt
    const { ticket, startedAt, cwd, sessionId, line } = ask
    const registered = await runs.register(root, {
      ticket,
      startedAt,
      // An keinen Commit gebunden: Der Agent darf vor und nach der Frage committen.
      checkout: null,
      cwd,
      sessionId,
      line,
      actor: AUTOPILOT_ACTOR,
      threadId: receipt.threadId,
      questionId: receipt.messageId
    })
    return registered === 'unavailable' ? { reason: 'unavailable' as const } : 'asked'
  }

  return (async (root, ask) => {
    try {
      const known = (await runs.list(root)).some(
        (run) => run.sessionId === ask.sessionId && run.startedAt === ask.startedAt && run.line === ask.line
      )
      if (known) return 'asked'
      for (let left = ATTEMPTS; ;) {
        const result = await attempt(root, ask)
        if (result === 'asked') return 'asked'
        const transient = result.reason === 'unavailable' || result.reason === 'busy'
        if (!transient || --left === 0) return 'unavailable'
        await wait()
      }
    } catch (error) {
      log.error('Rückfrage des Autopiloten veröffentlichen', error)
      return 'unavailable'
    }
  }) satisfies AskAutopilotQuestion
}
