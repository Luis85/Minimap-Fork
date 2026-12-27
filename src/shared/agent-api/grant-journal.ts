/**
 * Das Journal der Erteilungen (agenten-zugriff/45, E84): eine Zeile je Erteilung, Hebung, Senkung und Ende einer Stufe
 * und je Anlegen und Widerruf eines Client-Tokens, dazu je Kopplung, Entfernen und Recht eines Geräts und je Wechsel des Zertifikats von Remote Control. Es macht eine erschlichene Stufe sichtbar, es verhindert sie nicht.
 * Hier stehen die Form einer Zeile und was aus allen Zeilen folgt (`grantStandOf`); geschrieben wird im Hauptprozess
 * (`src/main/agent-api/grant-journal.ts`). Rein: kein Node, kein Electron.
 *
 * Eine Zeile trägt nie ein Token oder seine gekürzte Form: Das Schema kennt dafür kein Feld. Den Hash trägt nur die Zeile
 * eines gekoppelten Geräts (agenten-zugriff/59): Der Abgleich des Bestands (`./device-stand.ts`) hielte sonst einen Eintrag
 * mit getauschtem Hash für echt.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../brands'
import { sameFolderKey, type PathPlatform } from '../path-containment'
import { ACCESS_DURATIONS, GRANT_LEVELS, type AccessLevel, type GrantLevel } from './access'
import { holderKeySchema } from './caller'
import { clientTokenNameSchema } from './caller-tokens'
import { DEVICE_RIGHTS, deviceHashSchema, deviceIdSchema } from './devices'
import { fingerprintSchema } from './remote-certificate'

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
 * - `outside`: außerhalb von Minimap erteilt oder gehoben, denn dafür schreibt Minimap immer zuerst die Zeile.
 * - `unexplained`: Beim Start fehlte die Stufe, war niedriger oder „Aus“. Das kann von außerhalb kommen oder von Minimap:
 *   Was nimmt, wirkt auch, wenn sich seine Zeile nicht schreiben lässt.
 * - `before-journal`: Es galt schon, bevor es das Journal gab.
 * - `not-saved`: Minimap konnte die Einstellungen nicht speichern; der Eintrag sagt, was in der Datei steht: weiter diese
 *   Stufe oder, bei `ended` und `unblocked`, keine. Ob sie gerade gilt, sagt er nicht.
 * - `settings-lost`: Die Einstellungen waren beim Start nicht lesbar und sind seitdem neu geschrieben.
 * - `after-newer`: vorgefunden, nachdem eine neuere Fassung im Journal geschrieben hatte.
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
  'unexplained',
  'before-journal',
  'not-saved',
  'settings-lost',
  'after-newer'
] as const
export type GrantWay = (typeof GRANT_WAYS)[number]

/** Wie lange die Stufe gilt: die Frist einer laufenden Erteilung oder `stored`, ohne Frist in `agentApiAccess`. */
const GRANT_TERMS = [...ACCESS_DURATIONS, 'stored'] as const
type GrantTerm = (typeof GRANT_TERMS)[number]

/** Bis zum letzten Zeitpunkt, den `Date` kennt: Eine spätere Zahl ließe sich nicht zeigen, die Zeile gilt als unlesbar. */
const time = v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(8.64e15))
/**
 * Fortlaufend über alle Dateien des Journals, ab 1. Die Grenze liegt weit unter der letzten sicheren ganzen Zahl: Eine
 * beschädigte Nummer am Ende des Zahlenraums ließe sonst keine nächste zu.
 */
export const grantSeqSchema = v.pipe(v.number(), v.safeInteger(), v.minValue(1), v.maxValue(2 ** 52))
const level = v.picklist(GRANT_LEVELS)

/** Der Ordner einer Stufe, wie er in `agentApiAccess` steht. */
export const grantFolderSchema = v.pipe(v.string(), v.nonEmpty(), v.maxLength(4_096), v.brand('AbsolutePath'))

/** Wer und wo: der Schlüssel des Halters wie in `agentApiAccess` und der Ordner. */
const about = {
  holder: holderKeySchema,
  environment: grantFolderSchema,
  /** Fehlt nur, wenn ein Aufrufer des Registers keinen nennt; die Wege der App nennen ihn alle. */
  way: v.optional(v.picklist(GRANT_WAYS))
}
const stamp = { seq: grantSeqSchema, at: time }
const held = { ...stamp, ...about, level, term: v.picklist(GRANT_TERMS) }
/** Ein gekoppeltes Gerät: an keinen Ordner gebunden (E148) und ohne Halter. */
const ofDevice = { ...stamp, device: deviceIdSchema, hash: deviceHashSchema }
/** Das Zertifikat, mit dem Remote Control von da an startet. */
const ofCertificate = { ...stamp, fingerprint: fingerprintSchema }
const switched = { ...stamp, ...about, term: v.literal('stored') }

