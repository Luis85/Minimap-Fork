/**
 * Idempotenz der Schreibaufrufe (vertrag.md, Einleitung). Ein requestKey
 * bezeichnet eine fachliche Absicht und gilt je Umgebung, authentisiertem
 * Principal, Session und Werkzeug. Derselbe Schlüssel mit denselben Nutzdaten
 * ergibt dieselbe Interaktion; andere Nutzdaten sind `conflict`. `waitMs` und
 * die Transport-ID gehören nicht zur Identität. Ein Schlüssel wird erst nach
 * einer gelungenen Anlage gemerkt: Eine abgewiesene Eingabe reserviert nichts.
 */
import type { SessionId } from '../brands'
import { canonicalJson } from './canonical-json'
import type { InteractionId, RequestKey } from './ids'
import { refuse, type Refusal } from './reasons'

/** Die Werkzeuge, die schreiben und darum einen requestKey tragen. */
export type WriteTool = 'create_interaction' | 'update_interaction' | 'close_interaction'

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

const slot = (scope: RequestScope, key: RequestKey): string =>
  canonicalJson([scope.environmentId, scope.principal, scope.sessionId, scope.tool, key])

/** Die fachlichen Nutzdaten als Vergleichstext: Schlüsselreihenfolge, `waitMs` und `requestKey` zählen nicht. */
export function requestFingerprint(args: Readonly<Record<string, unknown>>): string {
  const { waitMs: _wait, requestKey: _key, ...facts } = args
  return canonicalJson(facts)
}

export type Lookup = { kind: 'new' } | { kind: 'repeat'; interactionId: InteractionId }

/** Schon gemerkt? Gleiche Nutzdaten: dieselbe Interaktion; andere: `conflict`. */
export function lookupRequest(
  ledger: RequestLedger,
  scope: RequestScope,
  key: RequestKey,
  fingerprint: string
): Lookup | Refusal<'conflict'> {
  const known = ledger[slot(scope, key)]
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
  return { ...ledger, [slot(scope, key)]: { fingerprint, interactionId } }
}
