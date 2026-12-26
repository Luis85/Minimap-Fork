/**
 * Die Einstellungsschicht des Kerns (app-rahmen/118, E10, E82): `get`, `set` und `watch` über den Definitionen aus
 * `src/shared/setting-definitions/`. Sie prüft jeden Wert gegen seine Definition, beim Schreiben und beim Lesen, schreibt
 * als Einzige und meldet jede Änderung einmal, gleich aus welcher Tür sie kam. Einen Schlüssel ohne Definition kennt sie
 * nicht: Zustand der Oberfläche, Bestände und Register von Erteilungen bleiben draußen (E131, E136).
 *
 * Eine Einstellung, die Rechte trägt (app-rahmen/119, E88, E133), schreibt nur der Besitzer; auch der Kern selbst nicht.
 * Sie liegt immer im Profil, ein gleichnamiger Wert im Projektordner wird nie gelesen (`storageOf`), und ist der
 * gespeicherte unlesbar oder ungültig, gilt ihr strengster.
 *
 * Die Schlüssel aus `src/shared/settings.ts` führt weiter `./settings.ts`; sie ziehen ab app-rahmen/120 um.
 */
import * as v from 'valibot'
import { isOwner, type Caller } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import {
  storageOf,
  type SettingDefinition,
  type SettingDefinitions,
  type SettingValue
} from '../../shared/setting-definitions/definition'
import { settingKeyParts, settingKeySchema } from '../../shared/setting-definitions/key'
import {
  acceptedValue,
  readSetting,
  type SettingReading,
  type StoredSetting
} from '../../shared/setting-definitions/read'
import { createSerially } from '../../shared/util/serially'
import type { LocalEvents } from '../page/local-events'
import type { EventSink } from '../ports/event-sink'
import type { Logger } from '../ports/logger'
import type { ProfilePlace, ProjectPlace, SettingValues, StoredSettings } from '../ports/setting-values'

/** Warum ein Wert nicht gesetzt ist; geändert ist dann nichts. */
type SettingRefusal = 'unknown-key' | 'invalid' | 'not-allowed' | 'failed'

/** `set` mit Ordner für eine Einstellung mit Geltung `folder`; ohne ihn ist sie `invalid`. */
interface SettingWriter {
  /** Wer schreibt: der Aufrufer am Tor, oder der Kern für sich selbst. */
  readonly caller: Pick<Caller, 'kind'> | { readonly kind: 'core' }
  readonly folder?: AbsolutePath | undefined
}

/** Eine Änderung, ohne den Wert: Wer ihn braucht, liest ihn und bekommt ihn geprüft. */
interface SettingChanged {
  readonly key: string
  /** Nur bei Geltung `folder`. */
  readonly folder?: AbsolutePath
}

type Plain = Exclude<SettingDefinition, { kind: 'secret' }>

/** Die Schlüssel, deren Werte im Profil liegen und die sich darum ohne Warten lesen lassen. */
type AppKey<D> = {
  [K in keyof D]: D[K] extends { kind: 'secret' } ? never : D[K] extends { scope: 'app' } ? K : never
}[keyof D]
type LocalKey<D> = { [K in keyof D]: D[K] extends { scope: 'folder'; local: true } ? K : never }[keyof D]

type Place = { readonly profile: ProfilePlace } | { readonly project: ProjectPlace }

/** Wo der Wert liegt; `undefined`, wenn die Einstellung je Ordner gilt und keiner genannt ist. */
function placeOf(key: string, definition: SettingDefinition, folder: AbsolutePath | undefined): Place | undefined {
  const storage = storageOf(definition)
  if (storage === 'app') return { profile: { storage } }
  if (folder === undefined) return undefined
  if (storage === 'local') return { profile: { storage, folder } }
  return { project: { folder, owner: settingKeyParts(key)?.owner ?? '' } }
}

function folderOf(place: Place): AbsolutePath | undefined {
  if ('project' in place) return place.project.folder
  return place.profile.storage === 'local' ? place.profile.folder : undefined
}

/** Das Gespeicherte zu `key`. In einer Datei, die eine kaputte ersetzt, zählt ein fehlender Eintrag als unlesbar. */
function storedIn(stored: StoredSettings, key: string): StoredSetting {
  if ('reason' in stored) return 'unreadable'
  if (Object.hasOwn(stored.values, key)) return { value: stored.values[key] }
  return stored.replaced ? 'unreadable' : 'missing'
}

/** Zwei Werte sind gleich, wenn sie als JSON gleich sind. */
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

