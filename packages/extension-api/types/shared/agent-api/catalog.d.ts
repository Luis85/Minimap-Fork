// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Der Katalog der Agenten-API (agenten-zugriff/14, ADR 0034): jede Operation einmal, nach Anwendungsfällen. Das
 * Werkzeug des MCP-Servers `minimap` (`./mcp-face.ts`) und der Befehl der CLI (Ticket 16) entstehen daraus; den
 * Handler je Operation verlangt das Register im Hauptprozess (`src/main/agent-api/handlers.ts`) beim Übersetzen.
 *
 * Anwendungsfall 1: `view.windows` und `view.show` (agenten-zugriff/08), `view.capture` (agenten-zugriff/09). Eine neue
 * Operation folgt dem Rezept `docs/howto/neue-operation-der-agenten-api.md`.
 */
import type { AgentOperation, ReasonOf } from './define-operation';
/** Alle Operationen; die Reihenfolge ist die von `tools/list`. */
export declare const AGENT_OPERATIONS: readonly [AgentOperation<"view.windows", import("valibot").ObjectSchema<{}, undefined>, import("valibot").StrictObjectSchema<{
    readonly windows: import("valibot").ArraySchema<import("valibot").StrictObjectSchema<{
        readonly window: import("valibot").StrictObjectSchema<{
            readonly kind: import("valibot").LiteralSchema<"window", undefined>;
            readonly windowId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 64, undefined>]>;
        }, undefined>;
        readonly visibility: import("valibot").PicklistSchema<readonly ["shown", "unfocused", "minimized", "tray"], undefined>;
        readonly observedAt: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").IsoTimestampAction<string, undefined>]>;
    }, undefined>, undefined>;
}, undefined>, never>, AgentOperation<"view.show", import("valibot").ObjectSchema<{
    readonly window: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 64, undefined>]>, undefined>;
}, undefined>, import("valibot").StrictObjectSchema<{
    readonly window: import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"window", undefined>;
        readonly windowId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 64, undefined>]>;
    }, undefined>;
    readonly environment: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>;
    readonly visibility: import("valibot").PicklistSchema<readonly ["shown", "unfocused", "minimized", "tray"], undefined>;
    readonly observedAt: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").IsoTimestampAction<string, undefined>]>;
    readonly subject: import("valibot").VariantSchema<"kind", [import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"grid", undefined>;
        readonly counts: import("valibot").StrictObjectSchema<{
            readonly 'needs-you': import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly free: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly running: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly ended: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly unknown: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
        }, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"file", undefined>;
        readonly entry: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>;
        readonly line: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>, undefined>;
        readonly selection: import("valibot").OptionalSchema<import("valibot").StrictObjectSchema<{
            readonly from: import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>;
            readonly to: import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"diff", undefined>;
        readonly entry: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>;
        readonly base: import("valibot").PicklistSchema<readonly ["head", "index", "worktree", "commit", "stash", "branch"], undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"session", undefined>;
        readonly sessionId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 200, undefined>, import("valibot").BrandAction<string, "SessionId">]>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly status: import("valibot").PicklistSchema<readonly ["needs-you", "free", "running", "ended", "unknown"], undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"shell", undefined>;
        readonly terminalId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"run", undefined>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"board", undefined>;
        readonly feature: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly ticket: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>, undefined>;
        readonly filter: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"features", undefined>;
        readonly epic: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").PicklistSchema<["review", "worktree"], undefined>;
        readonly path: import("valibot").NullableSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"page", undefined>;
        readonly page: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>], undefined>;
    readonly panes: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").ArraySchema<import("valibot").VariantSchema<"kind", [import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"grid", undefined>;
        readonly counts: import("valibot").StrictObjectSchema<{
            readonly 'needs-you': import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly free: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly running: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly ended: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly unknown: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
        }, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"file", undefined>;
        readonly entry: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>;
        readonly line: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>, undefined>;
        readonly selection: import("valibot").OptionalSchema<import("valibot").StrictObjectSchema<{
            readonly from: import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>;
            readonly to: import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"diff", undefined>;
        readonly entry: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>;
        readonly base: import("valibot").PicklistSchema<readonly ["head", "index", "worktree", "commit", "stash", "branch"], undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"session", undefined>;
        readonly sessionId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 200, undefined>, import("valibot").BrandAction<string, "SessionId">]>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly status: import("valibot").PicklistSchema<readonly ["needs-you", "free", "running", "ended", "unknown"], undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"shell", undefined>;
        readonly terminalId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"run", undefined>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"board", undefined>;
        readonly feature: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly ticket: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>, undefined>;
        readonly filter: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"features", undefined>;
        readonly epic: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").PicklistSchema<["review", "worktree"], undefined>;
        readonly path: import("valibot").NullableSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"page", undefined>;
        readonly page: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>], undefined>, undefined>, import("valibot").MaxLengthAction<({
        kind: "grid";
        counts: {
            'needs-you'?: number | undefined;
            free?: number | undefined;
            running?: number | undefined;
            ended?: number | undefined;
            unknown?: number | undefined;
        };
    } | {
        kind: "file";
        entry: string;
        line?: number | undefined;
        selection?: {
            from: number;
            to: number;
        } | undefined;
    } | {
        kind: "diff";
        entry: string;
        base: "worktree" | "head" | "index" | "commit" | "stash" | "branch";
    } | {
        kind: "session";
        sessionId: string & import("valibot").Brand<"SessionId">;
        title: string;
        status: "unknown" | "running" | "needs-you" | "free" | "ended";
    } | {
        kind: "shell";
        terminalId: string;
        title: string;
    } | {
        kind: "run";
        title: string;
    } | {
        kind: "board";
        feature: string;
        ticket?: string | undefined;
        filter?: string | undefined;
    } | {
        kind: "features";
        epic?: string | undefined;
    } | {
        kind: "review" | "worktree";
        path: string | null;
    } | {
        kind: "page";
        page: string;
    })[], 8, undefined>]>, undefined>;
    readonly text: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 4096, undefined>]>;
}, undefined>, "no-window">, AgentOperation<"view.capture", import("valibot").ObjectSchema<{
    readonly window: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 64, undefined>]>, undefined>;
}, undefined>, import("valibot").StrictObjectSchema<{
    readonly capturedAt: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").IsoTimestampAction<string, undefined>]>;
    readonly image: import("valibot").StrictObjectSchema<{
        readonly mimeType: import("valibot").PicklistSchema<readonly ["image/png", "image/webp"], undefined>;
        readonly width: import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>;
        readonly height: import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>;
    }, undefined>;
    readonly partial: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").ArraySchema<import("valibot").PicklistSchema<readonly ["studio"], undefined>, undefined>, import("valibot").MinLengthAction<"studio"[], 1, undefined>]>, undefined>;
    readonly window: import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"window", undefined>;
        readonly windowId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 64, undefined>]>;
    }, undefined>;
    readonly environment: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>;
    readonly visibility: import("valibot").PicklistSchema<readonly ["shown", "unfocused", "minimized", "tray"], undefined>;
    readonly observedAt: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").IsoTimestampAction<string, undefined>]>;
    readonly subject: import("valibot").VariantSchema<"kind", [import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"grid", undefined>;
        readonly counts: import("valibot").StrictObjectSchema<{
            readonly 'needs-you': import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly free: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly running: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly ended: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly unknown: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
        }, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"file", undefined>;
        readonly entry: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>;
        readonly line: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>, undefined>;
        readonly selection: import("valibot").OptionalSchema<import("valibot").StrictObjectSchema<{
            readonly from: import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>;
            readonly to: import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"diff", undefined>;
        readonly entry: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>;
        readonly base: import("valibot").PicklistSchema<readonly ["head", "index", "worktree", "commit", "stash", "branch"], undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"session", undefined>;
        readonly sessionId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 200, undefined>, import("valibot").BrandAction<string, "SessionId">]>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly status: import("valibot").PicklistSchema<readonly ["needs-you", "free", "running", "ended", "unknown"], undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"shell", undefined>;
        readonly terminalId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"run", undefined>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"board", undefined>;
        readonly feature: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly ticket: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>, undefined>;
        readonly filter: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"features", undefined>;
        readonly epic: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").PicklistSchema<["review", "worktree"], undefined>;
        readonly path: import("valibot").NullableSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"page", undefined>;
        readonly page: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>], undefined>;
    readonly panes: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").ArraySchema<import("valibot").VariantSchema<"kind", [import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"grid", undefined>;
        readonly counts: import("valibot").StrictObjectSchema<{
            readonly 'needs-you': import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly free: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly running: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly ended: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
            readonly unknown: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 0, undefined>]>, undefined>;
        }, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"file", undefined>;
        readonly entry: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>;
        readonly line: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>, undefined>;
        readonly selection: import("valibot").OptionalSchema<import("valibot").StrictObjectSchema<{
            readonly from: import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>;
            readonly to: import("valibot").SchemaWithPipe<readonly [import("valibot").NumberSchema<undefined>, import("valibot").IntegerAction<number, undefined>, import("valibot").MinValueAction<number, 1, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"diff", undefined>;
        readonly entry: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>;
        readonly base: import("valibot").PicklistSchema<readonly ["head", "index", "worktree", "commit", "stash", "branch"], undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"session", undefined>;
        readonly sessionId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 200, undefined>, import("valibot").BrandAction<string, "SessionId">]>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly status: import("valibot").PicklistSchema<readonly ["needs-you", "free", "running", "ended", "unknown"], undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"shell", undefined>;
        readonly terminalId: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"run", undefined>;
        readonly title: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"board", undefined>;
        readonly feature: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
        readonly ticket: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>, undefined>;
        readonly filter: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"features", undefined>;
        readonly epic: import("valibot").OptionalSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").PicklistSchema<["review", "worktree"], undefined>;
        readonly path: import("valibot").NullableSchema<import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").NonEmptyAction<string, undefined>, import("valibot").MaxLengthAction<string, 1024, undefined>]>, undefined>;
    }, undefined>, import("valibot").StrictObjectSchema<{
        readonly kind: import("valibot").LiteralSchema<"page", undefined>;
        readonly page: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 200, undefined>]>;
    }, undefined>], undefined>, undefined>, import("valibot").MaxLengthAction<({
        kind: "grid";
        counts: {
            'needs-you'?: number | undefined;
            free?: number | undefined;
            running?: number | undefined;
            ended?: number | undefined;
            unknown?: number | undefined;
        };
    } | {
        kind: "file";
        entry: string;
        line?: number | undefined;
        selection?: {
            from: number;
            to: number;
        } | undefined;
    } | {
        kind: "diff";
        entry: string;
        base: "worktree" | "head" | "index" | "commit" | "stash" | "branch";
    } | {
        kind: "session";
        sessionId: string & import("valibot").Brand<"SessionId">;
        title: string;
        status: "unknown" | "running" | "needs-you" | "free" | "ended";
    } | {
        kind: "shell";
        terminalId: string;
        title: string;
    } | {
        kind: "run";
        title: string;
    } | {
        kind: "board";
        feature: string;
        ticket?: string | undefined;
        filter?: string | undefined;
    } | {
        kind: "features";
        epic?: string | undefined;
    } | {
        kind: "review" | "worktree";
        path: string | null;
    } | {
        kind: "page";
        page: string;
    })[], 8, undefined>]>, undefined>;
    readonly text: import("valibot").SchemaWithPipe<readonly [import("valibot").StringSchema<undefined>, import("valibot").MaxLengthAction<string, 4096, undefined>]>;
}, undefined>, "no-window" | "window-hidden" | "capture-failed">];
export type AgentOperations = typeof AGENT_OPERATIONS;
/** Jeder Grund, den eine Operation des Katalogs geben kann: ihre eigenen und die allgemeinen. */
export type AgentCatalogReason = ReasonOf<AgentOperations[number]>;
