// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Eine Interaktion als Wert und ihre Übergänge ohne Nutzerantwort: anlegen,
 * neue Inhaltsfassung, schließen und ablaufen (vertrag.md, architektur.md).
 * Reine Funktionen: Zeit kommt als `now` (ms seit der Epoche), IDs kommen von
 * außen; nichts liest eine Uhr, nichts würfelt, nichts wirft.
 *
 * Zustände: `pending` (offen, eine Antwort wird erwartet), `published`
 * (informativ offen), `answered`, `declined`, `expired`, `closed`. Die letzten
 * drei sind endgültig. Jede Änderung erhöht `revision`; eine neue
 * Inhaltsfassung erhöht `version` und verlangt eine erneute Bestätigung.
 */
import * as v from 'valibot';
import type { SessionId } from '../brands';
import { type AnswerSchema } from './answer-schema';
import { type EventOf, type InteractionEvent } from './events';
import { type InteractionEventId, type InteractionId, type RequestKey } from './ids';
import { type Level, type Purpose, type WaitMode } from './purposes';
import { type Refusal } from './reasons';
import type { StoredRequestKey } from './request-keys';
import { type SectionReplacement } from './sections';
export declare const INTERACTION_STATES: readonly ["pending", "published", "answered", "declined", "expired", "closed"];
export type InteractionState = (typeof INTERACTION_STATES)[number];
/** Transportfrist von wait: höchstens 30 s, Vorgabe 0. Gehört nicht zur fachlichen Identität. */
export declare const MAX_WAIT_MS = 30000;
export declare const waitMsSchema: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 30000, undefined>]>;
/** Wer eine Interaktion angelegt hat; nur diese Verbindung darf sie lesen und ändern. */
export interface Owner {
    /** Der Pfad der Umgebung, wie die App sie kennt; auch für Läufe in ihren Worktrees. */
    environmentId: string;
    /** Der Arbeitsordner des Laufs, der die Frage anlegte; Pakete liegen relativ zu ihm. Fehlt er, gilt die Umgebung. */
    workdir?: string;
    principal: string;
    sessionId: SessionId;
}
/** Der Inhalt einer Fassung; `choice` ist die frühere v1-Auswahlfrage und wird genau geprüft. */
export type Content = {
    type: string;
} & Record<string, unknown>;
export interface Interaction {
    id: InteractionId;
    owner: Owner;
    purpose: Purpose;
    mode: WaitMode;
    level: Level;
    title?: string;
    /** Die Beschriftung der Hauptaktion, die der Agent vorschlägt (Q54); bleibt über neue Fassungen wie der Titel. */
    mainAction?: string;
    version: number;
    revision: number;
    state: InteractionState;
    content: Content;
    schema?: AnswerSchema;
    /** Optionales Ablaufdatum in ms; ohne es bleibt die Frage unbegrenzt offen (Q37). */
    expiresAt?: number;
    /** Freigegebene Ereignisse; `events[n]` hat die Sequenz `n + 1`. Nur anhängen, nie ändern. */
    events: readonly InteractionEvent[];
    /** Bis zu dieser Sequenz hat der Empfänger lückenlos bestätigt; 0: nichts. */
    acknowledged: number;
    /**
     * Nach einer Neuzuordnung (`handover.ts`): Der jetzige Besitzer liest erst
     * Ereignisse nach dieser Sequenz; frühere gehörten dem bisherigen. Fehlt: 0.
     */
    handedOverAt?: number;
    /** Die gemerkten requestKeys dieser Interaktion; mit ihr gespeichert, damit sie einen Neustart überdauern. */
    requestKeys?: readonly StoredRequestKey[];
    /** Die gezeigte Fassung stellt diese frühere wieder her (Ticket 17, Q34); fehlt bei einer Fassung des Agenten. */
    restoredFrom?: number;
}
/**
 * Der Inhalt einer Fassung, eingepackt: Ein Inhalt darf selbst ein Feld `reason` haben.
 * Ein registrierter Kurztyp (`quick/index.ts`, etwa die frühere v1-Auswahlfrage `choice`)
 * wird in Form und Fachregeln geprüft; jeder andere Typ nur im Rahmen.
 */
