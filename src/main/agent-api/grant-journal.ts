/**
 * Der Dienst über dem Journal der Erteilungen (agenten-zugriff/45, E84): Wer eine Stufe setzt oder ein Client-Token
 * anlegt, ruft ihn, bevor es wirkt. Er macht eine erschlichene Stufe sichtbar; eine Sicherheitsgrenze ist er nicht, denn
 * wer im selben Benutzerkonto schreibt, kann auch das Journal ändern oder löschen.
 *
 * - **Was gibt oder hebt** (`give`, `storing`): erst die Zeile, dann die Wirkung. Lässt sie sich nicht schreiben, ist die
 *   Antwort `not-recorded`, und der Aufrufer ändert nichts.
 * - **Was nimmt** (`take`): wirkt immer sofort. Eine Zeile, die sich nicht schreiben ließ, kommt vor der nächsten nach.
 * - **Abgleich** (`start`): Beim Start vergleicht er `agentApiAccess` mit dem, was nach dem Journal gilt. Ein Unterschied
 *   kam von außerhalb (`outside`) und bekommt einmal seine Zeile; die Stufe bleibt in Kraft.
 *
 * Das Protokoll nennt nur, dass etwas misslang, nie einen Eintrag.
 */
import { covers, type AccessLevel } from '../../shared/agent-api/access'
import { holderFromKey } from '../../shared/agent-api/caller'
import {
  grantStandOf,
  NO_GRANTS,
  sameHolding,
  type GrantEntry,
  type GrantFact,
  type GrantNote,
  type GrantStand,
  type GrantWay,
  type HeldLevel
} from '../../shared/agent-api/grant-journal'
import type { AbsolutePath } from '../../shared/brands'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import type { GrantJournalFile } from '../ports/grant-journal'
import type { Logger } from '../ports/logger'

interface GrantJournalParts {
  file: GrantJournalFile
  now: () => number
  platform: PathPlatform
  log: Pick<Logger, 'error'>
}

/** Ob eine Erteilung im Journal steht; ohne Zeile wirkt sie nicht. */
export type Recorded = { ok: true } | { reason: 'not-recorded' }

/** Die gespeicherten Stufen, wie `agentApiAccess` sie hält: Ordner → Halter → Stufe. */
type StoredAccess = Readonly<Record<string, Readonly<Record<string, AccessLevel>>>>
type Stored = GrantStand['stored'][number]

/** Eine Seite des Journals, neueste Einträge zuerst. */
export interface GrantPageQuestion {
  /** Nur ältere als diese Nummer. */
  readonly before?: number | undefined
  readonly limit: number
  /** Nur dieser Ordner; ohne Angabe jeder. */
  readonly environment?: AbsolutePath | undefined
}
interface GrantPage {
  entries: GrantEntry[]
  more: boolean
  /** Seit wann es das Journal gibt; davor weiß es nichts. */
  began?: number
  unreadable: number
}

const recorded = { ok: true } as const
const notRecorded = { reason: 'not-recorded' } as const
const OPERATION = 'agent-api.grant-journal'

const gives = ({ kind }: GrantFact): boolean => kind === 'granted' || kind === 'raised' || kind === 'token-created'

