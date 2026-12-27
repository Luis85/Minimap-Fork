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
import type { SecretStore } from '../ports/secret-store'

/** `undefined` heißt geschrieben. */
type Written = { readonly reason: string } | undefined
type Refs = Readonly<Record<string, SecretRef>>

/** Eine Stelle mit Klartext; die Namen der Werte wählt der Umzug, etwa Server und Variable. */
export interface PlaintextSecrets {
  /** Die Werte, wie sie am alten Ort stehen. */
  readonly values: Readonly<Record<string, string>>
  /** Die Verweise am neuen Ort, falls ein früherer Lauf sie schon schrieb; sonst `undefined`. */
  adopted(): Refs | undefined
  /** Schreibt alle Verweise in einem Zug an den neuen Ort. Scheitert es, darf dort keiner stehen. */
  adopt(refs: Refs): Promise<Written> | Written
  /** Entfernt den Klartext am alten Ort. */
  clear(): Promise<Written> | Written
}

const discard = (store: SecretStore, refs: readonly SecretRef[]): void => refs.forEach((ref) => store.remove(ref))

/** Legt einen Wert ab und liest ihn zurück: Erst dann ist sicher, dass der Klartext entbehrlich ist. */
async function putProven(store: SecretStore, value: string): Promise<{ ref: SecretRef } | { reason: SecretFailure }> {
  const put = await store.put(value)
  if ('reason' in put) return put
  const back = await store.read(put.ref)
  if ('value' in back && back.value === value) return put
  store.remove(put.ref)
  return { reason: 'reason' in back && back.reason === 'unavailable' ? 'unavailable' : 'failed' }
}

/** Alle Werte oder keiner. */
async function putAll(
  store: SecretStore,
  values: PlaintextSecrets['values']
): Promise<{ refs: Refs } | { reason: SecretFailure }> {
  const refs: [string, SecretRef][] = []
  for (const [name, value] of Object.entries(values)) {
    // Nacheinander: Fragt das System nach dem Zugriff, fragt es nur einmal.
    const put = await putProven(store, value)
    if ('reason' in put) {
      discard(
        store,
        refs.map(([, ref]) => ref)
      )
      return put
    }
    refs.push([name, put.ref])
  }
  return { refs: Object.fromEntries(refs) }
}

/** Ein früherer Lauf brach nach `adopt` ab: Der Klartext darf nur weg, wenn sich jeder Verweis öffnen lässt. */
async function firstFailure(store: SecretStore, refs: Refs): Promise<SecretFailure | undefined> {
  const read = await Promise.all(Object.values(refs).map((ref) => store.read(ref)))
  const failed = read.find((one) => 'reason' in one)
  if (!failed || !('reason' in failed)) return undefined
  return failed.reason === 'unavailable' ? 'unavailable' : 'failed'
}

async function bring(store: SecretStore, plain: PlaintextSecrets): Promise<SecretFailure | undefined> {
  const adopted = plain.adopted()
  if (adopted) return firstFailure(store, adopted)
  const put = await putAll(store, plain.values)
  if ('reason' in put) return put.reason
  if (!(await plain.adopt(put.refs))) return undefined
  discard(store, Object.values(put.refs))
  return 'failed'
}

/** Ein zweiter Lauf ist erlaubt: Er holt nach, was fehlt, und ändert sonst nichts. */
export async function moveToSecretStore(store: SecretStore, plain: PlaintextSecrets): Promise<SecretMoveResult> {
  if (Object.keys(plain.values).length === 0) return { moved: true }
  const reason = await bring(store, plain)
  if (reason) return { reason }
  return (await plain.clear()) ? { reason: 'plaintext-left' } : { moved: true }
}
