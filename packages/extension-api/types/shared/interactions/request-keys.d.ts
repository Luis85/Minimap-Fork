// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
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
import type { SessionId } from '../brands';
import type { InteractionId, RequestKey } from './ids';
import { type Refusal } from './reasons';
/** Die Werkzeuge, die schreiben und darum einen requestKey tragen. */
type WriteTool = 'create_interaction' | 'update_interaction' | 'close_interaction';
/** Der gebundene Kontext eines Aufrufs; ihn ermittelt der Host aus der Verbindung, nie der Agent. */
export interface RequestScope {
    environmentId: string;
    principal: string;
    sessionId: SessionId;
    tool: WriteTool;
}
interface Remembered {
    fingerprint: string;
    interactionId: InteractionId;
}
/** Gemerkte Schlüssel; ein unveränderlicher Wert, den jeder Schritt neu zurückgibt. */
export type RequestLedger = Readonly<Record<string, Remembered>>;
export declare const EMPTY_LEDGER: RequestLedger;
/** Ein gemerkter Schlüssel an seiner Interaktion: Platz im Verzeichnis und Fingerabdruck. */
export interface StoredRequestKey {
    slot: string;
    fingerprint: string;
}
/** Der Platz eines Schlüssels: Umgebung, Principal, Session, Werkzeug und Schlüssel. */
export declare const requestSlot: (scope: RequestScope, key: RequestKey) => string;
/** Die fachlichen Nutzdaten als Hash: Schlüsselreihenfolge, `waitMs` und `requestKey` zählen nicht. */
export declare function requestFingerprint(args: Readonly<Record<string, unknown>>): string;
type Lookup = {
    kind: 'new';
} | {
    kind: 'repeat';
    interactionId: InteractionId;
};
/** Schon gemerkt? Gleiche Nutzdaten: dieselbe Interaktion; andere: `conflict`. */
export declare function lookupRequest(ledger: RequestLedger, scope: RequestScope, key: RequestKey, fingerprint: string): Lookup | Refusal<'conflict'>;
/** Merkt einen Schlüssel nach einer gelungenen Änderung. */
export declare function rememberRequest(ledger: RequestLedger, scope: RequestScope, key: RequestKey, fingerprint: string, interactionId: InteractionId): RequestLedger;
/** Die Schlüssel einer gespeicherten Interaktion wieder im Verzeichnis, etwa nach einem Neustart. */
export declare function restoreRequests(ledger: RequestLedger, interactionId: InteractionId, keys: readonly StoredRequestKey[]): RequestLedger;
export {};
