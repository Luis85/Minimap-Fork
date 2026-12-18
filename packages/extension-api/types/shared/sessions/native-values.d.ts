// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
import * as v from 'valibot';
export declare const identifier: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>;
export declare const nativeSessionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>, v.BrandAction<string, "SessionId">]>, v.UuidAction<string & v.Brand<"SessionId">, undefined>]>;
export declare const runId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>, v.BrandAction<string, "NativeRunId">]>;
export declare const nativeRequestId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>, v.BrandAction<string, "NativeRequestId">]>;
export declare const actionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>, v.BrandAction<string, "NativeActionId">]>;
export declare const sequence: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>]>;
export declare const providerId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>, v.BrandAction<string, "NativeProviderId">]>;
export declare const accountId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>, v.BrandAction<string, "NativeAccountId">]>;
export declare const threadId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>, v.BrandAction<string, "NativeThreadId">]>;
export declare const subject: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 4096, undefined>]>;
export declare const cwd: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 4096, undefined>]>, v.RegexAction<string, undefined>, v.BrandAction<string, "AbsolutePath">]>;
export declare const profile: v.PicklistSchema<["read-only", "approval", "workspace", "bypass"], undefined>;
export type NativeProfile = v.InferOutput<typeof profile>;
/** Ändert ohne Einzelfreigabe: gilt nur für den gewählten Auftrag, nie für gespeicherte oder wartende Entwürfe. */
export declare function isUnattended(item: NativeProfile): item is 'workspace' | 'bypass';
export declare const options: v.StrictObjectSchema<{
    readonly model: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>;
    readonly effort: v.NullableSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>, undefined>;
    readonly profile: v.PicklistSchema<["read-only", "approval", "workspace", "bypass"], undefined>;
    readonly shell: v.OptionalSchema<v.LiteralSchema<true, undefined>, undefined>;
}, undefined>;
export declare const config: v.StrictObjectSchema<{
    readonly cwd: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 4096, undefined>]>, v.RegexAction<string, undefined>, v.BrandAction<string, "AbsolutePath">]>;
    readonly model: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>;
    readonly effort: v.NullableSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>, undefined>;
    readonly profile: v.PicklistSchema<["read-only", "approval", "workspace", "bypass"], undefined>;
    readonly shell: v.OptionalSchema<v.LiteralSchema<true, undefined>, undefined>;
}, undefined>;
export declare const nativeReason: v.PicklistSchema<["not-installed", "signed-out", "offline", "rate-limited", "session-not-found", "permission-required", "invalid-result", "invalid-input", "timeout", "canceled", "failed", "unclear", "incompatible", "not-entitled", "expired", "revoked", "missing-folder", "folder-busy", "connection-lost", "unsupported", "busy", "wrong-account", "wrong-request", "wrong-run", "wrong-session", "corrupt", "unsupported-version", "storage", "missing", "unavailable", "invalid"], undefined>;
export type NativeReason = v.InferOutput<typeof nativeReason>;
export declare const tool: v.StrictObjectSchema<{
    readonly actionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>, v.BrandAction<string, "NativeActionId">]>;
    readonly observedAt: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>]>, undefined>;
    readonly durationMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>]>, undefined>;
    readonly exploration: v.OptionalSchema<v.PicklistSchema<["read", "search"], undefined>, undefined>;
    readonly previewPath: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 4096, undefined>]>, undefined>;
    readonly action: v.PicklistSchema<["command", "file", "read", "other"], undefined>;
    readonly target: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 4096, undefined>]>, undefined>;
    readonly cwd: v.OptionalSchema<v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 4096, undefined>]>, v.RegexAction<string, undefined>, v.BrandAction<string, "AbsolutePath">]>, undefined>;
    readonly change: v.OptionalSchema<v.PicklistSchema<["renamed", "deleted"], undefined>, undefined>;
    readonly status: v.PicklistSchema<["running", "declined", "completed", "failed", "unknown", "skipped", "interrupted"], undefined>;
    readonly output: v.OptionalSchema<v.StrictObjectSchema<{
        readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MaxLengthAction<string, 65536, undefined>]>;
        readonly truncated: v.BooleanSchema<undefined>;
    }, undefined>, undefined>;
    readonly exitCode: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>]>, undefined>;
    readonly provenance: v.PicklistSchema<["proposal", "provider", "observed", "unknown"], undefined>;
    readonly diff: v.OptionalSchema<v.StrictObjectSchema<{
        readonly base: v.NullableSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 4096, undefined>]>, undefined>;
        readonly coverage: v.PicklistSchema<["complete", "partial", "unknown"], undefined>;
        readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MaxLengthAction<string, 262144, undefined>]>;
    }, undefined>, undefined>;
}, undefined>;
