/**
 * Was gilt, wenn `claude agents` nur für einen Teil der Konten antwortet (mehrere-konten/03): Über die Sessions der
 * übrigen ist dann nichts Neues bekannt. Sie gelten nicht als beendet, sonst setzte Minimap eine laufende ein zweites
 * Mal fort. Ihr letzter Stand bleibt einige Abfragen stehen, danach ist ihr Status unbekannt; wer eine frische Auskunft
 * braucht, bekommt einen Fehler.
 */
import type { SessionId } from '../../shared/brands'
import { Failed } from '../../shared/failure'
import { messages } from '../../shared/i18n/current'
import type { TrackedActivity } from '../../shared/sessions/listed-activity'
import type { ClaudeCli } from '../ports/claude-cli'

type Snapshot = Map<SessionId, TrackedActivity>

/** Nach so vielen Abfragen ohne Antwort ist der alte Stand eines Kontos zu alt, um ihn zu zeigen. */
const MAX_FAILURES = 5

export function accountGaps(cli: Pick<ClaudeCli, 'accountOf'>) {
  /** Je Stand die Konten, die darin fehlen. */
  const missing = new WeakMap<Snapshot, ReadonlySet<string>>()
  /** Je Konto die Abfragen am Stück, die ohne es blieben. */
  const failures = new Map<string, number>()
  /** Die Konten ohne Antwort, die vorher schon einmal antworteten. */
  const silent = new Set<string>()

  /** Ob die Session einem der Konten gehört, die nicht antworteten. */
  function unknown(sessionId: SessionId, unread: ReadonlySet<string> | undefined): boolean {
    if (!unread?.size) return false
    const account = cli.accountOf?.(sessionId)
    return account !== undefined && unread.has(account)
  }

  /** Zählt je Konto die Abfragen ohne Antwort; wer wieder antwortet, zählt von vorn. */
  function count(unread: ReadonlySet<string>, answered: boolean): void {
    for (const account of [...failures.keys()].filter((known) => !unread.has(known))) {
      failures.delete(account)
      silent.delete(account)
    }
    for (const account of unread) {
      // Wer schon bei der ersten Antwort fehlte, zählt ab da mit und kommt hier nie dazu.
      if (answered && !failures.has(account)) silent.add(account)
      failures.set(account, (failures.get(account) ?? 0) + 1)
    }
  }

  /** Gilt noch, was dieses Konto ohne Antwort zuletzt sagte? */
  const hasStand = (account: string): boolean => silent.has(account) && (failures.get(account) ?? 0) < MAX_FAILURES

  /** Gehört die Session einem Konto ohne Antwort, dessen letzter Stand noch gilt? */
  function stillShown(id: SessionId, unread: ReadonlySet<string>): boolean {
    const account = cli.accountOf?.(id)
    return !!account && unread.has(account) && hasStand(account)
  }

  return {
    /** Ergänzt `found` um den letzten Stand der nicht gelesenen Konten. `answered`: Es gab schon eine Antwort. */
    keep(found: Snapshot, unread: ReadonlySet<string>, before: Snapshot | undefined, answered: boolean): Snapshot {
      count(unread, answered)
      if (!unread.size) return found
      missing.set(found, unread)
      for (const [id, tracked] of before ?? []) {
        if (found.has(id) || !stillShown(id, unread)) continue
        // Die Zeit für *frei* beginnt neu, wie nach einer gescheiterten Abfrage.
        const { idleSince: _idleSince, ...rest } = tracked
        found.set(id, rest)
      }
      return found
    },
    /** Die Konten, die in diesem Stand fehlen. */
    of: (snapshot: Snapshot) => missing.get(snapshot),
    unknown,
    /** Die Konten, über deren Sessions nichts gilt: Sie antworteten noch nie, oder ihr letzter Stand ist zu alt. */
    unanswered: (): ReadonlySet<string> => new Set([...failures.keys()].filter((account) => !hasStand(account))),
    /** Antwortete eines davon schon einmal? */
    lost: () => [...silent].some((account) => !hasStand(account)),
    /** Vor allem, was nur bei genau diesem Stand sicher ist. */
    refuse(sessionId: SessionId, unread: ReadonlySet<string> | undefined): void {
      if (unknown(sessionId, unread))
        throw new Failed({ kind: 'cli-failed', message: messages().failures.common.accountUnread })
    }
  }
}