export declare function readContent(raw: unknown): {
    content: Content;
} | Refusal<'invalid_input' | 'limit_exceeded'>;
/** Die Beschriftung der Hauptaktion höchstens, in Zeichen (Q54). */
export declare const MAIN_ACTION_MAX = 40;
export declare const createFrameSchema: v.StrictObjectSchema<{
    readonly requestKey: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "RequestKey">]>;
    readonly content: v.UnknownSchema;
    readonly title: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly mainAction: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly purpose: v.OptionalSchema<v.UnknownSchema, undefined>;
    readonly mode: v.OptionalSchema<v.UnknownSchema, undefined>;
    readonly level: v.OptionalSchema<v.UnknownSchema, undefined>;
    readonly schema: v.OptionalSchema<v.UnknownSchema, undefined>;
    readonly expiresAt: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.IsoTimestampAction<string, undefined>]>, undefined>;
    readonly waitMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 30000, undefined>]>, undefined>;
}, undefined>;
/** Eine geprüfte Eingabe für create_interaction mit allen Vorgaben. */
interface CreateRequest {
    requestKey: RequestKey;
    purpose: Purpose;
    mode: WaitMode;
    level: Level;
    title?: string;
    mainAction?: string;
    content: Content;
    schema?: AnswerSchema;
    expiresAt?: number;
    waitMs: number;
}
type CreateRead = CreateRequest | Refusal<'invalid_input' | 'unsupported' | 'limit_exceeded'>;
/**
 * Liest die Argumente von create_interaction, ohne Uhr: Eine Wiederholung
 * desselben Auftrags bleibt auch nach dem Ablaufdatum dieselbe Eingabe. Ob das
 * Ablaufdatum für eine neue Anlage noch in der Zukunft liegt, prüft
 * `staleExpiry`. Eine abgewiesene Eingabe reserviert nichts.
 */
export declare function readCreateRequest(raw: unknown): CreateRead;
/** Eine neue Anlage braucht ein Ablaufdatum nach `now`; sonst `invalid_input` an `/expiresAt`. */
export declare const staleExpiry: (request: CreateRequest, now: number) => Refusal<"invalid_input"> | undefined;
/** Die neue Interaktion zu einer geprüften Eingabe, Fassung und Revision 1, ohne Ereignisse. */
export declare function openInteraction(id: InteractionId, owner: Owner, request: CreateRequest): Interaction;
export declare const isFinal: (state: InteractionState) => boolean;
/** Wartet die Frage noch? Nur dann kann sie ablaufen; beantwortet oder endgültig läuft nichts mehr ab. */
export declare const isOpen: (state: InteractionState) => boolean;
/** Ist das Ablaufdatum erreicht? Ab genau `expiresAt` gilt die Frage als abgelaufen. */
export declare const isDue: (interaction: Interaction, now: number) => boolean;
/** Der Grund für eine endgültige oder fällige Interaktion; `undefined`, wenn sie offen ist. */
export declare function finalReason(interaction: Interaction, now: number): Refusal<'expired' | 'closed'> | undefined;
/** Hängt ein Ereignis an: nächste Sequenz, Revision plus eins, optional neuer Zustand. */
export declare function withEvent(interaction: Interaction, event: InteractionEvent, state?: InteractionState): Interaction;
interface Transition<K extends InteractionEvent['kind'] = InteractionEvent['kind']> {
    interaction: Interaction;
    event: EventOf<K>;
}
/**
 * Lässt eine offene, unbeantwortete Interaktion ablaufen, sobald `now` das
 * Ablaufdatum erreicht: genau ein Ereignis `expired`. Sonst `undefined`.
 * Eine abgelaufene Wartefrist (waitMs) ist kein Ablauf und keine Antwort.
 */
