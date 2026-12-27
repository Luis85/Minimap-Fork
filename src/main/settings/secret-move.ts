/**
 * Bringt Geheimnisse, die im Klartext in einer Datei stehen, in den Schlüsselbund (app-rahmen/123, A28, E134). Der
 * Baustein kennt weder Datei noch Schlüssel; der Umzug einer Stelle (app-rahmen/133, 138) übergibt sie als
 * `PlaintextSecrets`.
 *
 * Der alte Wert ist selbst die Sicherung: Er bleibt unverändert, bis jeder Wert im Schlüsselbund liegt, von dort gleich
 * zurückkommt und der neue Ort die Verweise hat. Erst dann nimmt `clear` den Klartext weg. Eine Kopie der alten Datei
 * legt der Baustein nicht an, denn auch sie enthielte den Klartext.
 */
import type { SecretFailure, SecretMoveResult, SecretRef } from '../../shared/setting-definitions/secret'
import type { Logger } from '../ports/logger'
import type { SecretStore } from '../ports/secret-store'
import { createSecretRemover } from './secrets'

/** `undefined` heißt geschrieben. */
type Written = { readonly reason: string } | undefined
/** `left`: Der Rest steht am neuen Ort, die Verweise unter diesen Namen nicht, etwa weil dort schon etwas anderes stand. */
type Adopted = Written | { readonly left: readonly string[] }
type Refs = Readonly<Record<string, SecretRef>>
type Unmoved = Exclude<SecretMoveResult, { moved: true }>['reason']

/** Der Schlüsselbund und wie Abgelegtes wieder verschwindet, das niemand mehr braucht. */
interface Bond {
  readonly store: SecretStore
  readonly drop: ReturnType<typeof createSecretRemover>
}

/** Eine Stelle mit Klartext; die Namen der Werte wählt der Umzug, etwa Server und Variable. */
export interface PlaintextSecrets {
  /** Die Werte, wie sie am alten Ort stehen. */
  readonly values: Readonly<Record<string, string>>
  /** Die Verweise am neuen Ort, falls ein früherer Lauf sie schon schrieb; sonst `undefined`. */
  adopted(): Refs | undefined
  /**
   * Schreibt alle Verweise in einem Zug an den neuen Ort. Scheitert es (`reason`), steht dort, was vorher stand. Bei `left`
   * verschwinden nur diese Werte wieder; `clear` läuft dann nicht, und den Klartext der übrigen räumt der Aufrufer weg.
   */
  adopt(refs: Refs): Promise<Adopted> | Adopted
  /** Entfernt am alten Ort genau `values`. Was inzwischen dazukam oder anders dort steht, bleibt für den nächsten Lauf. */
  clear(): Promise<Written> | Written
}

/** Legt einen Wert ab und liest ihn zurück: Erst dann ist sicher, dass der Klartext entbehrlich ist. */
async function putProven(
  { store, drop }: Bond,
  value: string
): Promise<{ ref: SecretRef } | { reason: SecretFailure }> {
  const put = await store.put(value)
  if ('reason' in put) return put
  const back = await store.read(put.ref)
  if ('value' in back && back.value === value) return put
  drop(put.ref)
  return { reason: 'reason' in back && back.reason === 'unavailable' ? 'unavailable' : 'failed' }
}

/** Alle Werte oder keiner. */
async function putAll(
  bond: Bond,
  values: PlaintextSecrets['values']
): Promise<{ refs: Refs } | { reason: SecretFailure }> {
  const refs: [string, SecretRef][] = []
  for (const [name, value] of Object.entries(values)) {
    // Nacheinander: Fragt das System nach dem Zugriff, fragt es nur einmal.
    const put = await putProven(bond, value)
    if ('reason' in put) {
      bond.drop(...refs.map(([, ref]) => ref))
      return put
    }
    refs.push([name, put.ref])
  }
  return { refs: Object.fromEntries(refs) }
}

/** Was unter den Verweisen eines früheren Laufs liegt. Der Klartext darf nur weg, wenn sich jeder öffnen lässt. */
async function openAll(
  store: SecretStore,
  refs: Refs
): Promise<{ values: PlaintextSecrets['values'] } | { reason: SecretFailure }> {
  const values: [string, string][] = []
  for (const [name, ref] of Object.entries(refs)) {
    const read = await store.read(ref)
    if ('reason' in read) return { reason: read.reason === 'unavailable' ? 'unavailable' : 'failed' }
    values.push([name, read.value])
  }
  return { values: Object.fromEntries(values) }
}

/** Legt `values` ab und schreibt ihre Verweise zu denen, die am neuen Ort schon stehen. Was dort steht, bleibt abgelegt. */
async function addAll(bond: Bond, plain: PlaintextSecrets, values: PlaintextSecrets['values']) {
  const put = await putAll(bond, values)
  if ('reason' in put) return put.reason
  const adopted = await plain.adopt({ ...plain.adopted(), ...put.refs })
  if (!adopted) return undefined
  const isPartial = 'left' in adopted
  const unused = isPartial ? adopted.left.flatMap((name) => put.refs[name] ?? []) : Object.values(put.refs)
  bond.drop(...unused)
  return isPartial ? 'plaintext-left' : 'failed'
}

async function bring(bond: Bond, plain: PlaintextSecrets): Promise<Unmoved | undefined> {
  const opened = await openAll(bond.store, plain.adopted() ?? {})
  if ('reason' in opened) return opened.reason
  const isHeld = (name: string) => Object.hasOwn(opened.values, name)
  const added = Object.entries(plain.values).filter(([name]) => !isHeld(name))
  const reason = added.length > 0 ? await addAll(bond, plain, Object.fromEntries(added)) : undefined
  if (reason) return reason
  // Welcher der beiden Werte der neuere ist, weiß hier niemand: Der abgelegte gilt, der Klartext bleibt liegen.
  const isDeviating = Object.entries(plain.values).some(
    ([name, value]) => isHeld(name) && opened.values[name] !== value
  )
  return isDeviating ? 'plaintext-left' : undefined
}

/**
 * Ein zweiter Lauf ist erlaubt: Er holt nach, was fehlt, auch Werte, die erst danach an den alten Ort kamen. Steht dort
 * ein anderer Wert als unter dem Verweis, entfernt er nichts und antwortet `plaintext-left`.
 */
export async function moveToSecretStore(
  store: SecretStore,
  plain: PlaintextSecrets,
  log: Pick<Logger, 'error'>
): Promise<SecretMoveResult> {
  if (Object.keys(plain.values).length === 0) return { moved: true }
  const reason = await bring({ store, drop: createSecretRemover(store, log) }, plain)
  if (reason) return { reason }
  return (await plain.clear()) ? { reason: 'plaintext-left' } : { moved: true }
}

/**
 * Der Schlüsselbund für eine Stelle, deren Geheimnisse in einer Liste stecken (app-rahmen/133): Dort steht je Wert der
 * Verweis, und die Schicht kennt die Werte darin nicht einzeln. Nur für den Kern; durch keine Tür geht, was `open` gibt.
 */
export function createSecretBox(store: SecretStore, log: Pick<Logger, 'error'>) {
  const drop = createSecretRemover(store, log)
  return {
    /** Legt Werte ab, alle oder keinen. */
    put: (values: PlaintextSecrets['values']) => putAll({ store, drop }, values),
    open: (ref: SecretRef) => store.read(ref),
    /** Entfernt Werte, auf die keine Liste mehr verweist. */
    drop,
    move: (plain: PlaintextSecrets) => moveToSecretStore(store, plain, log)
  }
}
export type SecretBox = ReturnType<typeof createSecretBox>
