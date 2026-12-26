/**
 * Das Journal der Erteilungen (agenten-zugriff/45, E84): eine Zeile je Erteilung, Hebung, Senkung und Ende einer Stufe
 * und je Anlegen und Widerruf eines Client-Tokens. Es macht eine erschlichene Stufe sichtbar, es verhindert sie nicht.
 * Hier stehen die Form einer Zeile und was aus allen Zeilen folgt (`grantStandOf`); geschrieben wird im Hauptprozess
 * (`src/main/agent-api/grant-journal.ts`). Rein: kein Node, kein Electron.
 *
 * Eine Zeile trägt nie ein Token, seinen Hash oder seine gekürzte Form: Das Schema kennt dafür kein Feld.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../brands'
import { sameFolder, type PathPlatform } from '../path-containment'
import { ACCESS_DURATIONS, GRANT_LEVELS, type AccessLevel, type GrantLevel } from './access'
import { holderKeySchema } from './caller'
import { clientTokenNameSchema } from './caller-tokens'

/**
 * Die Fassung einer Zeile (`v`). Sie steigt nur, wenn sich die Bedeutung der Zeilen über Stufen ändert; eine neue Art
 * braucht keine, denn eine ältere App übergeht sie.
 */
export const GRANT_JOURNAL_VERSION = 1

/**
 * Auf welchem Weg es dazu kam, eine geschlossene Menge:
 * - `window-card`: die Karte der Anfrage im Fenster; `window-list`: „Beenden“ und „Alle beenden“ dort.
 * - `settings`: „Vorab erteilt“ der Einstellungen, auch jede andere Änderung an `agentApiAccess` durch Minimap.
 * - `cli-create`, `cli-grant`, `cli-revoke`: `minimap token` am Terminal; `window-token`: die Client-Tokens im Fenster.
 * - `terminal`: die Rückfrage im Terminal von `minimap serve` (agenten-zugriff/46).
 * - `expired`: Die Frist war um; `core-ended`: Der Kern endete, auch durch einen Absturz.
 * - `token-revoked`: Das Client-Token des Halters ist widerrufen.
 * - `outside`: außerhalb von Minimap geändert; `before-journal`: Es galt schon, bevor es das Journal gab.
 */
const GRANT_WAYS = [
  'window-card',
  'window-list',
  'settings',
  'cli-create',
  'cli-grant',
  'cli-revoke',
  'window-token',
  'terminal',
  'expired',
  'core-ended',
  'token-revoked',
  'outside',
  'before-journal'
] as const
export type GrantWay = (typeof GRANT_WAYS)[number]

/** Wie lange die Stufe gilt: die Frist einer laufenden Erteilung oder `stored`, ohne Frist in `agentApiAccess`. */
const GRANT_TERMS = [...ACCESS_DURATIONS, 'stored'] as const
export type GrantTerm = (typeof GRANT_TERMS)[number]

const time = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
/** Fortlaufend über alle Dateien des Journals, ab 1. */
export const grantSeqSchema = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const level = v.picklist(GRANT_LEVELS)

/** Wer und wo: der Schlüssel des Halters wie in `agentApiAccess` und der Ordner. */
const about = {
  holder: holderKeySchema,
  environment: v.pipe(v.string(), v.nonEmpty(), v.maxLength(4_096), v.brand('AbsolutePath')),
  /** Fehlt nur, wenn ein Aufrufer des Registers keinen nennt; die Wege der App nennen ihn alle. */
  way: v.optional(v.picklist(GRANT_WAYS))
}
const stamp = { seq: grantSeqSchema, at: time }
const held = { ...stamp, ...about, level, term: v.picklist(GRANT_TERMS) }
const switched = { ...stamp, ...about, term: v.literal('stored') }

