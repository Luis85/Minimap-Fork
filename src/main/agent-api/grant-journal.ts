/**
 * Der Dienst über dem Journal der Erteilungen (agenten-zugriff/45, E84): Wer eine Stufe setzt oder ein Client-Token
 * anlegt, ruft ihn, bevor es wirkt. Er macht eine erschlichene Stufe sichtbar; eine Sicherheitsgrenze ist er nicht, denn
 * wer im selben Benutzerkonto schreibt, kann auch das Journal ändern oder löschen.
 *
 * - **Was gibt, hebt oder verlängert** (`give`, `storing`): erst die Zeile, dann die Wirkung. Lässt sie sich nicht schreiben,
 *   ist die Antwort `not-recorded`, und der Aufrufer ändert nichts. Eine Frist hat nur eine laufende Erteilung; ob eine
 *   neue sie verlängert, vergleicht das Register.
 * - **Was nimmt** (`take`): wirkt immer sofort. Eine Zeile, die sich nicht schreiben ließ, kommt vor der nächsten nach.
 * - **Abgleich** (`start`): Beim Start vergleicht er `agentApiAccess` mit dem, was nach dem Journal gilt. Eine neue oder
 *   höhere Stufe kam von außerhalb (`outside`), denn Minimap schreibt dafür zuerst die Zeile. Fehlt etwas oder ist es
 *   niedriger, kann auch Minimaps eigene Zeile fehlen (`unexplained`). Beides bekommt einmal seine Zeile und bleibt in Kraft.
 *   Waren die Einstellungen oder das Journal beim Start nicht lesbar, holt er es nach, sobald Minimap sie neu schreibt.
 * - **Was gibt oder hebt**, sagt der Vergleich mit dem, was gerade gilt, nicht mit dem, was in der Datei steht: Nach
 *   unlesbaren Einstellungen oder einem „Beenden“, das sich nicht speichern ließ, gibt auch dieselbe Stufe wieder etwas.
 * - **Was in der Datei steht:** Die gespeicherten Stufen des Journals folgen `settings.json`, nicht dem Speicher der App.
 *   Ließ sie sich nicht schreiben, führt `unsaved` sie darum mit eigenem Weg (`not-saved`) zurück; sonst sähe die Änderung
 *   nach dem nächsten Start aus, als käme sie von außerhalb.
 *
 * Das Protokoll nennt nur, dass etwas misslang, nie einen Eintrag.
 */
import { covers, type AccessLevel } from '../../shared/agent-api/access'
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
import { isGain, storedLevels, type PreGrantedAccess } from '../../shared/agent-api/stored-access'
import { deviceStandOf, type DeviceStand } from '../../shared/agent-api/device-stand'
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
  /** So viele Einträge gelten schon, ließen sich aber noch nicht ins Journal schreiben. */
  pending: number
}

/** Wie der Abgleich beim Start nennt, was er findet, und womit er beginnt. */
interface Opening {
  way: GrantWay
  /** Was damit feststeht: Das Journal beginnt, oder es gilt nach einer neueren Fassung wieder. */
  marks: GrantFact[]
  /** Das Journal ist leer. */
  fresh: boolean
}

const recorded = { ok: true } as const
const notRecorded = { reason: 'not-recorded' } as const
const OPERATION = 'agent-api.grant-journal'

/** Was der Abgleich aus dem Journal schließt, sobald er die Einstellungen kennt. */
function openingOf({ entries, unreadable, newerAfter }: GrantJournalContent): Opening {
  const resumed = entries.findLastIndex(({ kind }) => kind === 'resumed')
  // Was die neuere Fassung erteilte, kennt diese nicht: Einmal nimmt sie den Stand hin und sagt es, danach gleicht sie ab.
  if (newerAfter !== undefined && resumed < newerAfter)
    return { way: 'after-newer', marks: [{ kind: 'resumed' }], fresh: false }
  // Fehlt nur der Anfang, begann das Journal schon einmal: Was ihm fehlt, soll auffallen.
  const fresh = entries.length === 0 && unreadable === 0
  // Nur die letzte Marke zählt: `resumed` entsteht erst mit bekannten Einstellungen, danach wartet nichts mehr.
  const mark = entries.findLast((entry) => entry.kind === 'began' || entry.kind === 'resumed')
  const waits = mark?.kind === 'began' && mark.unread === true && unreadable === 0
  return fresh || waits
    ? { way: 'before-journal', marks: [{ kind: 'began' }], fresh }
    : { way: 'outside', marks: [], fresh }
}

const gives = ({ kind }: GrantFact): boolean => kind === 'granted' || kind === 'raised' || kind === 'token-created'

