/**
 * Was zum Zeigen einer Ansicht gerechnet wird (oberflaechen-architektur/22): ihre geprüften Angaben, ihr Titel und der
 * Schritt, der ein Ziel zeigt. Rein und ohne Ausnahme: Wirft Code der Erweiterung (`params`, `takes`, `describe`), fällt
 * nur diese Ansicht aus, nicht die Region.
 */
import * as v from 'valibot'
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
  const proto: unknown = Object.getPrototypeOf(value)
  return Array.isArray(value) || !proto || Object.getPrototypeOf(proto) === null
}

/**
 * Schreibt für den Schlüssel auch, was JSON still wegließe oder gleich schriebe: `Set` und `Map` mit ihrem Inhalt und
 * Zahlen wie `Infinity`. Wirft bei allem, was keine Daten sind (Funktionen, Klassen ohne `toJSON`).
 */
function written(this: object, key: string, value: unknown): unknown {
  // JSON ruft toJSON vor diesem Ersetzer auf. Das Datenfeld liefert den ursprünglichen Typ, ohne einen
  // Getter ein zweites Mal auszuführen. Ein fehlender Arrayeintrag ist keine Angabe mit Wert undefined.
  const field = Object.getOwnPropertyDescriptor(this, key)
  if (Array.isArray(this) && !field) return { hole: true }
  if (field?.value instanceof Date) return { date: value }
  if (field?.value instanceof URL) return { url: value }
  return writtenValue(value)
}

function writtenValue(value: unknown): unknown {
  if (value instanceof Set) return { set: [...value] }
  if (value instanceof Map) return { map: [...value] }
  if (Object.is(value, -0)) return { number: '-0' }
  if (typeof value === 'number' && !Number.isFinite(value)) return { number: String(value) }
  if (!isData(value)) throw new TypeError('view-params-not-data')
  if (value === undefined) return { undefined: true }
  // Ein Feld namens „set“ ist kein Set. Nur die Feldnamen ordnen, die Folge einer Liste bleibt maßgeblich.
  if (typeof value === 'object' && value !== null && !Array.isArray(value))
    return { record: Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)) }
  return value
}

/**
 * Der Schlüssel, an dem Angaben überall verglichen werden: ob ein Platz etwas anderes zeigt, ob zwei Plätze denselben
 * Inhalt haben (`identityOf`) und ob ein Wechsel ihn verlässt (`sameHeld`). Wirft, wenn sie keine Daten sind.
 */
export const dataKey = (data: unknown): string => JSON.stringify(data, written)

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

/** Wie `written`, nur mit einem Platzhalter für alles, was keine Daten sind. */
function writtenLoosely(this: object, key: string, value: unknown): unknown {
  try {
    return written.call(this, key, value)
  } catch {
    return { noData: typeof value }
  }
}

/**
 * Wie `dataKey` für Angaben, die noch kein Schema geprüft hat; wirft nie. Daran erkennt ein Platz, dass ein anderer
 * Inhalt ausfällt, auch wenn darin eine Funktion oder Klasse steht. Nur
 * Angaben, die sich gar nicht schreiben lassen (`BigInt`, ein Kreis, eine werfende Angabe), unterscheidet er nicht.
 */
export function failureKey(type: string, params: unknown): string {
  try {
    return JSON.stringify([type, params], writtenLoosely)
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
  params: unknown
): { readonly type: string } | NotShown {
  try {
    return register.typeOf(name, params)
  } catch (error) {
    return { reason: 'invalid-params', error }
  }
}

/** Die Ansicht zu gemerktem Namen und Angaben, für einen Inhalt, den auch niemand zeichnet. */
export function readNamed(register: ViewRegister, name: string, params: unknown): ReadView | NotShown {
  const named = typeOfNamed(register, name, params)
  return 'type' in named ? readView(register, named.type, params) : named
}

/** Warum ein Inhalt dich braucht (`attention` aus `describe`), leer für nein; ein Wurf ist kein Grund. */
export function attentionOfNamed(register: ViewRegister, name: string, params: unknown): string {
  try {
    const named = register.typeOf(name, params, 'running')
    if (!('type' in named)) return ''
    const read = readView(register, named.type, params)
    return 'view' in read ? (read.view.describe?.(read.params).attention ?? '') : ''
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

/** Der Titel einer Seite, die das Register unter diesem gemerkten Namen kennt; sonst `undefined`. */
export function titleOfNamed(register: ViewRegister, name: string, m: Messages): string | undefined {
  const named = typeOfNamed(register, name, {})
  const view = 'type' in named ? register.get(named.type) : undefined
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
