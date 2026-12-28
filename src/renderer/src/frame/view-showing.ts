/**
 * Was zum Zeigen einer Ansicht gerechnet wird (oberflaechen-architektur/22): ihre geprüften Angaben, ihr Titel und der
 * Schritt, der ein Ziel zeigt. Rein und ohne Ausnahme: Wirft Code der Erweiterung (`params`, `takes`, `describe`), fällt
 * nur diese Ansicht aus, nicht die Region.
 */
import * as v from 'valibot'
import type { ViewRegion } from '../../../shared/extension-api/api'
import type { Messages } from '../../../shared/i18n'
import type { NavigationStep } from './main-view'
import { isSimplePage } from './pages'
import type { ViewTarget } from './view-contract'
import type { RegisteredView, ViewRegister } from './view-register'

/** Niemand kennt die Ansicht, oder sie nimmt die Angaben nicht; `error`, wenn dabei ihr Code warf. */
interface NotShown {
  readonly reason: 'unknown-type' | 'invalid-params'
  readonly error?: unknown
  /**
   * Ihr Schema nahm die Angaben, nur sind sie danach keine Daten. Zu sehen ist sie damit nicht, vor dem Verlassen
   * antwortet sie wie sonst (`leaving.ts`): Sonst ließe sich ihr Platz nie schließen.
   */
  readonly notData?: { readonly view: RegisteredView; readonly params: unknown }
}

/** Eine Ansicht mit dem, was ihr Schema aus den Angaben macht; `key` ist gleich, solange Typ und Angaben es sind. */
interface ReadView {
  readonly view: RegisteredView
  readonly params: unknown
  readonly key: string
}

/** Keine Funktion, kein Symbol und keine eigene Klasse: Davon schriebe JSON still nur einen Teil oder nichts. */
function isData(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return typeof value !== 'function' && typeof value !== 'symbol'
  if (Object.getOwnPropertySymbols(value).some((key) => Object.prototype.propertyIsEnumerable.call(value, key)))
    return false
  if (value instanceof Date || value instanceof URL || value instanceof Set || value instanceof Map) return true
  const proto: unknown = Object.getPrototypeOf(value)
  return Array.isArray(value) || !proto || Object.getPrototypeOf(proto) === null
}

/**
 * Auch eine Liste oder ein Datum kann eigene Datenfelder tragen. Listenplätze liest nur die Liste selbst,
 * damit ihr Getter genau einmal läuft. Eine eigene Methode `toJSON` bestimmt den Vergleich nicht.
 */
function withFields(value: object, data: unknown, visit: (item: unknown) => unknown): unknown {
  const fields: [string, unknown][] = []
  const keys = Object.keys(value)
  const names = Array.isArray(value)
    ? keys.filter((name) => !/^(?:0|[1-9]\d*)$/.test(name) || Number(name) >= value.length)
    : keys
  for (const name of names.sort()) {
    const item: unknown = Reflect.get(value, name)
    if (name === 'toJSON' && typeof item === 'function') continue
    fields.push([name, visit(item)])
  }
  return fields.length ? { data, fields } : data
}

/**
 * Stellt die Angaben als Daten dar, bevor JSON ein eigenes `toJSON` rufen kann. Ein Feld namens „set“
 * ist kein Set. Nur die Feldnamen ordnen, die Folge einer Liste bleibt maßgeblich.
 */
function writtenObject(value: object, visit: (item: unknown) => unknown): unknown {
  if (value instanceof Date) return withFields(value, { date: Date.prototype.getTime.call(value) }, visit)
  if (value instanceof URL) return withFields(value, { url: URL.prototype.toString.call(value) }, visit)
  if (value instanceof Set) return withFields(value, { set: Array.from(value, visit) }, visit)
  if (value instanceof Map) {
    const map = Array.from(value, ([key, item]) => [visit(key), visit(item)])
    return withFields(value, { map }, visit)
  }
  if (Array.isArray(value)) {
    const list = Array.from({ length: value.length }, (_, i) =>
      Object.hasOwn(value, i) ? visit(value[i]) : { hole: true }
    )
    return withFields(value, list, visit)
  }
  const entries = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return { record: entries.map(([name, item]) => [name, visit(item)]) }
}

/** Für einen Ausfall bekommen Funktionen und eigene Klassen einen Platzhalter. Kreise bleiben ungültig. */
function written(data: unknown, loosely = false): string {
  const path = new Set<object>()
  function visit(value: unknown): unknown {
    if (value === undefined) return { undefined: true }
    if (Object.is(value, -0)) return { number: '-0' }
    if (typeof value === 'number' && !Number.isFinite(value)) return { number: String(value) }
    if (!isData(value)) {
      if (loosely) return { noData: typeof value }
      throw new TypeError('view-params-not-data')
    }
    if (typeof value !== 'object' || value === null) return value
    if (path.has(value)) throw new TypeError('view-params-cycle')
    path.add(value)
    try {
      return writtenObject(value, visit)
    } finally {
      path.delete(value)
    }
  }
  return JSON.stringify(visit(data))
}

/**
 * Der Schlüssel, an dem Angaben überall verglichen werden: ob ein Platz etwas anderes zeigt, ob zwei Plätze denselben
 * Inhalt haben (`identityOf`) und ob ein Wechsel ihn verlässt (`sameHeld`). Wirft, wenn sie keine Daten sind.
 */
