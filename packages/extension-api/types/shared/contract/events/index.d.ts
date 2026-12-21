// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Der Ereigniskatalog des Kerns (erweiterungen/14, ADR 0027): eine geschlossene
 * Liste, je Bereich eine Datei. Ein neues Ereignis: [Rezept](../../../../docs/howto/anfrage-oder-ereignis.md),
 * Abschnitt „Ereignis des Katalogs“. Jede Änderung an Name oder Nutzlast steht in
 * `docs/breaking-changes.md`.
 */
import * as v from 'valibot';
import type { CoreEvent, CoreEventEntry } from './define';
export declare const coreEvents: readonly [CoreEventEntry<"session.status-changed", {
    status: "running" | "needs-you" | "free";
    environment?: (string & v.Brand<"AbsolutePath">) | undefined;
    parent?: (string & v.Brand<"SessionId">) | undefined;
    sessionId: string & v.Brand<"SessionId">;
    kind: "cli" | "native";
    provider?: (string & v.Brand<"NativeProviderId">) | undefined;
}>, CoreEventEntry<"session.run-finished", {
    environment?: (string & v.Brand<"AbsolutePath">) | undefined;
    result: "failed" | "unknown" | "completed" | "interrupted";
    sessionId: string & v.Brand<"SessionId">;
    kind: "cli" | "native";
    provider?: (string & v.Brand<"NativeProviderId">) | undefined;
}>, CoreEventEntry<"session.ended", {
    sessionId: string & v.Brand<"SessionId">;
    kind: "cli" | "native";
    provider?: (string & v.Brand<"NativeProviderId">) | undefined;
}>, CoreEventEntry<"ticket.created", {
    environment: string & v.Brand<"AbsolutePath">;
    ticket: string & v.Brand<"EntryPath">;
}>, CoreEventEntry<"ticket.moved", {
    environment: string & v.Brand<"AbsolutePath">;
    ticket: string & v.Brand<"EntryPath">;
    from: string & v.Brand<"ColumnId">;
    to: string & v.Brand<"ColumnId">;
}>, CoreEventEntry<"ticket.changed", {
    environment: string & v.Brand<"AbsolutePath">;
    ticket: string & v.Brand<"EntryPath">;
}>, CoreEventEntry<"environment.opened", {
    environment: string & v.Brand<"AbsolutePath">;
}>, CoreEventEntry<"environment.closed", {
    environment: string & v.Brand<"AbsolutePath">;
}>, CoreEventEntry<"terminal.ended", {
    terminalId: string & v.Brand<"TerminalId">;
    kind: "shell" | "start" | "attach" | "direct";
    end: "exited" | "open-failed" | "start-timeout" | "host-lost" | "killed";
}>, CoreEventEntry<"files.changed", {
    environment: string & v.Brand<"AbsolutePath">;
    folder: string & v.Brand<"EntryPath">;
}>, CoreEventEntry<"extension.enabled", {
    extension: string & v.Brand<"ExtensionId">;
    kind: "core" | "user";
}>, CoreEventEntry<"extension.disabled", {
    extension: string & v.Brand<"ExtensionId">;
    kind: "core" | "user";
    reason: "crashed" | "load-failed" | "incompatible-version" | "invalid-manifest" | "reserved-id" | "too-slow" | "switched-off";
    environment?: (string & v.Brand<"AbsolutePath">) | undefined;
}>, CoreEventEntry<"access.requested", {
    level: "view" | "see" | "control";
    holder: {
        kind: "agent";
        agentId: string & v.Brand<"AgentId">;
    } | {
        kind: "client";
        clientId: string & v.Brand<"ClientId">;
    };
    environment: string & v.Brand<"AbsolutePath">;
}>, CoreEventEntry<"access.granted", {
    level: "view" | "see" | "control";
    duration: "app" | "15m" | "1h";
    holder: {
        kind: "agent";
        agentId: string & v.Brand<"AgentId">;
    } | {
        kind: "client";
        clientId: string & v.Brand<"ClientId">;
    };
    environment: string & v.Brand<"AbsolutePath">;
}>, CoreEventEntry<"access.ended", {
    level: "view" | "see" | "control";
    ending: "expired" | "revoked" | "declined";
    holder: {
        kind: "agent";
        agentId: string & v.Brand<"AgentId">;
    } | {
        kind: "client";
        clientId: string & v.Brand<"ClientId">;
    };
    environment: string & v.Brand<"AbsolutePath">;
}>];
type Catalog = (typeof coreEvents)[number];
/** Der Name eines Ereignisses des Katalogs. */
export type CoreEventName = Catalog['name'];
/** Die Nutzlast des Ereignisses `N`. */
export type PayloadOf<N extends CoreEventName> = Extract<Catalog, {
    name: N;
}> extends CoreEventEntry<N, infer P> ? P : never;
/** Das Ereignis `N` mit Hülle, wie eine Verbindung es bekommt. */
export type CoreEventOf<N extends CoreEventName> = CoreEvent<N, PayloadOf<N>>;
export declare const coreEventNames: [CoreEventName, ...CoreEventName[]];
/** Irgendein Ereignis des Katalogs mit Hülle: so steht es auch im Journal (eine Zeile je Ereignis). */
export declare const coreEventSchema: v.GenericSchema<unknown, CoreEvent>;
/** Der Eintrag zu einem Namen des Katalogs. */
export declare function coreEventEntry<N extends CoreEventName>(name: N): CoreEventEntry<N, PayloadOf<N>>;
export type { CoreEvent } from './define';
