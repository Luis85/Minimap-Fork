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
 * Liest die Schicht eine Ablage neu, meldet sie jeden Wert darin, den sie zuletzt anders herausgab: Ein zweiter Prozess
 * oder der Nutzer selbst kann die Datei geändert haben. Was Rechte trägt, liest sie immer neu, damit eine strengere Wahl
 * sofort gilt; die übrigen Werte für alle Ordner bleiben gemerkt, bis hier etwas neu liest. Ist die Datei dann gerade
 * nicht lesbar, gelten sie weiter, auch nach einem `set`. Ein Geheimnis kommt wie die Rechte immer frisch.
 *
 * Von einem Geheimnis (app-rahmen/123, E134) hält die Datei nur den Verweis, der Wert liegt im Schlüsselbund. Jede Tür
 * erfährt „gesetzt“ oder „nicht gesetzt“; den Wert öffnet nur der Kern selbst (`openSecret`).
 *
 * Die Schlüssel aus `src/shared/settings.ts` ziehen seit app-rahmen/120 Schritt für Schritt um (`./moves.ts`). Alte
 * Werte bringt nur `move` herein, nie `set` (E325). Steht ein Schritt noch nicht in der Datei, gelten die alten Werte
 * trotzdem, solange dort nichts anderes steht.
 */
import * as v from 'valibot'
import { isOwner, type Caller } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import {
  storageOf,
  type SettingDefinition,
  type SettingDefinitions,
  type DefinedValue
} from '../../shared/setting-definitions/definition'
import { settingKeyParts, settingKeySchema } from '../../shared/setting-definitions/key'
import {
  acceptedValue,
  readSetting,
  type SettingReading,
  type StoredSetting
} from '../../shared/setting-definitions/read'
import type { SecretFailure, SecretReading } from '../../shared/setting-definitions/secret'
import { createSerially } from '../../shared/util/serially'
import type { LocalEvents } from '../page/local-events'
import type { EventSink } from '../ports/event-sink'
import type { Logger } from '../ports/logger'
import type { SecretStore } from '../ports/secret-store'
import type { StoredFailure } from '../ports/stored-content'
import type { MovedValues, ProfilePlace, ProjectPlace, SettingValues, StoredSettings } from '../ports/setting-values'
import { createSecretRemover, noSecretStore, secretReading, storedSecret } from './secrets'

/** Warum ein Wert nicht gesetzt ist; geändert ist dann nichts. `unavailable` nur bei einem Geheimnis: kein Schlüsselbund. */
type SettingRefusal = 'unknown-key' | 'invalid' | 'not-allowed' | 'failed' | 'unavailable'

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

/** Der Sink zum Melden, die Abonnenten im Hauptprozess zum Hören. */
export type SettingsEvents = Pick<EventSink, 'publish'> & Pick<LocalEvents, 'on'>

type Plain = Exclude<SettingDefinition, { kind: 'secret' }>
type Secret = Extract<SettingDefinition, { kind: 'secret' }>

/** Die Schlüssel, deren Werte im Profil liegen und die sich darum ohne Warten lesen lassen. */
type AppKey<D> = {
  [K in keyof D]: D[K] extends { kind: 'secret' } ? never : D[K] extends { scope: 'app' } ? K : never
}[keyof D]
type LocalKey<D> = {
  [K in keyof D]: D[K] extends { kind: 'secret' } ? never : D[K] extends { scope: 'folder'; local: true } ? K : never
}[keyof D]
type SecretKey<D> = { [K in keyof D]: D[K] extends { kind: 'secret' } ? K : never }[keyof D]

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

/** Gerade nicht lesbar: Das kann gleich vorbei sein, etwa wenn ein anderes Programm die Datei hält. */
const isBusy = (stored: StoredSettings): boolean => 'reason' in stored && stored.reason === 'io'

/** `stored` nach dem Schreiben von `key`. War es kaputt, trat eine neue Datei an seine Stelle. */
function withValue(stored: StoredSettings, key: string, value: unknown): StoredSettings {
  if ('reason' in stored) return { values: { [key]: value }, replaced: true }
  return { ...stored, values: { ...stored.values, [key]: value } }
}

/** Was gilt; bei einem Geheimnis der Verweis, der hier nie herausgeht. */
const readingIn = (definition: SettingDefinition, stored: StoredSetting): SettingReading =>
  definition.kind === 'secret' ? storedSecret(stored) : readSetting(definition, stored)