export declare function expireIfDue(interaction: Interaction, now: number, eventId: InteractionEventId): Transition<'expired'> | undefined;
export declare const closeInputSchema: v.StrictObjectSchema<{
    readonly requestKey: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "RequestKey">]>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly revision: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly reason: v.PicklistSchema<readonly ["cancelled", "superseded", "answered_elsewhere", "session_ended"], undefined>;
}, undefined>;
type CloseRequest = v.InferOutput<typeof closeInputSchema>;
/** Liest die Argumente von close_interaction, eingepackt: Die Eingabe hat selbst ein Feld `reason`. */
export declare function readCloseRequest(raw: unknown): {
    close: CloseRequest;
} | Refusal<'invalid_input'>;
/**
 * close_interaction: schließt ohne implizite Zustimmung. Eine veraltete
 * Revision ist `conflict`, eine schon endgültige Interaktion `closed` oder `expired`.
 */
export declare function closeInteraction(interaction: Interaction, close: Pick<CloseRequest, 'revision' | 'reason'>, eventId: InteractionEventId): Transition<'closed'> | Refusal<'conflict' | 'closed' | 'expired'>;
export declare const reviseInputSchema: v.StrictObjectSchema<{
    readonly requestKey: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "RequestKey">]>;
    readonly interactionId: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.BrandAction<string, "InteractionId">]>;
    readonly baseVersion: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    /** Der ganze neue Inhalt; oder statt seiner `sections` (Ticket 17), nie beide. */
    readonly content: v.OptionalSchema<v.UnknownSchema, undefined>;
    readonly sections: v.OptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly sectionId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly content: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        sectionId: string;
        content: {
            [x: string]: unknown;
        };
    }[], 1, undefined>, v.MaxLengthAction<{
        sectionId: string;
        content: {
            [x: string]: unknown;
        };
    }[], 20, undefined>]>, undefined>;
    readonly title: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly mainAction: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly schema: v.OptionalSchema<v.UnknownSchema, undefined>;
}, undefined>;
/**
 * Eine neue Inhaltsfassung (update_interaction): ein vollständiger Inhalt, geprüft wie bei der Anlage, oder
 * Teilersetzungen über Abschnitts-IDs (Ticket 17, `sections.ts`), die erst am Inhalt der gezeigten Fassung entstehen.
 */
interface RevisionRequest {
    requestKey: RequestKey;
    interactionId: InteractionId;
    baseVersion: number;
    title?: string;
    mainAction?: string;
    content?: Content;
    sections?: SectionReplacement[];
    schema?: AnswerSchema;
}
/** Liest die Argumente von update_interaction. */
export declare function readRevisionRequest(raw: unknown): RevisionRequest | Refusal<'invalid_input' | 'unsupported' | 'limit_exceeded'>;
/**
 * Der Inhalt der neuen Fassung: der ganze aus dem Aufruf oder die Teilersetzungen am Inhalt der gezeigten, danach
 * geprüft wie ein ganzer. Eine veraltete Basis ist zuerst `conflict`; die Teilersetzung einer Custom-Seite ist
 * `unsupported` (ihr Paket gehört zur Fassung, Ticket 12), ebenso jede neue Fassung einer Seite mit Antwort im
 * Rahmen (Ticket 20).
 */
export declare function revisedContent(interaction: Interaction, request: Pick<RevisionRequest, 'baseVersion' | 'content' | 'sections'>): {
    content: Content;
} | Refusal<'invalid_input' | 'unsupported' | 'limit_exceeded' | 'conflict'>;
/**
 * update_interaction: eine neue, unveränderliche Fassung auf Basis der
 * gezeigten. Eine veraltete `baseVersion` ist `conflict`. Eine schon gegebene
 * Antwort gehört zur alten Fassung: Die Interaktion ist wieder offen und
 * verlangt eine erneute Bestätigung. Ereignisse bleiben, wie sie sind. Titel,
 * Hauptaktion und Nutzschema bleiben, wenn die neue Fassung keine nennt.
 */
export declare function reviseInteraction(interaction: Interaction, revision: Pick<RevisionRequest, 'baseVersion' | 'title' | 'mainAction' | 'schema'> & {
    content: Content;
}, now: number): Interaction | Refusal<'conflict' | 'closed' | 'expired'>;
export {};
