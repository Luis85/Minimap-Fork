// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Der Ereignisumschlag v1 (vertrag.md, Beispiel für das nächste Ereignis):
 * `contract`, `interactionId`, `version` (die gezeigte Inhaltsfassung),
 * `sequence`, `eventId`, `kind` und `payload`; nur `correction` trägt
 * `supersedes`. Die Arten sind geschlossen. Nur `answer` und die Antwortform
 * von `correction` unterliegen dem Nutzschema; eigener Text (`custom_answer`)
 * bleibt außerhalb und erfüllt keine erforderliche Auswahl.
 */
import * as v from 'valibot';
import { type Refusal } from './reasons';
export declare const CONTRACT_VERSION = 1;
export declare const EVENT_KINDS: readonly ["quiz_result", "answer", "custom_answer", "request", "feedback", "correction", "declined", "expired", "closed"];
export type EventKind = (typeof EVENT_KINDS)[number];
/** Größter JSON-Text eines Ereignisses; ein Kurztyp mit großer Antwort (access, Ticket 57) prüft sein Budget daran. */
export declare const MAX_EVENT_LENGTH = 64000;
declare const eventSchema: v.VariantSchema<"kind", [v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"quiz_result", undefined>;
    readonly payload: v.VariantSchema<"scope", [v.SchemaWithPipe<readonly [v.StrictObjectSchema<{
        readonly scope: v.LiteralSchema<"aggregate", undefined>;
        readonly score: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.FiniteAction<number, undefined>, v.MinValueAction<number, 0, undefined>]>;
        readonly possible: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.FiniteAction<number, undefined>, v.MinValueAction<number, 0, undefined>]>;
        /** Bei offener manueller Bewertung ist der Punktestand vorläufig (agent-driven-interactions/29). */
        readonly provisional: v.OptionalSchema<v.LiteralSchema<true, undefined>, undefined>;
        readonly quizId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly quizVersion: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
        readonly attemptId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, v.CheckAction<{
        scope: "aggregate";
        score: number;
        possible: number;
        provisional?: true | undefined;
        quizId: string;
        quizVersion: number;
        attemptId: string;
    }, undefined>]>, v.StrictObjectSchema<{
        readonly scope: v.LiteralSchema<"selected", undefined>;
        readonly answers: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
            readonly itemId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly answer: v.UnknownSchema;
        }, undefined>, undefined>, v.MinLengthAction<{
            itemId: string;
            answer: unknown;
        }[], 1, undefined>, v.MaxLengthAction<{
            itemId: string;
            answer: unknown;
        }[], 200, undefined>]>;
        readonly quizId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly quizVersion: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
        readonly attemptId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>], undefined>;
    readonly contract: v.LiteralSchema<1, undefined>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly sequence: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly eventId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"answer", undefined>;
    readonly payload: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
    readonly contract: v.LiteralSchema<1, undefined>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly sequence: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly eventId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"custom_answer", undefined>;
    readonly payload: v.StrictObjectSchema<{
        readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MinLengthAction<string, 1, undefined>, v.MaxLengthAction<string, 2000, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>;
    readonly contract: v.LiteralSchema<1, undefined>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly sequence: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly eventId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"request", undefined>;
    readonly payload: v.StrictObjectSchema<{
        readonly action: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly data: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
    }, undefined>;
    readonly contract: v.LiteralSchema<1, undefined>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly sequence: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly eventId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"feedback", undefined>;
    readonly payload: v.StrictObjectSchema<{
        readonly anchor: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 200, undefined>]>;
        readonly comment: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MinLengthAction<string, 1, undefined>, v.MaxLengthAction<string, 2000, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>;
    readonly contract: v.LiteralSchema<1, undefined>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly sequence: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly eventId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"correction", undefined>;
    readonly supersedes: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
    readonly payload: v.UnionSchema<[v.StrictObjectSchema<{
        readonly answer: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
    }, undefined>, v.StrictObjectSchema<{
        readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MinLengthAction<string, 1, undefined>, v.MaxLengthAction<string, 2000, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>], undefined>;
    readonly contract: v.LiteralSchema<1, undefined>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly sequence: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly eventId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"declined", undefined>;
    readonly payload: v.StrictObjectSchema<{}, undefined>;
    readonly contract: v.LiteralSchema<1, undefined>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly sequence: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly eventId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"expired", undefined>;
    readonly payload: v.StrictObjectSchema<{}, undefined>;
    readonly contract: v.LiteralSchema<1, undefined>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly sequence: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly eventId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
}, undefined>, v.StrictObjectSchema<{
    readonly kind: v.LiteralSchema<"closed", undefined>;
    readonly payload: v.StrictObjectSchema<{
        readonly reason: v.PicklistSchema<readonly ["cancelled", "superseded", "answered_elsewhere", "session_ended"], undefined>;
    }, undefined>;
    readonly contract: v.LiteralSchema<1, undefined>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly sequence: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly eventId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
}, undefined>], undefined>;
export type InteractionEvent = v.InferOutput<typeof eventSchema>;
export type EventOf<K extends EventKind> = Extract<InteractionEvent, {
    kind: K;
}>;
/** Die Felder, die jedes Ereignis trägt, unabhängig von seiner Art. */
export type Envelope = Pick<InteractionEvent, 'contract' | 'interactionId' | 'version' | 'sequence' | 'eventId'>;
type EventRead = InteractionEvent | Refusal<'invalid_input' | 'unsupported' | 'limit_exceeded'>;
/**
 * Ein Ereignis aus fremden Daten. Ein anderer Vertragsstand oder eine unbekannte
 * Art ist `unsupported`, eine falsche Form `invalid_input` mit Feldpfad, ein zu
 * großes Ereignis `limit_exceeded`.
 */
export declare function readEvent(raw: unknown): EventRead;
export {};
