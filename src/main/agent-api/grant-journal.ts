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
 * - **Was in der Datei steht:** Die gespeicherten Stufen des Journals folgen `settings.json`, nicht dem Speicher der App.
 *   Ließ sie sich nicht schreiben, führt `unsaved` sie darum mit eigenem Weg (`not-saved`) zurück; sonst sähe die Änderung
 *   nach dem nächsten Start aus, als käme sie von außerhalb.
 *
 * Das Protokoll nennt nur, dass etwas misslang, nie einen Eintrag.
 */
import { covers, type AccessLevel } from '../../shared/agent-api/access'
import { holderFromKey } from '../../shared/agent-api/caller'
import {
  grantStandOf,
  holdingKey,
  NO_GRANTS,
  type GrantEntry,
  type GrantFact,
  type GrantNote,
  type GrantStand,
  type GrantWay,
  type HeldLevel,
  type StoredLevels
} from '../../shared/agent-api/grant-journal'
import type { AbsolutePath } from '../../shared/brands'
import { sameFolderKey, type PathPlatform } from '../../shared/path-containment'
import type { GrantJournalContent, GrantJournalFile } from '../ports/grant-journal'
import type { Logger } from '../ports/logger'

interface GrantJournalParts {
  file: GrantJournalFile
  now: () => number
  platform: PathPlatform
  log: Pick<Logger, 'error'>
}

/** Ob eine Erteilung im Journal steht; ohne Zeile wirkt sie nicht. */
export type Recorded = { ok: true } | { reason: 'not-recorded' }
/** Ob eine Stufe im Journal und in `settings.json` steht; ohne beides gilt sie nicht. */
export type Stored = Recorded | { reason: 'not-saved' }

/** Die gespeicherten Stufen, wie `agentApiAccess` sie hält: Ordner → Halter → Stufe. */
type StoredAccess = Readonly<Record<string, Readonly<Record<string, AccessLevel>>>>
type StoredLevel = HeldLevel<AccessLevel>

/** Eine Seite des Journals, neueste Einträge zuerst. */
interface GrantPageQuestion {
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
  /** Eine neuere Fassung hat im Journal geschrieben; ihre Zeilen fehlen in `entries`. */
  newer: boolean
}

/** Wie der Abgleich beim Start nennt, was er findet, und womit er beginnt. */
interface Opening {
  way: GrantWay
  marks: GrantFact[]
}

const recorded = { ok: true } as const
const notRecorded = { reason: 'not-recorded' } as const
const OPERATION = 'agent-api.grant-journal'

/** Was der Abgleich aus dem Journal schließt; `unread`: Die Einstellungen sind nicht lesbar, er findet also nichts. */
function openingOf({ entries, unreadable, newerAfter }: GrantJournalContent, unread: boolean): Opening {
  const resumed = entries.findLastIndex(({ kind }) => kind === 'resumed')
  // Was die neuere Fassung erteilte, kennt diese nicht: Einmal nimmt sie den Stand hin und sagt es, danach gleicht sie ab.
  if (newerAfter !== undefined && resumed < newerAfter)
    return { way: 'after-newer', marks: unread ? [] : [{ kind: 'resumed' }] }
  // Fehlt nur der Anfang, begann das Journal schon einmal: Was ihm fehlt, soll auffallen.
  const fresh = entries.length === 0 && unreadable === 0
  const began = entries.findLast((entry) => entry.kind === 'began')
  const waits = began?.unread === true && unreadable === 0
  if (unread) return { way: 'outside', marks: fresh ? [{ kind: 'began', unread: true }] : [] }
  return fresh || waits ? { way: 'before-journal', marks: [{ kind: 'began' }] } : { way: 'outside', marks: [] }
}

const gives = ({ kind }: GrantFact): boolean => kind === 'granted' || kind === 'raised' || kind === 'token-created'