export function createSettingsLayer<const D extends SettingDefinitions>({
  definitions,
  store,
  events,
  log
}: {
  definitions: D
  store: SettingValues
  /** Der Sink zum Melden, die Abonnenten im Hauptprozess zum Hören. */
  events: Pick<EventSink, 'publish'> & Pick<LocalEvents, 'on'>
  log: Pick<Logger, 'error' | 'info'>
}) {
  const serially = createSerially()
  /**
   * Die Werte für alle Ordner, bis zum nächsten `set`; je Ordner liest jeder Aufruf neu. `set` liest immer neu, denn ein
   * zweiter Prozess oder der Nutzer selbst kann die Datei geändert haben.
   */
  let app: StoredSettings | undefined

  const definitionOf = (key: string): SettingDefinition | undefined =>
    Object.hasOwn(definitions, key) ? (definitions as SettingDefinitions)[key as keyof SettingDefinitions] : undefined

  function storedAt(place: ProfilePlace): StoredSettings {
    if (place.storage === 'app' && app) return app
    const stored = store.read(place)
    if ('reason' in stored) log.error('setting-values.read', stored.reason)
    // Nicht lesbar kann gleich vorbei sein (ein anderes Programm hält die Datei); das merkt sich niemand.
    if (place.storage === 'app' && !('reason' in stored && stored.reason === 'io')) app = stored
    return stored
  }

  function readAt(place: ProfilePlace, key: string, definition: Plain): SettingReading {
    return checked(key, definition, storedIn(storedAt(place), key))
  }

  /** Der geltende Wert; ein ungültiger steht nur mit seinem Schlüssel im Protokoll. */
  function checked(key: string, definition: Plain, stored: StoredSetting): SettingReading {
    const reading = readSetting(definition, stored)
    if (reading.invalid && stored !== 'unreadable') log.info('setting-values.invalid', { keys: [key] })
    return reading
  }

  function changed(key: string, place: Place): void {
    const folder = folderOf(place)
    events.publish('setting.changed', {
      key: v.parse(settingKeySchema, key),
      ...(folder !== undefined && { environment: folder })
    })
  }

  /** Was nach dem Schreiben gilt. War der alte Wert unlesbar, ist auch derselbe Wert eine Änderung: Das Fenster zeigte es. */
  function settle(key: string, place: Place, before: SettingReading, value: unknown, reason: string | undefined) {
    if (reason !== undefined) {
      log.error('setting-values.write', reason)
      return { reason: 'failed' } as const
    }
    if (before.invalid || !same(before.value, value)) changed(key, place)
    return { value }
  }

  /** Ein Wert, der so schon in der Datei steht, wird nicht geschrieben. */
  const isSettled = (before: SettingReading, value: unknown) => before.source === 'stored' && same(before.value, value)

  function setInProfile(place: ProfilePlace, key: string, definition: Plain, value: unknown) {
    const known = place.storage === 'app' && app ? readSetting(definition, storedIn(app, key)) : undefined
    app = undefined
    const before = readAt(place, key, definition)
    // Die Datei sagt etwas anderes als bisher gemerkt: Für alle, die hier lasen, ist das schon eine Änderung.
    if (known && !same(known.value, before.value)) changed(key, { profile: place })
    if (isSettled(before, value)) return { value }
    const saved = store.write(place, key, value)
    app = undefined
    return settle(key, { profile: place }, before, value, saved?.reason)
  }

  async function setInProject(place: ProjectPlace, key: string, definition: Plain, value: unknown) {
    const before = checked(key, definition, storedIn(await store.readProject(place), key))
    if (isSettled(before, value)) return { value }
    const saved = await store.writeProject(place, key, value)
    return settle(key, { project: place }, before, value, saved?.reason)
  }

  return {
    /**
     * Der geltende Wert mit seiner Herkunft, für jede Tür. Ein Geheimnis gibt nie seinen Wert (`secret`); ob es gesetzt
     * ist, sagt der Schlüsselbund (app-rahmen/123).
     */
    async get(
      key: string,
      folder?: AbsolutePath
    ): Promise<SettingReading | { readonly reason: 'unknown-key' | 'folder-required' | 'secret' }> {
      const definition = definitionOf(key)
      if (!definition) return { reason: 'unknown-key' }
      if (definition.kind === 'secret') return { reason: 'secret' }
      const place = placeOf(key, definition, folder)
      if (!place) return { reason: 'folder-required' }
      if ('profile' in place) return readAt(place.profile, key, definition)
      return checked(key, definition, storedIn(await store.readProject(place.project), key))
    },

    /** Der geltende Wert ohne Warten, für den Kern selbst: jede Einstellung, deren Wert im Profil liegt. */
    current<K extends (AppKey<D> | LocalKey<D>) & string>(
      key: K,
      ...[folder]: K extends LocalKey<D> ? [folder: AbsolutePath] : []
    ): SettingValue<D[K]> {
      const definition = definitions[key as keyof D] as unknown as Plain
      const place: ProfilePlace = folder === undefined ? { storage: 'app' } : { storage: 'local', folder }
      return readAt(place, key, definition).value as SettingValue<D[K]>
    },

    /**
     * Setzt einen Wert und antwortet mit ihm, wie ihn die Definition annahm, oder mit einem Grund. Liegt er im Profil,
     * gilt er schon, wenn der Aufruf zurückkehrt. Ein Geheimnis ist `failed`, solange es keinen Schlüsselbund gibt.
     */
    async set(
      key: string,
      value: unknown,
      { caller, folder }: SettingWriter
    ): Promise<{ readonly value: unknown } | { readonly reason: SettingRefusal }> {
      const definition = definitionOf(key)
      if (!definition) return { reason: 'unknown-key' }
      if (definition.rights && !isOwner(caller)) return { reason: 'not-allowed' }
      const accepted = acceptedValue(definition, value)
      const place = placeOf(key, definition, folder)
      if (!accepted || !place) return { reason: 'invalid' }
      if (definition.kind === 'secret') return { reason: 'failed' }
      if ('profile' in place) return setInProfile(place.profile, key, definition, accepted.value)
      const { project } = place
      return serially(project.folder, () => setInProject(project, key, definition, accepted.value))
    },

    /** Hört jede Änderung im Hauptprozess, über das Ereignis des Katalogs. Gibt das Abmelden zurück. */
    watch(listener: (change: SettingChanged) => void): () => void {
      return events.on('setting.changed', ({ payload: { key, environment } }) =>
        listener({ key, ...(environment !== undefined && { folder: environment }) })
      )
    }
  }
}