export const dataKey = (data: unknown): string => written(data)

/**
 * Die Ansicht zu Typ-ID und Angaben. Angaben sind Daten, auch als `Set` oder `Map`: Was sich nicht schreiben lässt
 * (`written`), gilt als ungültig, sonst erreichten neue Angaben die Ansicht nicht.
 */
export function readView(register: ViewRegister, type: string, params: unknown = {}): ReadView | NotShown {
  const view = register.get(type)
  if (!view) return { reason: 'unknown-type' }
  let read: { readonly view: RegisteredView; readonly params: unknown } | undefined
  try {
    const checked = v.safeParse(view.spec.params ?? v.object({}), params)
    if (!checked.success) return { reason: 'invalid-params' }
    read = { view, params: checked.output }
    return { ...read, key: dataKey([type, read.params]) }
  } catch (error) {
    return { reason: 'invalid-params', error, ...(read && { notData: read }) }
  }
}

/**
 * Der bisherige Stand, wenn der neue dieselbe Ansicht mit denselben Angaben ist: So bleibt auch das Objekt der Angaben
 * dasselbe, und die Ansicht zeichnet nicht neu, nur weil die Region es neu gebaut hat.
 */
export const sameRead = (before: ReadView | NotShown | undefined, now: ReadView | NotShown): ReadView | NotShown =>
  before && 'view' in before && 'view' in now && before.view === now.view && before.key === now.key ? before : now

/**
 * Wie `dataKey` für Angaben, die noch kein Schema geprüft hat; wirft nie. Daran erkennt ein Platz, dass ein anderer
 * Inhalt ausfällt, auch wenn darin eine Funktion oder Klasse steht. Nur
 * Angaben, die sich gar nicht schreiben lassen (`BigInt`, ein Kreis, eine werfende Angabe), unterscheidet er nicht.
 */
export function failureKey(type: string, params: unknown): string {
  try {
    return written([type, params], true)
  } catch {
    return type
  }
}

/**
 * Der Typ zu gemerktem Namen und Angaben, für die Regionen: wie `typeOf` des Registers, nur wird ein werfendes `takes`
 * zu `invalid-params` mit dem Fehler.
 */
export function typeOfNamed(
  register: ViewRegister,
  name: string,
  params: unknown,
  scope?: 'running'
): { readonly type: string } | NotShown {
  try {
    return register.typeOf(name, params, scope)
  } catch (error) {
    return { reason: 'invalid-params', error }
  }
}

/** Die Ansicht zu gemerktem Namen und Angaben, für einen Inhalt, den auch niemand zeichnet. */
export function readNamed(register: ViewRegister, name: string, params: unknown): ReadView | NotShown {
  const named = typeOfNamed(register, name, params)
  return 'type' in named ? readView(register, named.type, params) : named
}

/** Warum ein Inhalt dich in seiner Region braucht (`attention` aus `describe`); leer für nein oder bei einem Wurf. */
export function attentionOfNamed(register: ViewRegister, name: string, params: unknown, region?: ViewRegion): string {
  try {
    const named = typeOfNamed(register, name, params, 'running')
    if (!('type' in named)) return ''
    const read = readView(register, named.type, params)
    if (!('view' in read) || (region !== undefined && !read.view.spec.regions.includes(region))) return ''
    return read.view.describe?.(read.params).attention ?? ''
  } catch {
    return ''
  }
}

/** Der Titel eines Inhalts: was `describe` sagt, sonst der Name der Art. */
export function titleOfView(view: RegisteredView, params: unknown, m: Messages): string {
  try {
    const title = view.describe?.(params).title
    if (title) return title
  } catch {
    // Ein Titel ist kein Ausfall: Es bleibt beim Namen der Art.
  }
  return view.spec.title(m)
}

/** Nur bei einem unbekannten Namen kommt noch der Titel einer Seite außerhalb des Registers infrage. */
export function titleOfNamed(
  register: ViewRegister,
  name: string,
  m: Messages,
  unknownPage?: () => string | undefined
): string | undefined {
  const named = typeOfNamed(register, name, {}, 'running')
  if ('reason' in named) return named.reason === 'unknown-type' ? unknownPage?.() : undefined
  const view = register.get(named.type)
  if (!view) return undefined
  const read = readView(register, view.type)
  return 'view' in read ? titleOfView(view, read.params, m) : view.spec.title(m)
}

/**
 * Der Schritt, der das Ziel zeigt, unter dem gemerkten Namen der Ansicht (Entscheidung 51). `undefined`: Es gibt keinen
 * Weg dorthin. Bisher nur Seiten ohne Angaben; Angaben fielen sonst still weg. Zeigt der Name eine andere Ansicht, weil
 * zwei ihn sich teilen, gibt es auch keinen.
 */
export function stepOf(register: ViewRegister, target: ViewTarget): NavigationStep | undefined {
  const read = readView(register, target.view, target.params)
  if (!('view' in read) || !read.view.spec.regions.includes('main') || Object.keys(target.params ?? {}).length > 0)
    return undefined
  const kind = read.view.spec.name ?? read.view.type
  const named = typeOfNamed(register, kind, {})
  if (!('type' in named) || named.type !== read.view.type) return undefined
  return isSimplePage(kind) ? { type: 'page', kind } : undefined
}
