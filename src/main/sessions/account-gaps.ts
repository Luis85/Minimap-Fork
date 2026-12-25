/**
 * Was gilt, wenn `claude agents` nur für einen Teil der Konten antwortet (mehrere-konten/03): Über die Sessions der
 * übrigen ist dann nichts Neues bekannt. Sie gelten nicht als beendet, sonst setzte Minimap eine laufende ein zweites
 * Mal fort. Ihr letzter Stand bleibt einige Abfragen stehen, danach ist ihr Status unbekannt; wer eine frische Auskunft
 * braucht, bekommt einen Fehler.
 *
 * Dazu, woran es je Konto liegt (agenten-zugriff/68): Danach entscheidet das Beenden eines Kerns ohne Fenster.
 */
import { FIRST_ACCOUNT } from '../../shared/accounts/account'
import type { NotCheckedCause } from '../../shared/agent-api/own-commands'
import type { SessionId } from '../../shared/brands'
import { Failed, type Failure, type FailureKind } from '../../shared/failure'
import { messages } from '../../shared/i18n/current'
import type { TrackedActivity } from '../../shared/sessions/listed-activity'
import type { ClaudeCli } from '../ports/claude-cli'

type Snapshot = Map<SessionId, TrackedActivity>

/** Nach so vielen Abfragen ohne Antwort ist der alte Stand eines Kontos zu alt, um ihn zu zeigen. */
const MAX_FAILURES = 5

/** Was eine Abfrage neben den Sessions sagte, je Konto. */
interface ListingNotes {
  /** Die Konten, die nicht antworteten, während andere es taten. */
  unread: Set<string>
  /** Woran es bei jedem gescheiterten Konto lag, auch wenn alle scheiterten. */
  failures: Map<string, Failure>
  /** Die Konten, deren Antwort einen nicht lesbaren Eintrag enthielt. */
  unreadable: Set<string>
}

export const listingNotes = (): ListingNotes => ({ unread: new Set(), failures: new Map(), unreadable: new Set() })

export interface StatusGaps {
  /**
   * War der Stand schon bekannt und gilt nicht mehr, ganz oder für ein Konto? Dann kann eine Session laufen, von der
   * niemand mehr etwas weiß, auch eine ohne Transkript. Ein Rechner, auf dem `claude agents` nie antwortete, zählt nicht.
   */
  lost: boolean
  /** Die Konten, deren Liste sich nicht lesen ließ und deren letzter Stand nicht mehr gilt: Über ihre Sessions gilt nichts. */
  unanswered: ReadonlySet<string>
  /**
   * Die Konten, bei denen auch ohne gelistete Session etwas offen ist: Ihr Stand ging verloren, oder ihre letzte
   * Antwort enthielt einen nicht lesbaren Eintrag.
   */
  open: ReadonlySet<string>
  /** Die Konten, deren noch geltender Stand einen nicht lesbaren Eintrag enthält: Dahinter kann eine laufende Session stehen. */
  unreadable: ReadonlySet<string>
  /** Woran es je Konto liegt; ohne Eintrag ist nichts über den Grund bekannt. */
  causes: ReadonlyMap<string, NotCheckedCause>
}

/** Nur Fehler, die von `claude` selbst sprechen; alles andere heißt „nicht feststellbar“. Nie nach dem Text der Meldung. */
const CAUSES: Partial<Record<FailureKind, NotCheckedCause>> = {
  'not-started': 'claude-not-started',
  'timed-out': 'claude-no-answer',
  'answer-unreadable': 'claude-unreadable'
}