/**
 * Rechte und Geheimnisse setzt nur der Besitzer. Beides kommt auch immer frisch aus der Datei: Eine strengere Wahl gilt
 * sofort, und ein alter Verweis führte ins Leere.
 */
const isOwned = ({ rights, kind }: SettingDefinition): boolean => rights === true || kind === 'secret'

/** Zwei Werte sind gleich, wenn sie als JSON gleich sind. */
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

type Shown = Pick<SettingReading, 'value' | 'invalid'>

const placeId = (place: Place): string =>
  JSON.stringify('project' in place ? ['project', place.project.folder, place.project.owner] : place.profile)

/** Merkt je Ablage und Einstellung, was die Schicht seit der letzten Meldung herausgab, gleich welcher Tür. */
function createDelivered() {
  const places = new Map<string, Map<string, string>>()
  const at = (place: Place) => places.get(placeId(place))
  const stateOf = ({ value, invalid }: Shown) => JSON.stringify([value, invalid === true])
  return {
    note(key: string, place: Place, reading: Shown): void {
      const states = at(place) ?? new Map<string, string>()
      places.set(placeId(place), states.set(key, stateOf(reading)))
    },
    /** Was hier zuletzt herausging, ist `now`. */
    holds: (key: string, place: Place, now: Shown): boolean => at(place)?.get(key) === stateOf(now),
    /** Hier ging zuletzt etwas anderes heraus als `now`. */
    differs: (key: string, place: Place, now: Shown): boolean =>
      at(place)?.has(key) === true && at(place)?.get(key) !== stateOf(now),
    keys: (place: Place): string[] => [...(at(place)?.keys() ?? [])],
    forget: (key: string, place: Place): void => void at(place)?.delete(key)
  }
}

