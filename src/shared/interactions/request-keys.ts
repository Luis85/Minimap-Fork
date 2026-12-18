/**
 * Idempotenz der Schreibaufrufe (vertrag.md, Einleitung). Ein requestKey
 * bezeichnet eine fachliche Absicht und gilt je Umgebung, authentisiertem
 * Principal, Session und Werkzeug. Derselbe Schlüssel mit denselben Nutzdaten
 * ergibt dieselbe Interaktion; andere Nutzdaten sind `conflict`. `waitMs` und
 * die Transport-ID gehören nicht zur Identität. Ein Schlüssel wird erst nach
 * einer gelungenen Anlage gemerkt: Eine abgewiesene Eingabe reserviert nichts.
 *
 * Die gemerkten Schlüssel stehen an ihrer Interaktion (`requestKeys`) und
 * damit im Speicher: Nach einem Neustart ergibt derselbe Schlüssel dieselbe
 * Interaktion. Der Fingerabdruck ist ein Hash der Nutzdaten, nicht ihr Text.
 */
import type { SessionId } from '../brands'
import { canonicalJson } from './canonical-json'
import type { InteractionId, RequestKey } from './ids'
import { refuse, type Refusal } from './reasons'

/** Die Werkzeuge, die schreiben und darum einen requestKey tragen. */
type WriteTool = 'create_interaction' | 'update_interaction' | 'close_interaction'

/** Der gebundene Kontext eines Aufrufs; ihn ermittelt der Host aus der Verbindung, nie der Agent. */
export interface RequestScope {
  environmentId: string
  principal: string
  sessionId: SessionId
  tool: WriteTool
}

interface Remembered {
  fingerprint: string
  interactionId: InteractionId
}

/** Gemerkte Schlüssel; ein unveränderlicher Wert, den jeder Schritt neu zurückgibt. */
export type RequestLedger = Readonly<Record<string, Remembered>>

export const EMPTY_LEDGER: RequestLedger = {}

/** Ein gemerkter Schlüssel an seiner Interaktion: Platz im Verzeichnis und Fingerabdruck. */
export interface StoredRequestKey {
  slot: string
  fingerprint: string
}

/** Der Platz eines Schlüssels: Umgebung, Principal, Session, Werkzeug und Schlüssel. */
export const requestSlot = (scope: RequestScope, key: RequestKey): string =>
  canonicalJson([scope.environmentId, scope.principal, scope.sessionId, scope.tool, key])

/** Ein 53-Bit-Hash eines Texts (cyrb53) mit Startwert. */
function hash53(text: string, seed: number): string {
  let h1 = 0xdeadbeef ^ seed
  let h2 = 0x41c6ce57 ^ seed
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index)
    h1 = Math.imul(h1 ^ code, 2654435761)
    h2 = Math.imul(h2 ^ code, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

/** Die fachlichen Nutzdaten als Hash: Schlüsselreihenfolge, `waitMs` und `requestKey` zählen nicht. */
export function requestFingerprint(args: Readonly<Record<string, unknown>>): string {
  const { waitMs: _wait, requestKey: _key, ...facts } = args
  const text = canonicalJson(facts)
  return `${text.length.toString(36)}.${hash53(text, 1)}.${hash53(text, 2)}`
}

type Lookup = { kind: 'new' } | { kind: 'repeat'; interactionId: InteractionId }

/** Schon gemerkt? Gleiche Nutzdaten: dieselbe Interaktion; andere: `conflict`. */
export function lookupRequest(
  ledger: RequestLedger,
  scope: RequestScope,
  key: RequestKey,
  fingerprint: string
): Lookup | Refusal<'conflict'> {
  const known = ledger[requestSlot(scope, key)]
  if (!known) return { kind: 'new' }
  return known.fingerprint === fingerprint
    ? { kind: 'repeat', interactionId: known.interactionId }
    : refuse('conflict', '/requestKey')
}

/** Merkt einen Schlüssel nach einer gelungenen Änderung. */
export function rememberRequest(
  ledger: RequestLedger,
  scope: RequestScope,
  key: RequestKey,
  fingerprint: string,
  interactionId: InteractionId
): RequestLedger {
  return { ...ledger, [requestSlot(scope, key)]: { fingerprint, interactionId } }
}

/** Die Schlüssel einer gespeicherten Interaktion wieder im Verzeichnis, etwa nach einem Neustart. */
export function restoreRequests(
  ledger: RequestLedger,
  interactionId: InteractionId,
  keys: readonly StoredRequestKey[]
): RequestLedger {
  if (keys.length === 0) return ledger
  const restored = Object.fromEntries(keys.map(({ slot, fingerprint }) => [slot, { fingerprint, interactionId }]))
  return { ...ledger, ...restored }
}
