// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Die Schritte einer Fragerunde (agent-driven-interactions/15, fuehrung.md „Grilling“, E1, specs/mcp/quick.mjs):
 * je Schritt eine Frage mit stabiler ID, Optionen mit stabiler ID und optional Beschreibung (Folge und Nachteil),
 * Empfehlung mit Begründung, kurzer Name für Leiste und Übersicht, Hinweis zur Frage, Gruppe eng gekoppelter
 * Schritte und eine Bedingung `when` auf einen früheren Schritt. Das Fragemodell für die Pfade (26) entsteht aus
 * den IDs; Texte zählen dort nicht.
 *
 * Gruppen: Aufeinanderfolgende Schritte mit derselben `group` zeigt die geführte Ansicht zusammen; sonst steht
 * jeder Schritt allein (Standard ist eine Frage).
 */
import * as v from 'valibot';
import type { QuestionModel } from '../question-model';
/** Höchstens so viele Schritte je Runde und Optionen je Schritt. */
export declare const GRILLING_LIMITS: {
    readonly steps: 20;
    readonly options: 50;
};
/** Die Schritte, wie Inhalt und Vertrag des Rahmens sie lesen. */
export declare const grillingStepsSchema: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
    readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
    readonly label: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly question: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly detail: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], 2, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
        description?: string | undefined;
    }[], 50, undefined>]>;
    readonly recommendedId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly why: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
    readonly group: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly when: v.ExactOptionalSchema<v.StrictObjectSchema<{
        readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>;
}, undefined>, undefined>, v.MinLengthAction<{
    id: string;
    label?: string | undefined;
    question: string;
    detail?: string | undefined;
    options: {
        id: string;
        label: string;
        description?: string | undefined;
    }[];
    recommendedId?: string | undefined;
    why?: string | undefined;
    optional?: boolean | undefined;
    group?: string | undefined;
    when?: {
        step: string;
        equals: string;
    } | undefined;
}[], 1, undefined>, v.MaxLengthAction<{
    id: string;
    label?: string | undefined;
    question: string;
    detail?: string | undefined;
    options: {
        id: string;
        label: string;
        description?: string | undefined;
    }[];
    recommendedId?: string | undefined;
    why?: string | undefined;
    optional?: boolean | undefined;
    group?: string | undefined;
    when?: {
        step: string;
        equals: string;
    } | undefined;
}[], 20, undefined>]>;
/**
 * Das Dokument, in das der Nutzer die beantwortete Runde übernehmen kann (Ticket 16, 38, Q45): Art und Pfad relativ
 * zum Arbeitsordner der Session (`document-target.ts`), ohne Art die Feature-Spezifikation. Es gibt dem Agenten kein
 * Schreibrecht; geschrieben wird nur nach der Änderungsvorschau im Rahmen.
 */