export function createSettingsLayer<const D extends SettingDefinitions>({
  definitions,
  store,
  events,
  log,
  secrets = noSecretStore
}: {
  definitions: D
  store: SettingValues
  events: SettingsEvents
  log: Pick<Logger, 'error' | 'info'>
  /** Der Schlüsselbund. Ohne ihn lässt sich kein Geheimnis setzen (`unavailable`). */
  secrets?: SecretStore
}) {
  const serially = createSerially()
  const delivered = createDelivered()
  const dropSecrets = createSecretRemover(secrets, log)
  /** Die Werte für alle Ordner, wie zuletzt gelesen; gilt nur, wo `isOwned` nicht gilt. */
  let app: StoredSettings | undefined
  /** Alte Werte eines Schritts des Umzugs, der sich nicht schreiben ließ. */
  let carried: Readonly<Record<string, unknown>> = {}
  /** Seit `app` wurde hier geschrieben: Das nächste Lesen holt die Datei neu. */
  let isStale = false

  const definitionOf = (key: string): SettingDefinition | undefined =>
    Object.hasOwn(definitions, key) ? (definitions as SettingDefinitions)[key as keyof SettingDefinitions] : undefined

  /** Die Ablage im Profil, wo ein Wert fehlt, mit dem alten: Ersetzt sie eine kaputte, ist sein Fehlen kein Fehlen. */
  function readProfile(profile: ProfilePlace): StoredSettings {
    const stored = store.read(profile)
    if (profile.storage !== 'app' || 'reason' in stored || stored.replaced) return stored
    return { ...stored, values: { ...carried, ...stored.values } }
  }

  /** Der geltende Wert. Ein unlesbarer oder ungültiger kommt ins Protokoll, bis er herausging; ein ungültiger nur mit seinem Schlüssel. */
  function readingOf(key: string, place: Place, definition: SettingDefinition, stored: StoredSettings): SettingReading {
    const reading = readingIn(definition, storedIn(stored, key))
    if (!reading.invalid || delivered.holds(key, place, reading)) return reading
    if ('reason' in stored) log.error('setting-values.read', stored.reason)
    else if (Object.hasOwn(stored.values, key)) log.info('setting-values.invalid', { keys: [key] })
    return reading
  }

  function handOut(key: string, place: Place, definition: SettingDefinition, stored: StoredSettings): SettingReading {
    const reading = readingOf(key, place, definition, stored)
    delivered.note(key, place, reading)
    return reading
  }

  function publish(key: string, place: Place): void {
    const folder = folderOf(place)
    events.publish('setting.changed', {
      key: v.parse(settingKeySchema, key),
      ...(folder !== undefined && { environment: folder })
    })
  }

  function changed(key: string, place: Place): void {
    // Vor dem Melden: Wer das Ereignis hört, liest neu.
    delivered.forget(key, place)
    publish(key, place)
  }

  /** Meldet einmal jede Einstellung aus `place`, die hier anders herausging, als `stored` sagt. */
  function reportDeviations(place: Place, stored: StoredSettings, isOwnedOnly = false): void {
    const deviating = delivered.keys(place).filter((key) => {
      const definition = definitionOf(key) as SettingDefinition
      if (isOwnedOnly && !isOwned(definition)) return false
      return delivered.differs(key, place, readingIn(definition, storedIn(stored, key)))
    })
    // Erst alle vergessen: Wer das erste Ereignis hört und dabei liest, meldete die übrigen sonst ein zweites Mal.
    for (const key of deviating) delivered.forget(key, place)
    for (const key of deviating) publish(key, place)
  }

  /** Liest die Ablage im Profil neu und meldet, was abweicht. */
  function reload(profile: ProfilePlace): StoredSettings {
    const stored = readProfile(profile)
    // Gerade nicht lesbar merkt sich niemand, und was schon gemerkt ist, gilt so lange weiter, außer bei `isOwned`.
    const isKept = profile.storage === 'app' && isBusy(stored) && app !== undefined
    if (profile.storage === 'app' && !isBusy(stored)) {
      app = stored
      isStale = false
    }
    reportDeviations({ profile }, stored, isKept)
    return stored
  }

  /** Was statt `stored` gilt: der gemerkte Stand, solange die Datei gerade nicht lesbar ist, nie bei `isOwned`. */
  const heldOver = (profile: ProfilePlace, definition: SettingDefinition, stored: StoredSettings): StoredSettings =>
    profile.storage === 'app' && !isOwned(definition) && isBusy(stored) ? (app ?? stored) : stored

  function storedAt(profile: ProfilePlace, definition: SettingDefinition): StoredSettings {
    if (profile.storage === 'app' && app && !isStale && !isOwned(definition)) return app
    return heldOver(profile, definition, reload(profile))
  }

  /** Nach einem `set`: Was geschrieben ist, gilt sofort, auch wenn das nächste Lesen scheitert. */
  function outdate(key: string, value: unknown, isWritten: boolean): void {
    if (app && isWritten) app = withValue(app, key, value)
    isStale = true
  }

  async function reloadProject(project: ProjectPlace): Promise<StoredSettings> {
    const stored = await store.readProject(project)
    reportDeviations({ project }, stored)
    return stored
  }

  /**
   * Was nach `set` gilt, höchstens einmal gemeldet. War der alte Wert unlesbar, ist auch derselbe Wert eine Änderung:
   * Das Fenster zeigte es. Ebenso, wenn hier zuletzt anderes herausging, als die Datei beim Setzen sagte.
   */
  function settle(key: string, place: Place, before: SettingReading, value: unknown, reason: string | undefined) {
    if (reason !== undefined) {
      log.error('setting-values.write', reason)
      if (delivered.differs(key, place, before)) changed(key, place)
      return { reason: 'failed' } as const
    }
    if (before.invalid || !same(before.value, value) || delivered.differs(key, place, { value })) changed(key, place)
    return { value }
  }

  /** Ein Wert, der so schon in der Datei steht, wird nicht geschrieben. */
  const isSettled = (before: SettingReading, value: unknown) => before.source === 'stored' && same(before.value, value)

  /** Vergleicht immer mit der Datei, nie mit dem gemerkten Stand, und liest danach für die übrigen Werte neu. */
  function setInProfile(profile: ProfilePlace, key: string, definition: SettingDefinition, value: unknown) {
    const place = { profile }
    const stored = readProfile(profile)
    const inFile = readingOf(key, place, definition, stored)
    // Was bisher galt, ist nicht immer, was in der Datei steht: Nur daran misst sich, ob sich etwas ändert.
    const before = readingIn(definition, storedIn(heldOver(profile, definition, stored), key))
    const saved = isSettled(inFile, value) ? undefined : store.write(profile, key, value)
    if (profile.storage === 'app') outdate(key, value, saved === undefined)
    const answer = settle(key, place, before, value, saved?.reason)
    reload(profile)
    return answer
  }

  async function setInProject(project: ProjectPlace, key: string, definition: SettingDefinition, value: unknown) {
    const place = { project }
    const before = readingOf(key, place, definition, await store.readProject(project))
    const saved = isSettled(before, value) ? undefined : await store.writeProject(project, key, value)
    const answer = settle(key, place, before, value, saved?.reason)
    await reloadProject(project)
    return answer
  }

  /** Der Verweis auf ein Geheimnis, wie er jetzt in der Datei steht; `unreadable`, wenn sie sich nicht lesen lässt. */
  function refAt(profile: ProfilePlace, key: string, definition: Secret) {
    const stored = storedAt(profile, definition)
    if ('reason' in stored) return { unreadable: stored.reason }
    return { ref: storedSecret(storedIn(stored, key)).value }
  }

  /**
   * Legt den neuen Wert neben den alten und tauscht dann den Verweis: Scheitert etwas, gilt der alte weiter. `null`
   * entfernt das Geheimnis, auch ohne Schlüsselbund. Ist die Datei gerade nicht lesbar, schreibt es nicht: Der alte
   * Verweis ginge verloren, und sein Wert bliebe für immer im Schlüsselbund.
   */
  async function setSecret(profile: ProfilePlace, key: string, definition: Secret, value: string | null) {
    const put = value === null ? { ref: null } : await secrets.put(value)
    if ('reason' in put) return put
    // Ab hier ohne Warten: Zwei `set` zugleich sehen je den Verweis des anderen.
    const old = refAt(profile, key, definition)
    if (old.unreadable === 'io') {
      log.error('setting-values.read', old.unreadable)
      if (put.ref) dropSecrets(put.ref)
      return { reason: 'failed' } as const
    }
    const answer = setInProfile(profile, key, definition, put.ref)
    const unused = 'reason' in answer ? put.ref : old.ref
    // Auch ohne eigenen Verweis: Was beim letzten Mal liegen blieb, geht jetzt vielleicht.
    dropSecrets(...(unused ? [unused] : []))
    return 'reason' in answer ? answer : ({ secret: put.ref ? 'set' : 'unset' } as const)
  }

  /** Was `set` annimmt: der geprüfte Wert, bei einem Geheimnis auch `null`. */
  const acceptedBy = (definition: SettingDefinition, value: unknown) =>
    definition.kind === 'secret' && value === null ? { value } : acceptedValue(definition, value)

  /** Was `definition` von `value` annimmt, oder warum `caller` ihn nicht setzen darf. */
  function admitted(definition: SettingDefinition | undefined, value: unknown, caller: SettingWriter['caller']) {
    if (!definition) return { reason: 'unknown-key' } as const
    if (isOwned(definition) && !isOwner(caller)) return { reason: 'not-allowed' } as const
    const accepted = acceptedBy(definition, value)
    return accepted ? { ...accepted, definition } : ({ reason: 'invalid' } as const)
  }

  return {
    /**
     * Der geltende Wert mit seiner Herkunft, für jede Tür. Von einem Geheimnis sagt er nur, ob es gesetzt ist.
     */
    async get(
      key: string,
      folder?: AbsolutePath
    ): Promise<SettingReading | SecretReading | { readonly reason: 'unknown-key' | 'folder-required' }> {
      const definition = definitionOf(key)
      if (!definition) return { reason: 'unknown-key' }
      const place = placeOf(key, definition, folder)
      if (!place) return { reason: 'folder-required' }
      const stored = 'profile' in place ? storedAt(place.profile, definition) : await reloadProject(place.project)
      const reading = handOut(key, place, definition, stored)
      return definition.kind === 'secret' ? secretReading(storedSecret(storedIn(stored, key)), secrets) : reading
    },

    /**
     * Öffnet ein Geheimnis für den Kern selbst, der es gleich verwendet. Der Wert geht durch keine Tür und steht in keinem
     * Protokoll, Journal oder Ereignis. `unset` heißt nicht eingerichtet; lässt sich die Datei nicht lesen, ist es
     * `failed`.
     */
    async openSecret(
      key: SecretKey<D> & string,
      folder?: AbsolutePath
    ): Promise<{ readonly value: string } | { readonly reason: 'unset' | 'folder-required' | SecretFailure }> {
      const definition = definitions[key as keyof D] as unknown as Secret
      const place = placeOf(key, definition, folder)
      if (!place || !('profile' in place)) return { reason: 'folder-required' }
      const { ref, unreadable } = refAt(place.profile, key, definition)
      if (unreadable) return { reason: 'failed' }
      if (!ref) return { reason: 'unset' }
      const read = await secrets.read(ref)
      if ('value' in read) return read
      return { reason: read.reason === 'missing' ? 'unset' : read.reason }
    },

    /** Der geltende Wert ohne Warten, für den Kern selbst: jede Einstellung, deren Wert im Profil liegt. */
    current<K extends (AppKey<D> | LocalKey<D>) & string>(
      key: K,
      ...[folder]: K extends LocalKey<D> ? [folder: AbsolutePath] : []
    ): DefinedValue<D[K]> {
      const definition = definitions[key as keyof D] as unknown as Plain
      const profile: ProfilePlace = folder === undefined ? { storage: 'app' } : { storage: 'local', folder }
      return handOut(key, { profile }, definition, storedAt(profile, definition)).value as DefinedValue<D[K]>
    },

    /**
     * Setzt einen Wert und antwortet mit ihm, wie ihn die Definition annahm, oder mit einem Grund. Liegt er im Profil,
     * gilt er schon, wenn der Aufruf zurückkehrt. Ein Geheimnis setzt nur der Besitzer, `null` entfernt es; die Antwort
     * nennt nie den Wert, und ohne Schlüsselbund ist sie `unavailable`.
     */
    async set(
      key: string,
      value: unknown,
      { caller, folder }: SettingWriter
    ): Promise<{ readonly value: unknown } | SecretReading | { readonly reason: SettingRefusal }> {
      const accepted = admitted(definitionOf(key), value, caller)
      if ('reason' in accepted) return accepted
      const { definition } = accepted
      const place = placeOf(key, definition, folder)
      if (!place) return { reason: 'invalid' }
      if ('profile' in place) {
        if (definition.kind === 'secret')
          return setSecret(place.profile, key, definition, accepted.value as string | null)
        return setInProfile(place.profile, key, definition, accepted.value)
      }
      const { project } = place
      return serially(project.folder, () => setInProject(project, key, definition, accepted.value))
    },

    /** Wie `set` ohne Warten, für den Kern selbst: eine Einstellung für alle Ordner; ohne Rechte, denn die setzt er nie. */
    assign<K extends AppKey<D> & string>(
      key: K,
      value: unknown
    ): { readonly value: unknown } | { readonly reason: SettingRefusal } {
      const accepted = admitted(definitionOf(key), value, { kind: 'core' })
      if ('reason' in accepted) return accepted
      return setInProfile({ storage: 'app' }, key, accepted.definition as Plain, accepted.value)
    },

    /** Steht der Schritt `version` des Umzugs schon in der Datei? */
    hasMoved(version: number): boolean {
      const stored = store.read({ storage: 'app' })
      return 'values' in stored && stored.moved?.includes(version) === true
    },

    /**
     * Der eine Weg, auf dem alte Werte hereinkommen (app-rahmen/120, E325), auch solche mit Rechten: Er schreibt je
     * Schlüssel nur, wenn der neue Wert fehlt, und nichts in eine unlesbare Datei oder eine, die eine kaputte ersetzt. Die
     * Werte kommen, wie sie waren, auch ungültige; geprüft werden sie beim Lesen wie jeder gespeicherte. `backUp` sichert
     * vorher die alte Datei; scheitert es, schreibt `move` nichts. Bis ein Schritt steht, gelten seine Werte trotzdem. Ersetzt die Datei eine kaputte,
     * bleibt das so bei jedem Start und ist darum kein Fehler im Protokoll.
     */
    move(step: MovedValues, backUp: () => { readonly reason: StoredFailure } | undefined): void {
      const refused = backUp() ?? store.move(step)
      if (refused && refused.reason !== 'moved') {
        if (refused.reason === 'replaced') log.info('setting-values.move', { reason: refused.reason })
        else log.error('setting-values.move', refused.reason)
        carried = { ...carried, ...step.values }
      }
      reload({ storage: 'app' })
    },

    /** Hört jede Änderung im Hauptprozess, über das Ereignis des Katalogs. Gibt das Abmelden zurück. */
    watch(listener: (change: SettingChanged) => void): () => void {
      return events.on('setting.changed', ({ payload: { key, environment } }) =>
        listener({ key, ...(environment !== undefined && { folder: environment }) })
      )
    }
  }
}
