// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Der Inhalt eines Quiz (agent-driven-interactions/28; fuehrung.md, Quiz; Q92 „die Abbildung von `quiz.items`
 * legt 28 fest“): `title` und `items` wie im Kurzformat (specs/mcp/quick.mjs), dazu optional `quizId`, `version`,
 * Lernziel (`goal`) und Bestehensgrenze. Eine Aufgabe trägt ihre Texte (Frage, Beschriftungen, Hinweis, Erklärung,
 * Beleg) und die Felder des Modells aus 27 (`quiz-model.ts`) unter denselben Namen.
 *
 * Abbildung einer Aufgabe auf das Modell:
 * - Ohne `kind` folgt die Art aus `correct`: ein Wahrheitswert ist Wahr/Falsch, eine Liste mit einer ID Einzelwahl,
 *   mit mehreren Mehrfachwahl (exakte Menge). So passt das Beispiel des Kurzformats unverändert.
 * - Einzelwahl nennt ihre Lösung wie Mehrfachwahl als Liste, mit genau einer ID.
 * - Vorgaben: ein Punkt, Kurztext ohne Groß- und Kleinschreibung mit zusammengefasstem Leerraum, Zahl ohne
 *   Toleranz mit Punkt oder Komma und ohne Pflicht zur Einheit.
 * - Zuordnung, Reihenfolge, Lückentext und Bildmarkierung (Ticket 39) nennen ihre Art immer in `kind`; ihre Felder
 *   und Regeln stehen in `quiz-content-kinds.ts`.
 * - Felder einer anderen Art sind `unknown_field`; Regeln des Modells (Bedingungen, Muster der Zahlen,
 *   Normalisierung, Teilpunkte) prüft `readQuiz`, ihr Pfad zeigt auf die Aufgabe unter `/content/items`.
 * - Lernziele, Schwierigkeitsgrad und Pool (Ticket 32, `quiz-pool.ts`) sowie die Zeitgrenze (`quiz-time.ts`) stehen
 *   nur im Inhalt, nie im Modell: Sie ändern weder Bewertung noch Schlüssel.
 */