export function createGrantJournal({ file, now, platform, log }: GrantJournalParts) {
  let stand: GrantStand = NO_GRANTS
  /** Was schon wirkt, aber noch nicht im Journal steht. */
  let missing: GrantNote[] = []
  let failing = false
  /** Die gespeicherten Stufen, wie sie zuletzt in `settings.json` ankamen. */
  let onFile: StoredLevels = NO_GRANTS.stored
  /** Die Einstellungen waren beim Start nicht lesbar und sind seitdem nicht neu geschrieben. */
  let lost = false
  /** Das Journal begann mit unlesbaren Einstellungen; erst danach steht fest, was schon vor ihm galt. */
  let waiting = false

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
  function levelsOf(access: StoredAccess): StoredLevels {
    const levels = new Map<string, StoredLevel>()
    for (const [folder, byHolder] of Object.entries(access)) {
      for (const [holder, level] of Object.entries(byHolder)) {
        if (!holderFromKey(holder)) continue
        const one = { holder, environment: folder as AbsolutePath, level }
        const key = holdingKey(one, platform)
        const same = levels.get(key)
        if (!same || !covers(same.level, level)) levels.set(key, one)
      }
    }
    return levels
  }

  /**
   * Was `next` gegenüber dem Stand des Journals ändert, je Halter und Ordner höchstens ein Eintrag; `gone` nennt den Weg
   * für das, was darin fehlt.
   */
  function changesTo(next: StoredLevels, way: GrantWay, goneBy = way): GrantFact[] {
    const gone = [...stand.stored].filter(([key]) => !next.has(key))
    return [
      ...gone.map(([, one]) => goneFact(one, goneBy)),
      ...[...next].flatMap(([key, one]) => {
        const before = stand.stored.get(key)?.level
        return before === one.level ? [] : [changedFact(one, before, way)]
      })
    ]
  }

  /** Was Minimap ändert. Nach unlesbaren Einstellungen fehlt darin alles Alte, ohne dass jemand es anfasste. */
  const changesBy = (access: StoredAccess, way: GrantWay): GrantFact[] =>
    changesTo(levelsOf(access), way, lost ? 'settings-lost' : way)

  /** `settings.json` hält jetzt, was nach dem Journal gespeichert ist. */
  function arrived(): void {
    onFile = stand.stored
    lost = false
  }

  return {
    /** Vor einer Erteilung, einer Hebung oder einem neuen Token; mit `not-recorded` darf es nicht wirken. */
    give: (fact: GrantFact): Recorded => give([fact]),

    /** Ein Ende oder eine Senkung; es wirkt, gleich ob die Zeile jetzt schon steht. */
    take: (...facts: readonly GrantFact[]): void => take(facts),

    /**
     * Bevor Minimap `agentApiAccess` auf `access` setzt; mit `not-recorded` setzt es sie nicht. `gives`: Es erteilt oder
     * hebt etwas und darf darum nicht gelten, wenn es sich dann nicht speichern lässt.
     */
    storing(access: StoredAccess, way: GrantWay): { ok: true; gives: boolean } | { reason: 'not-recorded' } {
      const changes = changesBy(access, way)
      const written = give(changes)
      return 'reason' in written ? written : { ok: true, gives: changes.some(gives) }
    },

    /** `access` steht jetzt in `settings.json`: Was `storing` nicht schon eintrug, kam auf einem anderen Weg der App. */
    stored(access: StoredAccess): void {
      take([...(waiting ? [{ kind: 'began' } as const] : []), ...changesBy(access, 'settings')])
      waiting = false
      arrived()
    },

    /** Die letzte Änderung kam nicht in `settings.json` an: Dort steht weiter, was vorher galt. */
    unsaved: (): void => take(changesTo(onFile, 'not-saved')),

    /**
     * Der Abgleich beim Start, bevor jemand etwas ändert. `access` ist `undefined`, wenn die Einstellung sich nicht
     * verlässlich lesen ließ: Dann hielte er jede ehrliche Erteilung für entfernt und beim nächsten Start für fremd.
     */
    start(access: StoredAccess | undefined): void {
      const read = file.read()
      if ('reason' in read) {
        log.error(OPERATION, read.reason)
        stand = { ...NO_GRANTS, stored: access ? levelsOf(access) : NO_GRANTS.stored }
        arrived()
        return
      }
      const { way, marks } = openingOf(read, access === undefined)
      if (way === 'after-newer') log.error(OPERATION, 'newer-version')
      stand = grantStandOf(read.entries, platform)
      // Laufende Erteilungen enden mit dem Kern; steht noch eine offen, brach er ab, bevor er es eintrug.
      const crashed = [...stand.running.values()].map((one): GrantFact => ({
        kind: 'ended',
        ...one,
        way: 'core-ended'
      }))
      take([...marks, ...crashed, ...(access ? changesTo(levelsOf(access), way) : [])])
      arrived()
      lost = access === undefined
      waiting = lost && marks.length > 0
    },

    /** Eine Seite des Journals, immer frisch gelesen. */
    page({ before, limit, environment }: GrantPageQuestion): GrantPage | { reason: 'journal-unreadable' } {
      const read = file.read()
      if ('reason' in read) return { reason: 'journal-unreadable' }
      const began = read.entries.find(({ kind }) => kind === 'began')?.at
      const folder = environment && sameFolderKey(environment, platform)
      const asked = read.entries
        .filter(({ seq }) => before === undefined || seq < before)
        .filter((one) => !folder || !('environment' in one) || sameFolderKey(one.environment, platform) === folder)
        .toReversed()
      return {
        entries: asked.slice(0, limit),
        more: asked.length > limit,
        ...(began !== undefined && { began }),
        unreadable: read.unreadable,
        newer: read.newerAfter !== undefined
      }
    }
  }
}

export type GrantJournal = ReturnType<typeof createGrantJournal>

/** Eine gespeicherte Stufe ist fort. */
function goneFact({ holder, environment, level }: StoredLevel, way: GrantWay): GrantFact {
  if (level === 'off') return { kind: 'unblocked', holder, environment, term: 'stored', way }
  return { kind: 'ended', holder, environment, level, term: 'stored', way }
}

/** Eine gespeicherte Stufe ist neu oder anders als `before`. */
function changedFact(
  { holder, environment, level }: StoredLevel,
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
