// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Wer eine Operation der Agenten-API ruft, so wie Minimap ihn erkennt (agenten-zugriff/07, ADR 0034,
 * `.scratch/agenten-zugriff/specs/agenten-api.md` „Aufrufer“). Erkannt wird er am Tor (Ticket 15); hier stehen
 * nur die Formen und die Kennung, an der ein Zugriff hängt.
 *
 * - `minimap-agent`: ein eigener Agent mit stabiler Kennung (`agentId`, das Agentenprofil der Inbox, M9), mit
 *   Session oder ohne (das Mini-Brain ruft das Tor direkt). Ein Zugriff hängt am Agenten und an der Umgebung,
 *   alle seine Sessions erben sie.
 * - `external`: ein fremder Client mit einem benannten Client-Token (Q3). `client` ist die Kennung dieses
 *   Tokens, die Minimap vergibt; den Namen, den der Nutzer ihm gibt, zeigt nur die Oberfläche. Zwei Clients
 *   gleichen Namens bleiben so getrennt, und kein Ereignis trägt den Namen.
 */
import * as v from 'valibot';
import type { AbsolutePath, SessionId } from '../brands';
/** Die Kennung eines Minimap-Agenten: die ID seines Agentenprofils (`.minimap/agents/<id>.md`). */
export declare const agentIdSchema: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MaxLengthAction<string, number, undefined>]>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "AgentId">]>;
export type AgentId = v.InferOutput<typeof agentIdSchema>;
/** Die Kennung eines Client-Tokens; Minimap vergibt sie beim Anlegen (Ticket 15), nie der Client. */
export declare const clientIdSchema: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 64, undefined>, v.RegexAction<string, undefined>, v.BrandAction<string, "ClientId">]>;
export type ClientId = v.InferOutput<typeof clientIdSchema>;
export type Caller = {
    kind: 'minimap-agent';
    agentId: AgentId;
    sessionId?: SessionId;
    environment: AbsolutePath;
} | {
    kind: 'external';
    client: ClientId;
    connection: string;
    environment: AbsolutePath;
};
/** Woran ein Zugriff hängt: der Agent oder das Client-Token, nie eine Session. */
export type AccessHolder = {
    kind: 'agent';
    agentId: AgentId;
} | {
    kind: 'client';
    clientId: ClientId;
};
export declare function holderOf(caller: Caller): AccessHolder;
/** Dieselbe Kennung als Text, `agent:<id>` oder `client:<id>`: Schlüssel im Register und in der Einstellung. */
export declare function holderKey(holder: AccessHolder): string;
/** Der Halter zu einem gespeicherten Schlüssel; `undefined`, wenn er keiner ist. */
export declare function holderFromKey(key: string): AccessHolder | undefined;
/** Ein Schlüssel `agent:<id>` oder `client:<id>`, wie er gespeichert steht. */
export declare const holderKeySchema: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MaxLengthAction<string, 120, undefined>, v.CheckAction<string, undefined>]>;
/** Derselbe Halter. */
export declare function sameHolder(a: AccessHolder, b: AccessHolder): boolean;
