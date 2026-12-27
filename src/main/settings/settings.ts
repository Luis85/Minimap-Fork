/**
 * Die Einstellungen der App im Hauptprozess (app-rahmen/50): die Tür, durch die Fenster und
 * Fachmodule sie lesen und setzen; wo ein Schlüssel liegt, weiß sein Speicher (`./layered-store.ts`). Welche es gibt, mit Schema und Vorgabe, sagt die
 * Liste `SETTINGS` (`src/shared/settings.ts`). Gilt für alle Fenster und bleibt
 * über einen Neustart; jede Änderung geht als `settings.changed` an alle Fenster.
 *
 * Was Rechte trägt (app-rahmen/133), liest `get` jedes Mal frisch, und `set` nimmt es vom Kern nicht an: Setzen darf nur
 * der Besitzer, über `fromWindow` (der Kanal der Fenster) oder `setAtGate` (das Tor, nur für `agentApiAccess`).
 */
import type { AbsolutePath } from '../../shared/brands'
import { settings as settingsContract } from '../../shared/contract/settings'
import {
  SETTING_KEYS,
  settingDefaults,
  type SettingChange,
  type SettingKey,
  type SettingValue,
  type SettingValues
} from '../../shared/settings'
import type { WindowConnection } from '../ports/connection'
import type { SettingCaller, SettingsStanding, SettingsStore } from '../ports/settings-store'
import { settingsWrites } from './writes'
import type { Broadcast } from '../page/publish'
import type { Logger } from '../ports/logger'

/** Zwei Werte einer Einstellung sind gleich, wenn sie als JSON gleich sind (Listen, Objekte je Ordner). */
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

const CORE = { kind: 'core' } as const
const GATE = { kind: 'gate' } as const
const NOTHING_WRONG: SettingsStanding = { unreadable: [], secrets: { moved: true } }

/** Werte je Ordner, die das Fenster mit dem bekommt, was Worktrees erben. */
const APPLIED = ['markdownImageAccess', 'ollamaFolderMcpServers'] as const
const isApplied = (key: SettingKey): key is (typeof APPLIED)[number] => (APPLIED as readonly SettingKey[]).includes(key)

