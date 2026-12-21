// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Kennungen und Zähler des Interaktionsvertrags v1 (Q9, Q22). Interaktions-IDs,
 * Ereignis-IDs und requestKey folgen einem Muster und tragen je eine Marke;
 * die Marke setzt nur das Schema (`v.brand`), nie ein `as`.
 *
 * `version` (unveränderliche Inhaltsfassung), `revision` (änderbarer Stand) und
 * `sequence` (Folge freigegebener Ereignisse) beginnen bei 1. Ein Cursor 0
 * heißt: noch kein Ereignis verarbeitet.
 */
import * as v from 'valibot';
/** Erstes Zeichen Buchstabe oder Ziffer, danach höchstens 63 aus Buchstaben, Ziffern, `_`, `.` und `-`. */
export declare const ID_PATTERN: RegExp;
export declare const interactionIdSchema: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
export type InteractionId = v.InferOutput<typeof interactionIdSchema>;
export declare const interactionEventIdSchema: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionEventId">]>;
export type InteractionEventId = v.InferOutput<typeof interactionEventIdSchema>;
/** Die fachliche Absicht eines Schreibaufrufs; Idempotenz gilt je Umgebung, Principal, Session und Werkzeug. */
export declare const requestKeySchema: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "RequestKey">]>;
export type RequestKey = v.InferOutput<typeof requestKeySchema>;
/** Eine ID ohne Marke für Teile innerhalb einer Interaktion (Optionen, Aufgaben, Befunde). */
export declare const localIdSchema: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
/** Ein Text mit mindestens einem sichtbaren Zeichen und höchstens `max` Zeichen. */
export declare const filledText: (max: number) => v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
/** version, revision und sequence: ganzzahlig ab 1. */
export declare const counterSchema: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
/** afterSequence, ackThrough und cursor: ganzzahlig ab 0. */
export declare const cursorSchema: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
/** Eine Interaktions-ID aus fremden Daten, geprüft; `undefined`, wenn sie keine ist. */
export declare const interactionIdFrom: (value: unknown) => InteractionId | undefined;
/** Eine Ereignis-ID aus fremden Daten, geprüft; `undefined`, wenn sie keine ist. */
export declare const eventIdFrom: (value: unknown) => InteractionEventId | undefined;
/** Ein requestKey aus fremden Daten, geprüft; `undefined`, wenn er keiner ist. */
export declare const requestKeyFrom: (value: unknown) => RequestKey | undefined;