export function createGrantJournal({ file, now, platform, log }: GrantJournalParts) {
  let stand: GrantStand = NO_GRANTS
  /** Was schon wirkt, aber noch nicht im Journal steht. */
  let missing: GrantNote[] = []
  let failing = false
  /** Die gespeicherten Stufen, wie sie zuletzt in `settings.json` ankamen. */
  let onFile: StoredLevels = NO_GRANTS.stored
  /** Was sich an den gespeicherten Stufen seit dem letzten Speichern änderte (`holdingKey`). */
  const touched = new Set<string>()
  /** Die Einstellungen waren beim Start nicht lesbar und sind seitdem nicht neu geschrieben. */
  let lost = false
  /**
   * Was der Abgleich schuldig blieb, weil die Einstellungen beim Start nicht lesbar waren, gleich beim wievielten Mal.
   * Sind sie neu geschrieben, steht alles darin fest, und danach ist eine unbekannte Stufe fremd.
   */
  let waiting: readonly GrantFact[] = []
  /** Das Journal ließ sich beim Start nicht lesen: Worauf es noch wartet, sagt es erst später (`catchUp`). */
  let unopened = false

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

  /** Erst die Zeilen, dann `ok`. */
  function give(facts: readonly GrantFact[]): Recorded {
    const written = write(facts)
    if ('ok' in written) settle(facts)
    return written
  }

  const levelsOf = (access: PreGrantedAccess): StoredLevels => storedLevels(access, platform)

  /**
   * Was `next` ändert, je Halter und Ordner höchstens ein Eintrag; `gone` nennt den Weg für das, was darin fehlt. Was
   * gegenüber `held` (was gerade gilt) gibt oder hebt, bekommt immer einen, auch wenn das Journal die Stufe für
   * gespeichert hält; für alles andere zählt dessen Stand.
   */
  function changesTo(
    next: StoredLevels,
    way: GrantWay,
    { gone = way, held = stand.stored }: { gone?: GrantWay; held?: StoredLevels } = {}
  ): GrantFact[] {
    return [
      ...[...stand.stored].filter(([key]) => !next.has(key)).map(([, one]) => goneFact(one, gone)),
      ...[...next].flatMap(([key, one]) => {
        const now = held.get(key)?.level
        if (isGain(one.level, now)) return [changedFact(one, now, way)]
        const known = stand.stored.get(key)?.level
        return known === one.level ? [] : [changedFact(one, known, way)]
      })
    ]
  }

  /** Nach unlesbaren Einstellungen fehlt in dem, was Minimap schreibt, alles Alte, ohne dass jemand es anfasste. */
  const goneBy = (way: GrantWay): GrantWay => (lost ? 'settings-lost' : way)

  /** Was der Abgleich beim Start findet. Von außerhalb kommt sicher nur, was gibt oder hebt. */
  const foundAtStart = (access: PreGrantedAccess, way: GrantWay): GrantFact[] =>
    changesTo(levelsOf(access), way, { gone: goneBy(way) }).map((fact) =>
      way === 'outside' && !gives(fact) && 'way' in fact ? { ...fact, way: 'unexplained' } : fact
    )

  /**
   * Ließ sich das Journal beim Start nicht lesen, steht mit neu geschriebenen Einstellungen fest, worauf es noch wartet: auf
   * den ersten Stand oder den nach einer neueren Fassung. Was dieser Lauf nicht selbst eintrug, galt schon beim Start.
   * Wartet es auf nichts, gleicht erst der nächste Start ab.
   */
  function catchUp(access: PreGrantedAccess): void {
    const read = file.read()
    if ('reason' in read) return
    unopened = false
    const { way, marks } = openingOf(read)
    if (marks.length === 0) return
    stand = { ...stand, stored: grantStandOf([...read.entries, ...missing], platform).stored }
    take([...marks, ...foundAtStart(access, way)])
  }

  /** `settings.json` hält jetzt, was nach dem Journal gespeichert ist. */
  function arrived(): void {
    onFile = stand.stored
    touched.clear()
    lost = false
  }

  /** Was statt der letzten Änderung in `settings.json` steht, je geändertem Halter und Ordner ein Eintrag. */
  function backToFile(): GrantFact[] {
    const facts = [...touched].flatMap((key) => {
      const file = onFile.get(key)
      const known = stand.stored.get(key)
      if (file) return [changedFact(file, known?.level, 'not-saved')]
      return known ? [goneFact(known, 'not-saved')] : []
    })
    touched.clear()
    return facts
  }

  return {
    /** Vor allem, was gibt, hebt oder verlängert, und vor einem neuen Token; mit `not-recorded` darf es nicht wirken. */
    give: (fact: GrantFact): Recorded => give([fact]),

    /** Ein Ende, eine Senkung oder eine kürzere Frist; es wirkt, gleich ob die Zeile jetzt schon steht. */
    take: (...facts: readonly GrantFact[]): void => take(facts),

    /**
     * Bevor Minimap `agentApiAccess` von `held`, was gerade gilt, auf `access` setzt; mit `not-recorded` setzt es sie
     * nicht. `gives`: Es erteilt oder hebt etwas und darf darum nicht gelten, wenn es sich dann nicht speichern lässt.
     */
    storing(
      access: PreGrantedAccess,
      way: GrantWay,
      held: PreGrantedAccess
    ): { ok: true; gives: boolean } | { reason: 'not-recorded' } {
      const changes = changesTo(levelsOf(access), way, { gone: goneBy(way), held: levelsOf(held) })
      const gain = changes.some(gives)
      if (!gain) take(changes)
      else if ('reason' in give(changes)) return notRecorded
      for (const fact of changes) if ('holder' in fact && 'environment' in fact) touched.add(holdingKey(fact, platform))
      return { ok: true, gives: gain }
    },

    /** `access` steht jetzt in `settings.json`: Was `storing` nicht schon eintrug, kam auf einem anderen Weg der App. */
    stored(access: PreGrantedAccess): void {
      const changes = changesTo(levelsOf(access), 'settings', { gone: goneBy('settings') })
      take([...waiting, ...changes])
      waiting = []
      if (unopened) catchUp(access)
      arrived()
    },

    /** Die letzte Änderung kam nicht in `settings.json` an: Dort steht weiter, was vorher galt. */
    unsaved: (): void => take(backToFile()),

    /**
     * Der Abgleich beim Start, bevor jemand etwas ändert. `access` ist `undefined`, wenn die Einstellung sich nicht
     * verlässlich lesen ließ: Dann hielte er jede ehrliche Erteilung für entfernt und beim nächsten Start für fremd.
     */
    start(access: PreGrantedAccess | undefined): void {
      const read = file.read()
      if ('reason' in read) {
        log.error(OPERATION, read.reason)
        stand = { ...NO_GRANTS, stored: access ? levelsOf(access) : NO_GRANTS.stored }
        arrived()
        lost = access === undefined
        unopened = true
        return
      }
      const { way, marks, fresh } = openingOf(read)
      if (way === 'after-newer') log.error(OPERATION, 'newer-version')
      stand = grantStandOf(read.entries, platform)
      // Laufende Erteilungen enden mit dem Kern; steht noch eine offen, brach er ab, bevor er es eintrug.
      const crashed = [...stand.running.values()].map((one): GrantFact => ({
        kind: 'ended',
        ...one,
        way: 'core-ended'
      }))
      const begun: GrantFact[] = fresh ? [{ kind: 'began', unread: true }] : []
      take([...(access ? marks : begun), ...crashed, ...(access ? foundAtStart(access, way) : [])])
      arrived()
      lost = access === undefined
      waiting = lost ? marks : []
    },

    /** Stehen Zeilen aus, weil sie sich nicht schreiben ließen? Direkt nach `take`: ob dessen Zeilen fehlen. */
    owes: (): boolean => missing.length > 0,

    /**
     * Was für die gekoppelten Geräte gilt (agenten-zugriff/59), frisch aus allen Dateien, auch den gedrehten, und dem, was
     * noch aussteht. Hat eine neuere Fassung geschrieben, zählt erst, was danach steht: Ihre Widerrufe kennt diese nicht.
     */
    devices(): DeviceStand | { reason: 'journal-unreadable' } {
      const read = file.read()
      if ('reason' in read) return { reason: 'journal-unreadable' }
      return deviceStandOf([...read.entries.slice(read.newerAfter ?? 0), ...missing])
    },

    /** Eine Seite des Journals, immer frisch gelesen. */
    page({ before, limit, environment }: GrantPageQuestion): GrantPage | { reason: 'journal-unreadable' } {
      const read = file.read()
      if ('reason' in read) return { reason: 'journal-unreadable' }
      const began = read.entries.find(({ kind }) => kind === 'began')?.at
      const folder = environment && sameFolderKey(environment, platform)
      const isHere = (one: GrantNote): boolean =>
        !folder || !('environment' in one) || sameFolderKey(one.environment, platform) === folder
      const asked = read.entries.filter((one) => (before === undefined || one.seq < before) && isHere(one)).toReversed()
      return {
        entries: asked.slice(0, limit),
        more: asked.length > limit,
        ...(began !== undefined && { began }),
        unreadable: read.unreadable,
        newer: read.newerAfter !== undefined,
        pending: missing.filter(isHere).length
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
