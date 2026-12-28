/**
 * Die Einstellungen der App im Hauptprozess (app-rahmen/50): die Tür, durch die Fenster und
 * Fachmodule sie lesen und setzen; wo ein Schlüssel liegt, weiß sein Speicher (`./layered-store.ts`). Welche es gibt, mit Schema und Vorgabe, sagt die
 * Liste `SETTINGS` (`src/shared/settings.ts`). Gilt für alle Fenster und bleibt
 * über einen Neustart; jede Änderung geht als `settings.changed` an alle Fenster.
 *
 * Was Rechte trägt (app-rahmen/133), liest `get` jedes Mal frisch, und `set` nimmt es vom Kern nicht an: Setzen darf nur
 * der Besitzer, über `fromWindow` (der Kanal der Fenster) oder `setAtGate` (das Tor, nur für `agentApiAccess`). Von einem
 * Wert mit Namen darin zählt nur, was der Wählende gegenüber dem änderte, was er sah. Eine Wahl, die sich nicht speichern
 * ließ, gilt überall, bis sie gespeichert ist (`./choices.ts`).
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
import { asObject } from '../../shared/util/as-object'
import { createChoices } from './choices'
import { same } from './edits'
import type { WindowConnection } from '../ports/connection'
import type { SettingCaller, SettingsStanding, SettingsStore } from '../ports/settings-store'
import { settingsWrites } from './writes'
import type { Broadcast } from '../page/publish'
import type { Logger } from '../ports/logger'

const CORE = { kind: 'core' } as const
const GATE = { kind: 'gate' } as const
const NOTHING_WRONG: SettingsStanding = { unreadable: [], secrets: { moved: true } }

/** Werte je Ordner, die das Fenster mit dem bekommt, was Worktrees erben. */
const APPLIED = ['markdownImageAccess', 'ollamaFolderMcpServers'] as const
/** Werte, zu denen zählt, was die Fenster zu sehen bekamen (`shown`). */
const SHOWN = [...APPLIED, 'ollamaMcpServers', 'pluginSwitches', 'credentialFiles'] as const
type ShownKey = (typeof SHOWN)[number]
const isShown = (key: SettingKey): key is ShownKey => (SHOWN as readonly SettingKey[]).includes(key)

type Entries = Readonly<Record<string, unknown>>
const isApplied = (key: SettingKey): key is (typeof APPLIED)[number] => (APPLIED as readonly SettingKey[]).includes(key)

