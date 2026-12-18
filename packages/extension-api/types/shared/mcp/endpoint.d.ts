// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Der MCP-Endpunkt (mcp-server/03, Spec Q1, Q3, Q10, Q16): ein lokaler HTTP-Zugang auf `127.0.0.1` mit festem Port,
 * ein Pfad je Server. Hier stehen Zustände, Gründe, Grenzen und die reinen Prüfungen von `Host` und Pfad, die
 * Hauptprozess und Oberfläche teilen; der Vergleich des Tokens braucht Node und steht in `src/main/mcp-endpoint/`.
 */
/** Die einzige Adresse, an die der Endpunkt bindet: nie `0.0.0.0` oder `::` (Q16). */
export declare const MCP_ENDPOINT_HOST = "127.0.0.1";
/** Vorgabe des Ports (Q10); in den Einstellungen änderbar zwischen den Grenzen. */
export declare const MCP_ENDPOINT_DEFAULT_PORT = 47615;
export declare const MCP_ENDPOINT_MIN_PORT = 1024;
export declare const MCP_ENDPOINT_MAX_PORT = 65535;
/**
 * So lange hält der Endpunkt eine MCP-Sitzung ohne jede Anfrage und ohne offenen Strom (GET), dann schließt er sie wie
 * „Verbindungen trennen“: Ein Client, der ohne `DELETE` ging (abgestürzt, beendet), steht nicht ewig in der Liste.
 */
export declare const MCP_SESSION_IDLE_MS: number;
/** Die Variablen, die Minimap in die Umgebung seiner Terminals und Sessions setzt (Q9). */
export declare const MCP_TOKEN_VARIABLE = "MINIMAP_MCP_TOKEN";
export declare const MCP_PORT_VARIABLE = "MINIMAP_MCP_PORT";
/** Der Token des Rechners: `mm_` und 32 Zufallsbytes in base64url (Q9); auf dem Bildschirm gekürzt (Q24). */
export declare const MCP_TOKEN_PATTERN: RegExp;
/** Die Server, die über den Endpunkt nach außen gehen können (Q2), mit ihrem Pfad (Q1). */
export declare const MCP_SERVER_NAMES: readonly ["extensions", "inbox"];
export type McpServerName = (typeof MCP_SERVER_NAMES)[number];
/** Die Zustände des Endpunkts als geschlossene Menge; `bind-failed` deckt jeden anderen Fehler beim Binden ab. */
export type McpEndpointStateName = 'off' | 'starting' | 'running' | 'port-in-use' | 'bind-failed' | 'stopped';
/**
 * Der Zustand: `off` ab Werk, `stopped` nach einem Stopp in diesem Lauf. Wo ein Port dazugehört, steht er dabei.
 */
export type McpEndpointState = {
    state: 'off';
} | {
    state: 'stopped';
} | {
    state: 'starting' | 'running' | 'port-in-use' | 'bind-failed';
    port: number;
};
/** Warum der Endpunkt eine Anfrage abweist (Spec „Gründe“), mit dem HTTP-Status. */
export declare const MCP_REQUEST_STATUS: {
    readonly unauthorized: 401;
    readonly 'forbidden-host': 403;
    readonly 'forbidden-origin': 403;
    readonly 'server-disabled': 404;
    readonly 'unknown-server': 404;
};
export type McpRequestReason = keyof typeof MCP_REQUEST_STATUS;
/** Ein Port, den die Einstellung zulässt. */
export declare function isEndpointPort(port: number): boolean;
/**
 * Gegen DNS-Rebinding (Q16): Nur `127.0.0.1:<port>` und `localhost:<port>` gelten. Ein Name, den eine fremde Seite
 * auf `127.0.0.1` zeigen lässt, kommt mit seinem eigenen `Host` und fällt hier heraus.
 */
export declare function hostAllowed(host: string | undefined, port: number): boolean;
/** Der Pfad eines Servers am Endpunkt, etwa `/mcp/inbox`. */
export declare const mcpServerPath: (name: McpServerName) => string;
/** Der Server zu einem Pfad, ohne Abfrage (`?…`); `undefined`, wenn kein Server so heißt. */
export declare function serverOfPath(path: string): McpServerName | undefined;
