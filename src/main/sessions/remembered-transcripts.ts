/**
 * Was die Sessionliste aus den Verläufen weiß, je Session gemerkt (remote-control/350). Jede Zeile braucht sechs Angaben aus
 * ihrem Verlauf, und jede Liste fragte sie für alle Sessions neu, bei jeder Zeile, die irgendein Agent schrieb. Hier gilt
 * eine Angabe, bis der Wächter ihre Session nennt. Sagt er nicht eindeutig, welche, gilt keine mehr.
 */
import type { SessionId } from '../../shared/brands'
import type { TranscriptChange, TranscriptIndex } from '../ports/claude-data'

/** Eine Angabe zu einer Session, oder zu ihrer heutigen und ihren früheren IDs. */
interface Remembered<T> {
  read(ids: readonly SessionId[], ask: () => Promise<T>): Promise<T>
  forget(id: SessionId): void
  clear(): void
}

function remember<T>(): Remembered<T> {
  const answers = new Map<string, Promise<T>>()
  /** Unter welchen Schlüsseln eine Session vorkommt. */
  const keys = new Map<SessionId, Set<string>>()
  return {
    read(ids, ask) {
      const key = ids.join(' ')
      const known = answers.get(key)
      if (known) return known
      const answer = ask()
      answers.set(key, answer)
      for (const id of ids) keys.set(id, (keys.get(id) ?? new Set()).add(key))
      // Ein Fehlschlag bleibt nicht.
      answer.catch(() => answers.get(key) === answer && answers.delete(key))
      return answer
    },
    forget(id) {
      for (const key of keys.get(id) ?? []) answers.delete(key)
      keys.delete(id)
    },
    clear() {
      answers.clear()
      keys.clear()
    }
  }
}

export interface RememberedTranscripts extends TranscriptIndex {
  /** Der Wächter meldet eine Änderung; ohne Angabe, oder wenn die Session mehrere Verläufe hat, gilt nichts mehr. */
  forget(change?: TranscriptChange): void
}

export function rememberTranscripts(index: TranscriptIndex): RememberedTranscripts {
  const summaries = remember<Awaited<ReturnType<TranscriptIndex['summaryOf']>>>()
  const subagents = remember<Awaited<ReturnType<TranscriptIndex['subagentsOf']>>>()
  const started = remember<Awaited<ReturnType<TranscriptIndex['startedSessionsOf']>>>()
  const launched = remember<SessionId | undefined>()
  const cleared = remember<SessionId | undefined>()
  const jobs = remember<string | undefined>()
  const all = [summaries, subagents, started, launched, cleared, jobs]
  const times = new Map<SessionId, number>()

  function modifiedAt(id: SessionId): number | undefined {
    const time = times.get(id) ?? index.modifiedAt(id)
    if (time !== undefined) times.set(id, time)
    return time
  }
  function forgetAll(): void {
    for (const memory of all) memory.clear()
    times.clear()
  }
  function forgetSession(id: SessionId): void {
    for (const memory of all) memory.forget(id)
    times.delete(id)
  }
  /** Ohne Verlauf bleibt nichts gemerkt: Wem eine neue Session gehört, steht oft erst nach der nächsten Liste fest. */
  const isKnown = (ids: readonly SessionId[]): boolean => ids.every((id) => modifiedAt(id) !== undefined)
  const read = <T>(memory: Remembered<T>, ids: readonly SessionId[], ask: () => Promise<T>): Promise<T> =>
    isKnown(ids) ? memory.read(ids, ask) : ask()

  return {
    ...index,
    modifiedAt,
    summaryOf(id, options) {
      if (options?.fresh) summaries.forget(id)
      return read(summaries, [id], () => index.summaryOf(id, options))
    },
    subagentsOf: (ids) => read(subagents, ids, () => index.subagentsOf(ids)),
    startedSessionsOf: (ids) => read(started, ids, () => index.startedSessionsOf(ids)),
    launchedFrom: (ids) => read(launched, ids, () => index.launchedFrom(ids)),
    clearedFrom: (id) => read(cleared, [id], () => index.clearedFrom(id)),
    jobOf: (id) => read(jobs, [id], () => index.jobOf(id)),
    forget(change) {
      if (!change || change.kind === 'ambiguous') forgetAll()
      else forgetSession(change.sessionId)
    }
  }
}