export const grantEntrySchema = v.variant('kind', [
  /**
   * Das Journal beginnt; davor weiß Minimap nichts. `unread`: Die Einstellungen waren dabei nicht lesbar, was schon galt,
   * nimmt erst der nächste Start mit lesbaren auf; dann steht der Anfang ein zweites Mal da.
   */
  v.object({ kind: v.literal('began'), ...stamp, unread: v.optional(v.literal(true)) }),
  /** Eine neuere Fassung hatte geschrieben, deren Zeilen diese nicht kennt; ab hier gilt der Abgleich wieder. */
  v.object({ kind: v.literal('resumed'), ...stamp }),
  /** Erteilt oder dieselbe Stufe mit neuer Frist. */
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
  /** Aktivierungen liegen je Ordner im Profil und gehören nicht zum Abgleich mit agentApiAccess. */
  v.object({ kind: v.literal('agent-activated'), ...stamp, ...about, level }),
  v.object({ kind: v.literal('agent-deactivated'), ...stamp, ...about }),
  v.object({ kind: v.literal('token-created'), ...stamp, ...about, name: clientTokenNameSchema }),
  v.object({ kind: v.literal('token-revoked'), ...stamp, ...about }),
  /** Ein Gerät von Remote Control ist gekoppelt; seine Frist zählt ab `at` (agenten-zugriff/59). */
  v.object({ kind: v.literal('device-paired'), ...ofDevice }),
  v.object({ kind: v.literal('device-removed'), ...ofDevice }),
  v.object({ kind: v.literal('device-right-granted'), ...ofDevice, right: v.picklist(DEVICE_RIGHTS) }),
  v.object({ kind: v.literal('device-right-withdrawn'), ...ofDevice, right: v.picklist(DEVICE_RIGHTS) }),
  /** Der Besitzer hat ein Zertifikat übernommen, das Minimap in diesem Profil nicht kannte (agenten-zugriff/63). */
  v.object({ kind: v.literal('certificate-confirmed'), ...ofCertificate }),
  /** Minimap hat sein eigenes ersetzt, weil es abgelaufen war oder zur Adresse nicht mehr passte. */
  v.object({ kind: v.literal('certificate-renewed'), ...ofCertificate })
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

/** Gespeicherte Stufen (auch „Aus“) je Halter und Ordner (`holdingKey`). */
export type StoredLevels = ReadonlyMap<string, HeldLevel<AccessLevel>>

/** Was nach allen Einträgen gilt: gespeicherte Stufen und laufende Erteilungen, je Halter und Ordner. */
export interface GrantStand {
  readonly stored: StoredLevels
  readonly running: ReadonlyMap<string, RunningLevel>
}
export const NO_GRANTS: GrantStand = { stored: new Map(), running: new Map() }

/** Der Halter in seinem Ordner, gleich für jede Schreibweise, die auch im Register derselbe Ordner ist. */
export const holdingKey = (
  { holder, environment }: Pick<HeldLevel, 'holder' | 'environment'>,
  platform: PathPlatform
): string => `${holder} ${sameFolderKey(environment, platform)}`

/** Die Stufe, die nach dem Eintrag gilt; ohne eine gilt keine mehr. */
function levelAfter(entry: Extract<GrantFact, { term: GrantTerm }>): AccessLevel | undefined {
  if (entry.kind === 'blocked') return 'off'
  return entry.kind === 'ended' || entry.kind === 'unblocked' ? undefined : entry.level
}

/**
 * Der Stand nach allen Einträgen, in ihrer Reihenfolge; gespeicherte und laufende Stufen desselben Halters bleiben
 * getrennt.
 */
export function grantStandOf(
  entries: readonly GrantFact[],
  platform: PathPlatform,
  from: GrantStand = NO_GRANTS
): GrantStand {
  const stored = new Map(from.stored)
  const running = new Map(from.running)
  for (const entry of entries) {
    if (!('term' in entry)) continue
    const { holder, environment, term } = entry
    const key = holdingKey(entry, platform)
    const level = levelAfter(entry)
    const levels = term === 'stored' ? stored : running
    if (!level) levels.delete(key)
    else if (term === 'stored') stored.set(key, { holder, environment, level })
    else if (level !== 'off') running.set(key, { holder, environment, level, term })
  }
  return { stored, running }
}