export function accountGaps(cli: Pick<ClaudeCli, 'accountOf'>) {
  /** Je Stand die Konten, die darin fehlen. */
  const missing = new WeakMap<Snapshot, ReadonlySet<string>>()
  /** Je Stand die Konten mit einem nicht lesbaren Eintrag. */
  const partly = new WeakMap<Snapshot, ReadonlySet<string>>()
  /** Je Konto die Abfragen am Stück, die ohne es blieben. */
  const failures = new Map<string, number>()
  /** Die Konten ohne Antwort, die vorher schon einmal antworteten. */
  const silent = new Set<string>()
  /** Woran es bei den Konten lag, die zuletzt scheiterten. */
  let failed: ReadonlyMap<string, Failure> = new Map()

  /** Ob die Session einem der Konten gehört, die nicht antworteten. */
  function unknown(sessionId: SessionId, unread: ReadonlySet<string> | undefined): boolean {
    if (!unread?.size) return false
    const account = cli.accountOf?.(sessionId)
    return account !== undefined && unread.has(account)
  }

  /**
   * Zählt je Konto die Abfragen ohne Antwort; wer wieder antwortet, zählt von vorn. `kept`: Es gibt einen letzten
   * Stand; ohne ihn, etwa nachdem alle Konten schwiegen, gilt gleich keiner.
   */
  function count(unread: ReadonlySet<string>, answered: boolean, kept: boolean): void {
    for (const account of [...failures.keys()].filter((known) => !unread.has(known))) {
      failures.delete(account)
      silent.delete(account)
    }
    for (const account of unread) {
      // Wer schon bei der ersten Antwort fehlte, zählt ab da mit und kommt hier nie dazu.
      if (answered && !failures.has(account)) silent.add(account)
      const before = kept ? (failures.get(account) ?? 0) : MAX_FAILURES
      failures.set(account, before + 1)
    }
  }

  /** Gilt noch, was dieses Konto ohne Antwort zuletzt sagte? */
  const hasStand = (account: string): boolean => silent.has(account) && (failures.get(account) ?? 0) < MAX_FAILURES

  /** Gehört die Session einem Konto ohne Antwort, dessen letzter Stand noch gilt? */
  function stillShown(id: SessionId, unread: ReadonlySet<string>): boolean {
    const account = cli.accountOf?.(id)
    return !!account && unread.has(account) && hasStand(account)
  }

  /** Die Konten ohne geltenden Stand; `sessions` fehlt, wenn für keines mehr einer gilt. */
  function withoutStand(sessions: Snapshot | undefined): string[] {
    if (sessions) return [...failures.keys()].filter((account) => !hasStand(account))
    // Scheiterten alle, steht jedes darin; nach einer Pause der Abfrage keines, dann ist auch das erste offen.
    return failed.size ? [...failed.keys()] : [FIRST_ACCOUNT.id]
  }

  function causesOf(partial: ReadonlySet<string>): Map<string, NotCheckedCause> {
    const causes = new Map<string, NotCheckedCause>()
    for (const account of partial) causes.set(account, 'claude-unreadable')
    for (const [account, { kind }] of failed) {
      // Solange der Stand mit dem unlesbaren Eintrag gilt, zählt er.
      if (!partial.has(account)) causes.set(account, CAUSES[kind] ?? 'sessions-unknown')
    }
    return causes
  }

  return {
    /** Ergänzt `found` um den letzten Stand der nicht gelesenen Konten. `answered`: Es gab schon eine Antwort. */
    keep(found: Snapshot, notes: ListingNotes, before: Snapshot | undefined, answered: boolean): Snapshot {
      const { unread, unreadable } = notes
      failed = notes.failures
      count(unread, answered, before !== undefined)
      const stale = before && partly.get(before)
      partly.set(found, new Set([...unreadable, ...[...(stale ?? [])].filter((id) => unread.has(id) && hasStand(id))]))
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
    /** Kein Konto antwortete. Ohne Angabe je Konto gilt `failure` für das erste: Mit nur einem nennt der Fehler keines. */
    allFailed(notes: ListingNotes, failure: Failure): void {
      failed = notes.failures.size ? notes.failures : new Map([[FIRST_ACCOUNT.id, failure]])
    },
    /** Die Abfrage ruhte: Kein Stand gilt mehr, und kein Fehler erklärt es. */
    paused(): void {
      failed = new Map()
    },
    /** Die Konten, die in diesem Stand fehlen. */
    of: (snapshot: Snapshot) => missing.get(snapshot),
    unknown,
    /** Was über die Sessions gerade nicht bekannt ist. `answered`: Es gab schon eine Antwort. */
    state(sessions: Snapshot | undefined, answered: boolean): StatusGaps {
      const unanswered = withoutStand(sessions)
      // Wer bei jeder Antwort fehlte, antwortete nie; auch die Antwort eines anderen Anbieters ist keine von ihm.
      const lost = unanswered.filter((account) => answered && (!failures.has(account) || silent.has(account)))
      const partial = (sessions && partly.get(sessions)) ?? new Set<string>()
      return {
        lost: lost.length > 0,
        unanswered: new Set(unanswered),
        open: new Set([...lost, ...partial]),
        unreadable: partial,
        causes: causesOf(partial)
      }
    },
    /** Vor allem, was nur bei genau diesem Stand sicher ist. */
    refuse(sessionId: SessionId, unread: ReadonlySet<string> | undefined): void {
      if (unknown(sessionId, unread))
        throw new Failed({ kind: 'cli-failed', message: messages().failures.common.accountUnread })
    }
  }
}