/** Die Einstellungen, einmal im Zusammenbau angelegt. Sie lesen den Stand erst, wenn jemand fragt. */
export function createSettings({
  store,
  broadcast,
  log
}: {
  store: SettingsStore
  broadcast: Broadcast
  log: Pick<Logger, 'error' | 'info'>
}) {
  const writes = settingsWrites(store, log)
  let current: SettingValues | undefined
  /** Schlüssel, deren gespeicherter Wert sich nicht lesen ließ; statt seiner gilt die Vorgabe. */
  let unread: 'all' | readonly SettingKey[] = []
  /** Dasselbe für Umgezogenes mit Rechten; statt seiner gilt der strengste Wert. */
  let unreadAtStart: ReadonlySet<SettingKey> = new Set()
  const listeners = new Set<(key: SettingKey) => void>()

  /** Liest den Stand einmal; ein Wert außerhalb des Schemas gilt als Vorgabe und steht im Protokoll. */
  function values(): SettingValues {
    if (current) return current
    const read = store.load()
    if ('reason' in read) {
      log.error('settings.read', read.reason)
      unread = 'all'
      current = { ...settingDefaults(), ...read.kept }
    } else {
      if (read.invalid.length > 0) log.info('settings.invalid', { keys: read.invalid })
      unread = read.invalid
      current = read.values
    }
    unreadAtStart = new Set(standing().unreadable.map(({ key }) => key))
    return current
  }

  /** Wie der Wert gilt, auch in Worktrees. Aus dem, was hier gerade gilt, auch wenn es sich nicht speichern ließ. */
  const applied = <K extends SettingKey>(key: K): SettingValue<K> => store.applied?.(key, get(key)) ?? get(key)

  /** Alle Einstellungen, für ein Fenster. */
  function all(): SettingValues {
    for (const key of SETTING_KEYS) get(key)
    return { ...values(), ...Object.fromEntries(APPLIED.map((key) => [key, applied(key)])) }
  }

  /** Trägt der Wert Rechte, zählt, was jetzt gespeichert ist: Ein anderer Prozess kann ihn enger gesetzt haben. */
  function get<K extends SettingKey>(key: K): SettingValue<K> {
    values()
    const fresh = writes.saved(key) ? store.fresh?.(key) : undefined
    if (fresh && !same(values()[key], fresh.value)) adopt({ key, value: fresh.value } as SettingChange)
    return values()[key]
  }

  /** Kam der Wert beim Start aus der Datei (oder gab es keinen), statt dass er unlesbar oder ungültig war? */
  function readAsStored(key: SettingKey): boolean {
    values()
    // Umgezogenes kennt die Schicht: Die alte Datei sagt darüber nichts mehr.
    if (hasRights(key)) return !unreadAtStart.has(key)
    return unread !== 'all' && !unread.includes(key)
  }

  let told = JSON.stringify(NOTHING_WRONG)
  const standing = (): SettingsStanding => store.standing?.() ?? NOTHING_WRONG
  const hasRights = (key: SettingKey): boolean => store.hasRights?.(key) ?? false
  /** Sagt den Fenstern, wenn etwas unlesbar wurde oder wieder lesbar ist. */
  function tellStanding(): void {
    const now = standing()
    if (JSON.stringify(now) === told) return
    told = JSON.stringify(now)
    broadcast(settingsContract.standingChanged, now)
  }

  const tell = (key: SettingKey): void => {
    const value: unknown = isApplied(key) ? applied(key) : values()[key]
    broadcast(settingsContract.changed, { key, value } as SettingChange)
    if (hasRights(key)) tellStanding()
  }

  /**
   * Merkt eine Änderung, schreibt sie und sagt es allen Fenstern. Die übrigen
   * Schlüssel der Datei bleiben. Wer sich mit `onSet` anmeldet, hört jedes Setzen,
   * auch ohne Änderung (das Häkchen im Menü hat Electron beim Klick schon umgelegt).
   */
  function change(next: SettingChange, caller: SettingCaller = CORE): void {
    if (store.refuses?.(next.key, caller)) {
      log.error('settings.write', 'not-allowed')
      return
    }
    const wasUnreadable = hasRights(next.key) && standing().unreadable.some(({ key }) => key === next.key)
    // War der alte Wert unlesbar, ist auch derselbe Wert eine Wahl: Er muss in die Datei.
    const changed = wasUnreadable || !same(get(next.key), next.value)
    current = { ...values(), [next.key]: next.value }
    if (changed) writes.write(next, caller)
    // Die Schicht kann den Wert anders halten, etwa mit leerem Eintrag statt keinem.
    const kept = writes.saved(next.key) ? store.fresh?.(next.key) : undefined
    if (kept) current = { ...values(), [next.key]: kept.value }
    for (const listener of [...listeners]) listener(next.key)
    if (changed) tell(next.key)
  }

  /**
   * Eine Änderung aus einem Fenster, also vom Besitzer. Von einem Wert je Ordner zählt nur der Ordner des Fensters
   * (`folder`): Für die übrigen kann es einen alten Stand halten. Was ein Worktree nur erbt, bleibt geerbt, solange das
   * Fenster nichts daran ändert; danach hat er einen eigenen Eintrag, auch einen leeren.
   */
  function fromWindow(next: SettingChange, window: WindowConnection, folder: AbsolutePath | undefined): void {
    if (!isApplied(next.key)) {
      change(next, window)
      return
    }
    if (folder === undefined) return
    const chosen = (next.value as Readonly<Record<string, unknown>>)[folder] ?? {}
    const now = (applied(next.key) as Readonly<Record<string, unknown>>)[folder] ?? {}
    const wasUnreadable = standing().unreadable.some((one) => one.key === next.key && (one.folder ?? folder) === folder)
    if (same(chosen, now) && !wasUnreadable) return
    change({ key: next.key, value: { ...(get(next.key) as object), [folder]: chosen } } as SettingChange, window)
  }

  /** Eine Änderung, die an dieser Tür vorbeikam: Fenster und Zuhörer erfahren sie, geschrieben ist sie schon. */
  function adopt(next: SettingChange): void {
    if (!same(values()[next.key], next.value)) {
      current = { ...values(), [next.key]: next.value }
      for (const listener of [...listeners]) listener(next.key)
      tell(next.key)
    } else tellStanding()
  }
  store.follow?.(adopt)

  function set<K extends SettingKey>(key: K, value: SettingValue<K>): void {
    change({ key, value } as SettingChange)
  }

  /** Speichert den Zugriff, den der Mensch am Tor erteilt oder genommen hat; nur für `app/access-parts.ts`. */
  function setAtGate(key: 'agentApiAccess', value: SettingValue<'agentApiAccess'>): void {
    change({ key, value }, GATE)
  }

  /** Hört jedes `set`, mit dem Schlüssel. Gibt das Abmelden zurück. */
  function onSet(listener: (key: SettingKey) => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  return {
    ...{ all, get, applied, set, setAtGate, change, fromWindow, onSet, readAsStored, standing },
    isSaved: writes.saved,
    shutdown: writes.shutdown
  }
}

/** Die Einstellungen, wie `createSettings` sie anlegt. */
export type Settings = Omit<ReturnType<typeof createSettings>, 'shutdown'>