/** Die Einstellungen, einmal im Zusammenbau angelegt. Sie lesen den Stand erst, wenn jemand fragt. */
export function createSettings({
  store,
  broadcast,
  log,
  now = Date.now
}: {
  store: SettingsStore
  broadcast: Broadcast
  log: Pick<Logger, 'error' | 'info'>
  now?: () => number
}) {
  const writes = settingsWrites(store, log)
  const choices = createChoices(store, writes, (key) => (values(), loaded?.[key]), now)
  let current: SettingValues | undefined
  /** Der Stand vom Start, ohne was seither gewählt wurde. */
  let loaded: SettingValues | undefined
  /** Schlüssel, deren gespeicherter Wert sich nicht lesen ließ; statt seiner gilt die Vorgabe. */
  let unread: 'all' | readonly SettingKey[] = []
  /** Dasselbe für Umgezogenes mit Rechten; statt seiner gilt der strengste Wert. */
  let unreadAtStart: ReadonlySet<SettingKey> = new Set()
  const listeners = new Set<(key: SettingKey) => void>()
  /** Was die Fenster zuletzt bekamen. Es kann hinter dem Gespeicherten liegen, etwa wenn die Datei gesperrt war. */
  const shown = new Map<ShownKey, unknown>()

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
    loaded = current
    unreadAtStart = new Set(store.unread?.() ?? [])
    return current
  }

  /** Wie der Wert gilt, auch in Worktrees. Aus dem, was hier gerade gilt, auch wenn es sich nicht speichern ließ. */
  const applied = <K extends SettingKey>(key: K): SettingValue<K> => store.applied?.(key, get(key)) ?? get(key)

  /** Alle Einstellungen, für ein Fenster. Sieht es mehr oder weniger als die übrigen, erfahren sie es auch. */
  function all(): SettingValues {
    for (const key of SETTING_KEYS) get(key)
    const now = SHOWN.map((key) => [key, applied(key)] as const)
    for (const [key, value] of now) {
      const isNews = shown.has(key) && !same(shown.get(key), value)
      shown.set(key, value)
      if (isNews) broadcast(settingsContract.changed, { key, value } as SettingChange)
    }
    return { ...values(), ...Object.fromEntries(now) }
  }

  /**
   * Trägt der Wert Rechte, zählt, was jetzt gespeichert ist: Ein anderer Prozess kann ihn enger gesetzt haben. Darüber
   * liegt, was sich noch nicht speichern ließ.
   */
  function get<K extends SettingKey>(key: K): SettingValue<K> {
    values()
    const fresh = choices.read(key)
    if (fresh && !same(values()[key], fresh.value)) take({ key, value: fresh.value } as SettingChange)
    catchUpSoon(key)
    return values()[key]
  }

  /** Speichert nach, was noch aussteht, sobald es geht. */
  function catchUp(key: SettingKey, isLast = false): void {
    if (!choices.catchUp(key, isLast)) return
    for (const listener of [...listeners]) listener(key)
    tellStanding()
  }

  /** Nachholen, aber nicht mitten im Lesen: Vielleicht liest jemand gerade, um gleich eine neue Wahl zu treffen. */
  function catchUpSoon(key: SettingKey): void {
    if (choices.isOpen(key)) queueMicrotask(() => catchUp(key))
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
    if (isShown(key)) shown.set(key, value)
    broadcast(settingsContract.changed, { key, value } as SettingChange)
    if (hasRights(key)) tellStanding()
  }

  /**
   * Merkt eine Änderung, schreibt sie und sagt es allen Fenstern. Die übrigen
   * Schlüssel der Datei bleiben. Wer sich mit `onSet` anmeldet, hört jedes Setzen,
   * auch ohne Änderung (das Häkchen im Menü hat Electron beim Klick schon umgelegt).
   * `seen` ist, was der Wählende sah; ohne Angabe, was hier zuletzt galt.
   */
  function change(
    next: SettingChange,
    caller: SettingCaller = CORE,
    seen: unknown = values()[next.key],
    onSwitches?: (kept: SettingValue<'pluginSwitches'>) => void
  ): void {
    const { key } = next
    if (store.refuses?.(key, caller)) {
      log.error('settings.write', 'not-allowed')
      return
    }
    const wasUnreadable = hasRights(key) && standing().unreadable.some((one) => one.key === key)
    const before = get(key)
    // War der alte Wert unlesbar oder kam er nie in die Datei, ist auch derselbe Wert eine Wahl: Er muss hinein.
    const isUnsaved = hasRights(key) && !writes.saved(key)
    const value = choices.choose(key, seen, next.value, caller)
    const changed = wasUnreadable || isUnsaved || !same(before, value)
    current = { ...values(), [key]: value }
    if (changed) choices.save(key)
    else choices.forget(key)
    // Die Schicht kann den Wert anders halten, etwa mit leerem Eintrag statt keinem.
    const kept = choices.read(key)
    if (kept) current = { ...values(), [key]: kept.value }
    if (changed && key === 'pluginSwitches') onSwitches?.(values().pluginSwitches)
    for (const listener of [...listeners]) listener(key)
    if (changed) tell(key)
  }

  /**
   * Eine Änderung aus einem Fenster, also vom Besitzer. Von einem Wert mit Namen darin zählt nur der Unterschied zu dem,
   * was die Fenster sahen: Es kann nicht entfernt haben, was es nicht zeigte. Von einem Wert je Ordner zählt außerdem nur
   * der Ordner des Fensters (`folder`). Was ein Worktree nur erbt, bleibt geerbt, solange das Fenster nichts daran ändert;
   * danach hat er einen eigenen Eintrag mit allem, was dort galt, auch einen leeren.
   * Beim Abschalten einer Erweiterung meldet `onSwitches` die wirksame Wahl noch vor den Hörern (Rahmen 23).
   */
  function fromWindow(
    next: SettingChange,
    window: WindowConnection,
    folder: AbsolutePath | undefined,
    onSwitches?: (kept: SettingValue<'pluginSwitches'>) => void
  ): void {
    const { key } = next
    if (!isShown(key)) {
      change(next, window)
      return
    }
    const seen = shown.has(key) ? shown.get(key) : applied(key)
    if (!isApplied(key)) {
      change(next, window, seen, onSwitches)
      return
    }
    if (folder === undefined) return
    const before = asObject(asObject(seen)[folder])
    const chosen = asObject((next.value as Entries)[folder])
    const wasUnreadable = standing().unreadable.some((one) => one.key === key && (one.folder ?? folder) === folder)
    if (same(chosen, before) && !wasUnreadable && writes.saved(key)) return
    const hasOwn = Object.hasOwn(get(key), folder)
    change({ key, value: { [folder]: chosen } } as SettingChange, window, hasOwn ? { [folder]: before } : {})
  }

  /** Übernimmt, was an dieser Tür vorbeikam: Fenster und Zuhörer erfahren es, geschrieben ist es schon. */
  function take(next: SettingChange): void {
    current = { ...values(), [next.key]: next.value }
    for (const listener of [...listeners]) listener(next.key)
    tell(next.key)
  }

  /** Der Speicher meldet eine Änderung. Steht hier noch eine Wahl aus, geht sie vor. */
  function adopt({ key, value }: SettingChange): void {
    values()
    if (writes.saved(key)) choices.told(key, value)
    const next = writes.saved(key) ? { value } : choices.read(key)
    if (next && !same(values()[key], next.value)) take({ key, value: next.value } as SettingChange)
    else tellStanding()
    catchUpSoon(key)
  }
  store.follow?.(adopt)

  function set<K extends SettingKey>(key: K, value: SettingValue<K>): void {
    change({ key, value } as SettingChange)
  }

  /**
   * Speichert den Zugriff, den der Mensch am Tor erteilt oder genommen hat; nur für `app/access-parts.ts`. `seen` ist der
   * Stand, aus dem `value` entstand: Was die Datei darüber hinaus nennt, etwa ein „Aus“, bleibt.
   */
  function setAtGate(
    key: 'agentApiAccess',
    value: SettingValue<'agentApiAccess'>,
    seen?: SettingValue<'agentApiAccess'>
  ): void {
    change({ key, value }, GATE, seen)
  }

  /** Beim Beenden der letzte Versuch für alles, was noch aussteht. */
  function shutdown(): Promise<void> | undefined {
    for (const key of choices.waiting()) catchUp(key, true)
    return writes.shutdown()
  }

  /** Hört jedes `set`, mit dem Schlüssel. Gibt das Abmelden zurück. */
  function onSet(listener: (key: SettingKey) => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  return {
    ...{ all, get, applied, set, setAtGate, change, fromWindow, onSet, readAsStored, standing },
    isSaved: writes.saved,
    shutdown
  }
}

/** Die Einstellungen, wie `createSettings` sie anlegt. */
export type Settings = Omit<ReturnType<typeof createSettings>, 'shutdown'>