export const grantEntrySchema = v.variant('kind', [
  /** Das Journal beginnt; davor weiß Minimap nichts. */
  v.object({ kind: v.literal('began'), ...stamp }),
  /** Erteilt oder dieselbe Stufe verlängert. */
  v.object({ kind: v.literal('granted'), ...held }),
  v.object({ kind: v.literal('raised'), ...held, before: level }),
  v.object({ kind: v.literal('lowered'), ...held, before: level }),
  /** Die Stufe `level` endete. */
  v.object({ kind: v.literal('ended'), ...held }),
  /** „Aus“ in `agentApiAccess` gesetzt; das ist mehr als kein Eintrag, denn der Nutzer hat es entschieden (E262). */
  v.object({ kind: v.literal('blocked'), ...switched, before: v.optional(level) }),
  /** „Aus“ entfernt: Es gilt wieder, was ohne Eintrag gilt. */
  v.object({ kind: v.literal('unblocked'), ...switched }),
  /** Die Anfrage nach `level` ist abgelehnt. */
  v.object({ kind: v.literal('declined'), ...stamp, ...about, level }),
  v.object({ kind: v.literal('token-created'), ...stamp, ...about, name: clientTokenNameSchema }),
  v.object({ kind: v.literal('token-revoked'), ...stamp, ...about })
])
/** Ein Eintrag des Journals. */
export type GrantEntry = v.InferOutput<typeof grantEntrySchema>

type Unnumbered<Entry> = Entry extends unknown ? Omit<Entry, 'seq'> : never
/** Ein Eintrag, bevor das Journal ihm seine Nummer gibt. */
export type GrantNote = Unnumbered<GrantEntry>

type Unstamped<Entry> = Entry extends unknown ? Omit<Entry, 'seq' | 'at'> : never
/** Was geschah, noch ohne Zeit und Nummer. */
export type GrantFact = Unstamped<GrantEntry>

/** Eine Stufe eines Halters in einem Ordner. */
export interface HeldLevel<Level = GrantLevel> {
  readonly holder: string
  readonly environment: AbsolutePath
  readonly level: Level
}
/** Eine laufende Erteilung, wie das Journal sie zuletzt kennt. */
interface RunningLevel extends HeldLevel {
  readonly term: GrantTerm
}

/** Was nach allen Einträgen gilt: gespeicherte Stufen (auch „Aus“) und laufende Erteilungen, je Halter und Ordner. */
export interface GrantStand {
  readonly stored: readonly HeldLevel<AccessLevel>[]
  readonly running: readonly RunningLevel[]
}
export const NO_GRANTS: GrantStand = { stored: [], running: [] }

/** Derselbe Halter im selben Ordner, nach denselben Regeln für Ordner wie im Register. */
export const sameHolding = (
  a: Pick<HeldLevel, 'holder' | 'environment'>,
  b: Pick<HeldLevel, 'holder' | 'environment'>,
  platform: PathPlatform
): boolean => a.holder === b.holder && sameFolder(a.environment, b.environment, platform)

/** Der Stand nach einem weiteren Eintrag; gespeicherte und laufende Stufen desselben Halters bleiben getrennt. */
function after(stand: GrantStand, entry: GrantFact, platform: PathPlatform): GrantStand {
  if (!('term' in entry)) return stand
  const { holder, environment, term } = entry
  const others = <One extends HeldLevel<AccessLevel>>(list: readonly One[]) =>
    list.filter((one) => !sameHolding(one, entry, platform))
  const held = 'level' in entry && entry.kind !== 'ended' ? entry.level : undefined
  if (term !== 'stored') {
    const running = held ? [{ holder, environment, level: held, term }] : []
    return { ...stand, running: [...others(stand.running), ...running] }
  }
  const level: AccessLevel | undefined = entry.kind === 'blocked' ? 'off' : held
  return { ...stand, stored: [...others(stand.stored), ...(level ? [{ holder, environment, level }] : [])] }
}

/** Der Stand nach allen Einträgen, in ihrer Reihenfolge. */
export const grantStandOf = (
  entries: readonly GrantFact[],
  platform: PathPlatform,
  from: GrantStand = NO_GRANTS
): GrantStand => entries.reduce((stand, entry) => after(stand, entry, platform), from)