import * as v from 'valibot';
import { type Quiz } from '../quiz-model';
import { type Refusal } from '../reasons';
export declare const QUIZ_TASK_KINDS: readonly ["single", "multiple", "true_false", "short_text", "number", "free_text", "matching", "ordering", "cloze", "hotspot"];
type QuizTaskKind = (typeof QUIZ_TASK_KINDS)[number];
export declare const quizContentSchema: v.StrictObjectSchema<{
    /** Zeitgrenze je Selbsttest (Ticket 32). */
    readonly timeLimit: v.OptionalSchema<v.StrictObjectSchema<{
        readonly minutes: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 240, undefined>]>;
        readonly extendMinutes: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 240, undefined>]>, undefined>;
    }, undefined>, undefined>;
    readonly objectives: v.OptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        label: string;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        label: string;
    }[], 20, undefined>]>, undefined>;
    readonly pool: v.OptionalSchema<v.StrictObjectSchema<{
        readonly objectives: v.OptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 20, undefined>]>, undefined>;
        readonly difficulties: v.OptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.PicklistSchema<readonly ["basic", "intermediate", "advanced"], undefined>, undefined>, v.MinLengthAction<("basic" | "intermediate" | "advanced")[], 1, undefined>, v.MaxLengthAction<("basic" | "intermediate" | "advanced")[], 3, undefined>]>, undefined>;
        readonly draw: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 50, undefined>]>, undefined>;
        readonly shuffle: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
    }, undefined>, undefined>;
    readonly type: v.LiteralSchema<"quiz", undefined>;
    readonly title: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly quizId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly version: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>, undefined>;
    readonly goal: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly passPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
    readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly objective: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly difficulty: v.OptionalSchema<v.PicklistSchema<readonly ["basic", "intermediate", "advanced"], undefined>, undefined>;
        readonly prompts: v.OptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly match: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
            label: string;
            match: string;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
            label: string;
            match: string;
        }[], 50, undefined>]>, undefined>;
        readonly text: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly gaps: v.OptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly accepted: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 20, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
            accepted: string[];
        }[], 1, undefined>, v.MaxLengthAction<{
            id: string;
            accepted: string[];
        }[], 20, undefined>]>, undefined>;
        readonly image: v.OptionalSchema<v.StrictObjectSchema<{
            readonly path: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 500, undefined>, v.CheckAction<string, undefined>]>;
            readonly alt: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
        readonly regions: v.OptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
            readonly x: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly y: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly width: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly height: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
            label: string;
            x: number;
            y: number;
            width: number;
            height: number;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
            label: string;
            x: number;
            y: number;
            width: number;
            height: number;
        }[], 50, undefined>]>, undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly kind: v.OptionalSchema<v.PicklistSchema<readonly ["single", "multiple", "true_false", "short_text", "number", "free_text", "matching", "ordering", "cloze", "hotspot"], undefined>, undefined>;
        readonly question: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        readonly options: v.OptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
            label: string;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
            label: string;
        }[], 50, undefined>]>, undefined>;
        readonly correct: v.OptionalSchema<v.UnionSchema<[v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 50, undefined>]>, v.BooleanSchema<undefined>], undefined>, undefined>;
        readonly partial: v.OptionalSchema<v.UnknownSchema, undefined>;
        readonly accepted: v.OptionalSchema<v.UnknownSchema, undefined>;
        readonly normalize: v.OptionalSchema<v.UnknownSchema, undefined>;
        readonly value: v.OptionalSchema<v.UnknownSchema, undefined>;
        readonly tolerance: v.OptionalSchema<v.UnknownSchema, undefined>;
        readonly units: v.OptionalSchema<v.UnknownSchema, undefined>;
        readonly unitRequired: v.OptionalSchema<v.UnknownSchema, undefined>;
        readonly decimalSeparator: v.OptionalSchema<v.UnknownSchema, undefined>;
        readonly hint: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        readonly explanation: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Ein Beleg als Text, etwa Datei und Abschnitt; er gewährt keinen Zugriff (sicherheit.md). */
        readonly evidence: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly when: v.OptionalSchema<v.UnknownSchema, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        objective?: string | undefined;
        difficulty?: "basic" | "intermediate" | "advanced" | undefined;
        prompts?: {
            id: string;
            label: string;
            match: string;
        }[] | undefined;
        text?: string | undefined;
        gaps?: {
            id: string;
            accepted: string[];
        }[] | undefined;
        image?: {
            path: string;
            alt: string;
        } | undefined;
        regions?: {
            id: string;
            label: string;
            x: number;
            y: number;
            width: number;
            height: number;
        }[] | undefined;
        id: string;
        kind?: "number" | "single" | "multiple" | "true_false" | "short_text" | "free_text" | "matching" | "ordering" | "cloze" | "hotspot" | undefined;
        question: string;
        points?: number | undefined;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        correct?: boolean | string[] | undefined;
        partial?: unknown;
        accepted?: unknown;
        normalize?: unknown;
        value?: unknown;
        tolerance?: unknown;
        units?: unknown;
        unitRequired?: unknown;
        decimalSeparator?: unknown;
        hint?: string | undefined;
        hintPenaltyPercent?: number | undefined;
        explanation?: string | undefined;
        evidence?: string | undefined;
        when?: unknown;
    }[], 1, undefined>, v.MaxLengthAction<{
        objective?: string | undefined;
        difficulty?: "basic" | "intermediate" | "advanced" | undefined;
        prompts?: {
            id: string;
            label: string;
            match: string;
        }[] | undefined;
        text?: string | undefined;
        gaps?: {
            id: string;
            accepted: string[];
        }[] | undefined;
        image?: {
            path: string;
            alt: string;
        } | undefined;
        regions?: {
            id: string;
            label: string;
            x: number;
            y: number;
            width: number;
            height: number;
        }[] | undefined;
        id: string;
        kind?: "number" | "single" | "multiple" | "true_false" | "short_text" | "free_text" | "matching" | "ordering" | "cloze" | "hotspot" | undefined;
        question: string;
        points?: number | undefined;
        options?: {
            id: string;
            label: string;
        }[] | undefined;
        correct?: boolean | string[] | undefined;
        partial?: unknown;
        accepted?: unknown;
        normalize?: unknown;
        value?: unknown;
        tolerance?: unknown;
        units?: unknown;
        unitRequired?: unknown;
        decimalSeparator?: unknown;
        hint?: string | undefined;
        hintPenaltyPercent?: number | undefined;
        explanation?: string | undefined;
        evidence?: string | undefined;
        when?: unknown;
    }[], 50, undefined>]>;
}, undefined>;
export type QuizContent = v.InferOutput<typeof quizContentSchema>;
export type QuizItem = QuizContent['items'][number];
/** Die Art einer Aufgabe: angegeben oder aus `correct` abgeleitet; `undefined`, wenn beides fehlt. */
export declare function kindOf(item: QuizItem): QuizTaskKind | undefined;
/** Die fachlichen Regeln des Inhalts; Pfad ab `/content`. */
export declare function quizContentProblem(content: QuizContent): Refusal<'invalid_input'> | undefined;
/** Das geprüfte Modell aus 27 zu einem Inhalt; `undefined`, wenn der Inhalt die Regeln verletzt. */
export declare function quizModelOf(content: QuizContent): Quiz | undefined;
export {};