export declare const grillingDocumentSchema: v.SchemaWithPipe<readonly [v.StrictObjectSchema<{
    readonly kind: v.ExactOptionalSchema<v.PicklistSchema<readonly ["spec", "ticket", "adr", "config", "decision_log"], undefined>, undefined>;
    readonly path: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 500, undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>, v.BrandAction<string, "EntryPath">]>;
    readonly pointer: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MaxLengthAction<string, 400, undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>, v.CheckAction<string, undefined>]>, undefined>;
}, undefined>, v.BaseValidation<{
    kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
    path: string & v.Brand<"EntryPath">;
    pointer?: string | undefined;
}, {
    kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
    path: string & v.Brand<"EntryPath">;
    pointer?: string | undefined;
}, v.CheckIssue<{
    kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
    path: string & v.Brand<"EntryPath">;
    pointer?: string | undefined;
}>>, v.BaseValidation<{
    kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
    path: string & v.Brand<"EntryPath">;
    pointer?: string | undefined;
}, {
    kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
    path: string & v.Brand<"EntryPath">;
    pointer?: string | undefined;
}, v.CheckIssue<{
    kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
    path: string & v.Brand<"EntryPath">;
    pointer?: string | undefined;
}>>, v.BaseValidation<{
    kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
    path: string & v.Brand<"EntryPath">;
    pointer?: string | undefined;
}, {
    kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
    path: string & v.Brand<"EntryPath">;
    pointer?: string | undefined;
}, v.CheckIssue<{
    kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
    path: string & v.Brand<"EntryPath">;
    pointer?: string | undefined;
}>>]>;
/** Was der Baustein zeigt: optionaler Titel der Runde, ihre Schritte und das Dokument der Übernahme (Ticket 16, 38). */
export declare const grillingFrameSchema: v.ObjectSchema<{
    readonly title: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly steps: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, v.CheckAction<string, undefined>]>;
        readonly label: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly question: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly detail: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly description: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
            label: string;
            description?: string | undefined;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
            label: string;
            description?: string | undefined;
        }[], 50, undefined>]>;
        readonly recommendedId: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly why: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly optional: v.ExactOptionalSchema<v.BooleanSchema<undefined>, undefined>;
        readonly group: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly when: v.ExactOptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label?: string | undefined;
        question: string;
        detail?: string | undefined;
        options: {
            id: string;
            label: string;
            description?: string | undefined;
        }[];
        recommendedId?: string | undefined;
        why?: string | undefined;
        optional?: boolean | undefined;
        group?: string | undefined;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label?: string | undefined;
        question: string;
        detail?: string | undefined;
        options: {
            id: string;
            label: string;
            description?: string | undefined;
        }[];
        recommendedId?: string | undefined;
        why?: string | undefined;
        optional?: boolean | undefined;
        group?: string | undefined;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    }[], 20, undefined>]>;
    readonly document: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StrictObjectSchema<{
        readonly kind: v.ExactOptionalSchema<v.PicklistSchema<readonly ["spec", "ticket", "adr", "config", "decision_log"], undefined>, undefined>;
        readonly path: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 500, undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>, v.BrandAction<string, "EntryPath">]>;
        readonly pointer: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MaxLengthAction<string, 400, undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>, v.CheckAction<string, undefined>]>, undefined>;
    }, undefined>, v.BaseValidation<{
        kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
        path: string & v.Brand<"EntryPath">;
        pointer?: string | undefined;
    }, {
        kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
        path: string & v.Brand<"EntryPath">;
        pointer?: string | undefined;
    }, v.CheckIssue<{
        kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
        path: string & v.Brand<"EntryPath">;
        pointer?: string | undefined;
    }>>, v.BaseValidation<{
        kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
        path: string & v.Brand<"EntryPath">;
        pointer?: string | undefined;
    }, {
        kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
        path: string & v.Brand<"EntryPath">;
        pointer?: string | undefined;
    }, v.CheckIssue<{
        kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
        path: string & v.Brand<"EntryPath">;
        pointer?: string | undefined;
    }>>, v.BaseValidation<{
        kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
        path: string & v.Brand<"EntryPath">;
        pointer?: string | undefined;
    }, {
        kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
        path: string & v.Brand<"EntryPath">;
        pointer?: string | undefined;
    }, v.CheckIssue<{
        kind?: "config" | "ticket" | "adr" | "spec" | "decision_log" | undefined;
        path: string & v.Brand<"EntryPath">;
        pointer?: string | undefined;
    }>>]>, undefined>;
}, undefined>;
export type GrillingFrame = v.InferOutput<typeof grillingFrameSchema>;
export type GrillingStep = GrillingFrame['steps'][number];
/** Das Fragemodell der Pfade (26): IDs, Pflicht, Empfehlung und Bedingung je Schritt. */
export declare function modelOf(frame: Pick<GrillingFrame, 'steps'>): QuestionModel;
/** Der Schritt zu einer ID; `undefined`, wenn die Runde ihn nicht hat. */
export declare const stepOf: (frame: Pick<GrillingFrame, "steps">, id: string) => GrillingStep | undefined;
/** Ob ein Schritt die Option anbietet. */
export declare const offersOption: (step: GrillingStep | undefined, optionId: string) => boolean;