export function createGrantJournal({ file, now, platform, log }: GrantJournalParts) {
  let stand: GrantStand = NO_GRANTS
  /** Was schon wirkt, aber noch nicht im Journal steht. */
  let missing: GrantNote[] = []
  let failing = false

  function write(facts: readonly GrantFact[]): Recorded {
    const notes = [...missing, ...facts.map((fact) => ({ ...fact, at: now() }))]
    if (notes.length === 0) return recorded
    if ('reason' in file.append(notes)) {
      if (!failing) log.error(OPERATION, 'write-failed')
      failing = true
      return notRecorded
    }
    failing = false
    missing = []
    return recorded
  }

  const settle = (facts: readonly GrantFact[]): void => void (stand = grantStandOf(facts, platform, stand))

  function take(facts: readonly GrantFact[]): void {
    const at = now()
    if ('reason' in write(facts)) missing.push(...facts.map((fact) => ({ ...fact, at })))
    settle(facts)
  }

  /** Erst die Zeilen, dann `ok`; steht nur eine Stufe weniger darin, gilt es auch ohne sie. */
  function give(facts: readonly GrantFact[]): Recorded {
    if (!facts.some(gives)) {
      take(facts)
      return recorded
    }
    const written = write(facts)
    if ('ok' in written) settle(facts)
    return written
  }

  /** Je Halter und Ordner eine Stufe; zwei Schreibweisen desselben Ordners gelten wie im Register mit der höheren. */
  const levelsOf = (access: StoredAccess): Stored[] =>
    Object.entries(access)
      .flatMap(([folder, byHolder]) =>
        Object.entries(byHolder).map(([holder, level]) => ({ holder, environment: folder as AbsolutePath, level }))
      )
      .filter(({ holder }) => holderFromKey(holder) !== undefined)
      .reduce<Stored[]>((all, one) => {
        const same = all.find((other) => sameHolding(other, one, platform))
        if (same && covers(same.level, one.level)) return all
        return [...all.filter((other) => other !== same), one]
      }, [])

  /** Was `access` gegenüber dem Stand des Journals ändert, je Halter und Ordner höchstens ein Eintrag. */
  function changesTo(access: StoredAccess, way: GrantWay): GrantFact[] {
    const next = levelsOf(access)
    const gone = stand.stored.filter((one) => !next.some((other) => sameHolding(one, other, platform)))
    return [
      ...gone.map((one) => goneFact(one, way)),
      ...next.flatMap((one) => {
        const before = stand.stored.find((other) => sameHolding(one, other, platform))?.level
        return before === one.level ? [] : [changedFact(one, before, way)]
      })
    ]
  }

  return {
    /** Vor einer Erteilung, einer Hebung oder einem neuen Token; mit `not-recorded` darf es nicht wirken. */
    give: (fact: GrantFact): Recorded => give([fact]),

    /** Ein Ende oder eine Senkung; es wirkt, gleich ob die Zeile jetzt schon steht. */
    take: (...facts: readonly GrantFact[]): void => take(facts),

    /** Bevor Minimap `agentApiAccess` auf `access` setzt; mit `not-recorded` setzt es sie nicht. */
    storing: (access: StoredAccess, way: GrantWay): Recorded => give(changesTo(access, way)),

    /** `agentApiAccess` ist jetzt `access`: Was `storing` nicht schon eintrug, kam auf einem anderen Weg der App. */
    stored: (access: StoredAccess): void => take(changesTo(access, 'settings')),

    /**
     * Der Abgleich beim Start, bevor jemand etwas ändert. `access` ist `undefined`, wenn die Einstellung sich nicht
     * verlässlich lesen ließ: Dann hielte er jede ehrliche Erteilung für entfernt und beim nächsten Start für fremd.
     */
    start(access: StoredAccess | undefined): void {
      const read = file.read()
      if ('reason' in read || read.newer) {
        log.error(OPERATION, 'reason' in read ? read.reason : 'newer-version')
        stand = { ...NO_GRANTS, stored: access ? levelsOf(access) : [] }
        return
      }
      stand = grantStandOf(read.entries, platform)
      // Laufende Erteilungen enden mit dem Kern; steht noch eine offen, brach er ab, bevor er es eintrug.
      const crashed = stand.running.map((one): GrantFact => ({ kind: 'ended', ...one, way: 'core-ended' }))
      if (!access) return take(crashed)
      // Ein Journal mit kaputten Zeilen begann schon einmal: Was ihm fehlt, soll auffallen.
      const first = read.unreadable === 0 && !read.entries.some(({ kind }) => kind === 'began')
      const began: GrantFact[] = first ? [{ kind: 'began' }] : []
      take([...began, ...crashed, ...changesTo(access, first ? 'before-journal' : 'outside')])
    },

    /** Eine Seite des Journals, immer frisch gelesen. */
    page({ before, limit, environment }: GrantPageQuestion): GrantPage | { reason: 'journal-unreadable' } {
      const read = file.read()
      if ('reason' in read) return { reason: 'journal-unreadable' }
      const began = read.entries.find(({ kind }) => kind === 'began')?.at
      const asked = read.entries
        .filter(({ seq }) => before === undefined || seq < before)
        .filter(
          (one) =>
            environment === undefined || !('environment' in one) || sameFolder(one.environment, environment, platform)
        )
        .toReversed()
      return {
        entries: asked.slice(0, limit),
        more: asked.length > limit,
        ...(began !== undefined && { began }),
        unreadable: read.unreadable
      }
    }
  }
}

export type GrantJournal = ReturnType<typeof createGrantJournal>

/** Eine gespeicherte Stufe ist fort. */
function goneFact({ holder, environment, level }: Stored, way: GrantWay): GrantFact {
  if (level === 'off') return { kind: 'unblocked', holder, environment, term: 'stored', way }
  return { kind: 'ended', holder, environment, level, term: 'stored', way }
}

/** Eine gespeicherte Stufe ist neu oder anders als `before`. */
function changedFact(
  { holder, environment, level }: Stored,
  before: AccessLevel | undefined,
  way: GrantWay
): GrantFact {
  const at = { holder, environment, term: 'stored', way } as const
  const held = before === 'off' ? undefined : before
  if (level === 'off') return { kind: 'blocked', ...at, ...(held && { before: held }) }
  return levelFact({ ...at, level }, held)
}

/** Erteilt, gehoben, gesenkt oder, bei derselben Stufe, verlängert. */
export function levelFact(
  now: HeldLevel & Pick<Extract<GrantFact, { kind: 'granted' }>, 'term' | 'way'>,
  before: HeldLevel['level'] | undefined
): GrantFact {
  if (before === undefined || before === now.level) return { kind: 'granted', ...now }
  return { kind: covers(now.level, before) ? 'raised' : 'lowered', ...now, before }
}
