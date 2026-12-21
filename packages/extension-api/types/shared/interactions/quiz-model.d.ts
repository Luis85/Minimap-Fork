// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Versionierte Quizaufgaben (fuehrung.md, Quiz; E2). Ein Quiz trägt seine ID,
 * eine Fassung ab 1 und Aufgaben mit stabilen IDs: Einzelwahl, Wahr/Falsch,
 * Mehrfachwahl, Kurztext, Zahl mit Einheit und Toleranz sowie manuell
 * bewerteter Freitext; dazu (Ticket 39) Zuordnung, Reihenfolge, Lückentext und
 * Bildmarkierung. Texte (Frage, Beschriftung, Erklärung) fallen beim Lesen
 * weg; für die Bewertung zählen nur IDs, Lösung, Punkte und Regeln.
 *
 * Alles, was eine Bewertung verändert, steht vorab in der Aufgabe: ganze
 * Punkte, Teilpunkte nur mit Gewichtung, Abzug, Rundung und Grenzen,
 * Normalisierung von Kurztext mit Sprache, Dezimaltrennzeichen und Einheiten.
 * Zahlen der Lösung sind Dezimaltext, nie Gleitkomma. Ein neuer Schlüssel ist
 * eine neue Fassung; ein Versuch bleibt an seine gebunden (quiz-scoring.ts).
 *
 * Eine Bedingung `when` nennt wie im Grilling eine Aufgabe und die Option, die
 * dort gewählt sein muss; Wahr/Falsch hat die Optionen `true` und `false`.
 */
import * as v from 'valibot';
import { type QuestionModel } from './question-model';
import { type Refusal } from './reasons';
declare const quizSchema: v.ObjectSchema<{
    readonly quizId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly passPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
    readonly tasks: v.SchemaWithPipe<readonly [v.ArraySchema<v.VariantSchema<"kind", [v.SchemaWithPipe<readonly [v.ObjectSchema<{
        readonly kind: v.LiteralSchema<"single", undefined>;
        readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
        }[], 50, undefined>, v.CheckAction<{
            id: string;
        }[], undefined>]>;
        readonly correct: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, 0>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.CheckAction<{
        kind: "single";
        options: {
            id: string;
        }[];
        correct: string;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    }, undefined>]>, v.ObjectSchema<{
        readonly kind: v.LiteralSchema<"true_false", undefined>;
        readonly correct: v.BooleanSchema<undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, 0>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.SchemaWithPipe<readonly [v.ObjectSchema<{
        readonly kind: v.LiteralSchema<"multiple", undefined>;
        readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
        }[], 50, undefined>, v.CheckAction<{
            id: string;
        }[], undefined>]>;
        readonly correct: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.CheckAction<string[], undefined>]>;
        readonly partial: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StrictObjectSchema<{
            readonly perCorrect: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly perWrong: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly rounding: v.PicklistSchema<readonly ["down", "half_up", "up"], undefined>;
            readonly minPercent: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly maxPercent: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        }, undefined>, v.CheckAction<{
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        }, undefined>]>, undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, 0>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.CheckAction<{
        kind: "multiple";
        options: {
            id: string;
        }[];
        correct: string[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    }, undefined>]>, v.ObjectSchema<{
        readonly kind: v.LiteralSchema<"short_text", undefined>;
        readonly accepted: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 20, undefined>]>;
        readonly normalize: v.StrictObjectSchema<{
            readonly locale: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>]>;
            readonly case: v.PicklistSchema<["ignore", "exact"], undefined>;
            readonly whitespace: v.PicklistSchema<["collapse", "exact"], undefined>;
            readonly diacritics: v.PicklistSchema<["ignore", "exact"], undefined>;
        }, undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, 0>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly kind: v.LiteralSchema<"number", undefined>;
        readonly value: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly tolerance: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        /** Erlaubte Schreibweisen der Einheit, genau so verglichen. */
        readonly units: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 10, undefined>]>;
        readonly unitRequired: v.BooleanSchema<undefined>;
        readonly decimalSeparator: v.PicklistSchema<readonly ["point", "comma", "either"], undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, 0>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly kind: v.LiteralSchema<"free_text", undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, 0>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.SchemaWithPipe<readonly [v.ObjectSchema<{
        readonly kind: v.LiteralSchema<"matching", undefined>;
        readonly prompts: v.SchemaWithPipe<readonly [v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly match: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
            match: string;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
            match: string;
        }[], 50, undefined>, v.CheckAction<{
            id: string;
            match: string;
        }[], undefined>]>;
        readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
        }[], 50, undefined>, v.CheckAction<{
            id: string;
        }[], undefined>]>;
        readonly partial: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StrictObjectSchema<{
            readonly perCorrect: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly perWrong: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly rounding: v.PicklistSchema<readonly ["down", "half_up", "up"], undefined>;
            readonly minPercent: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly maxPercent: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        }, undefined>, v.CheckAction<{
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        }, undefined>]>, undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, 0>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.CheckAction<{
        kind: "matching";
        prompts: {
            id: string;
            match: string;
        }[];
        options: {
            id: string;
        }[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    }, undefined>]>, v.SchemaWithPipe<readonly [v.ObjectSchema<{
        readonly kind: v.LiteralSchema<"ordering", undefined>;
        readonly items: v.SchemaWithPipe<readonly [v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
        }[], 50, undefined>, v.CheckAction<{
            id: string;
        }[], undefined>]>;
        readonly correct: v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly partial: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StrictObjectSchema<{
            readonly perCorrect: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly perWrong: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly rounding: v.PicklistSchema<readonly ["down", "half_up", "up"], undefined>;
            readonly minPercent: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly maxPercent: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        }, undefined>, v.CheckAction<{
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        }, undefined>]>, undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, 0>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.CheckAction<{
        kind: "ordering";
        items: {
            id: string;
        }[];
        correct: string[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    }, undefined>]>, v.ObjectSchema<{
        readonly kind: v.LiteralSchema<"cloze", undefined>;
        readonly gaps: v.SchemaWithPipe<readonly [v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly accepted: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.MaxLengthAction<string[], 20, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
            accepted: string[];
        }[], 1, undefined>, v.MaxLengthAction<{
            id: string;
            accepted: string[];
        }[], 20, undefined>, v.CheckAction<{
            id: string;
            accepted: string[];
        }[], undefined>]>;
        readonly normalize: v.StrictObjectSchema<{
            readonly locale: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>]>;
            readonly case: v.PicklistSchema<["ignore", "exact"], undefined>;
            readonly whitespace: v.PicklistSchema<["collapse", "exact"], undefined>;
            readonly diacritics: v.PicklistSchema<["ignore", "exact"], undefined>;
        }, undefined>;
        readonly partial: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StrictObjectSchema<{
            readonly perCorrect: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly perWrong: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly rounding: v.PicklistSchema<readonly ["down", "half_up", "up"], undefined>;
            readonly minPercent: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly maxPercent: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        }, undefined>, v.CheckAction<{
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        }, undefined>]>, undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, 0>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.SchemaWithPipe<readonly [v.ObjectSchema<{
        readonly kind: v.LiteralSchema<"hotspot", undefined>;
        readonly regions: v.SchemaWithPipe<readonly [v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
        }[], 50, undefined>, v.CheckAction<{
            id: string;
        }[], undefined>]>;
        readonly correct: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MinLengthAction<string[], 1, undefined>, v.CheckAction<string[], undefined>]>;
        readonly partial: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StrictObjectSchema<{
            readonly perCorrect: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly perWrong: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly rounding: v.PicklistSchema<readonly ["down", "half_up", "up"], undefined>;
            readonly minPercent: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
            readonly maxPercent: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        }, undefined>, v.CheckAction<{
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        }, undefined>]>, undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>;
        readonly hintPenaltyPercent: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, number, undefined>, v.MaxValueAction<number, number, undefined>]>, 0>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.CheckAction<{
        kind: "hotspot";
        regions: {
            id: string;
        }[];
        correct: string[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    }, undefined>]>], undefined>, undefined>, v.MaxLengthAction<({
        kind: "single";
        options: {
            id: string;
        }[];
        correct: string;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "multiple";
        options: {
            id: string;
        }[];
        correct: string[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "matching";
        prompts: {
            id: string;
            match: string;
        }[];
        options: {
            id: string;
        }[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "ordering";
        items: {
            id: string;
        }[];
        correct: string[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "hotspot";
        regions: {
            id: string;
        }[];
        correct: string[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "true_false";
        correct: boolean;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "short_text";
        accepted: string[];
        normalize: {
            locale: string;
            case: "ignore" | "exact";
            whitespace: "exact" | "collapse";
            diacritics: "ignore" | "exact";
        };
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "number";
        value: string;
        tolerance: string;
        units: string[];
        unitRequired: boolean;
        decimalSeparator: "point" | "comma" | "either";
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "free_text";
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "cloze";
        gaps: {
            id: string;
            accepted: string[];
        }[];
        normalize: {
            locale: string;
            case: "ignore" | "exact";
            whitespace: "exact" | "collapse";
            diacritics: "ignore" | "exact";
        };
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    })[], 200, undefined>, v.CheckAction<({
        kind: "single";
        options: {
            id: string;
        }[];
        correct: string;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "multiple";
        options: {
            id: string;
        }[];
        correct: string[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "matching";
        prompts: {
            id: string;
            match: string;
        }[];
        options: {
            id: string;
        }[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "ordering";
        items: {
            id: string;
        }[];
        correct: string[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "hotspot";
        regions: {
            id: string;
        }[];
        correct: string[];
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "true_false";
        correct: boolean;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "short_text";
        accepted: string[];
        normalize: {
            locale: string;
            case: "ignore" | "exact";
            whitespace: "exact" | "collapse";
            diacritics: "ignore" | "exact";
        };
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "number";
        value: string;
        tolerance: string;
        units: string[];
        unitRequired: boolean;
        decimalSeparator: "point" | "comma" | "either";
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "free_text";
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    } | {
        kind: "cloze";
        gaps: {
            id: string;
            accepted: string[];
        }[];
        normalize: {
            locale: string;
            case: "ignore" | "exact";
            whitespace: "exact" | "collapse";
            diacritics: "ignore" | "exact";
        };
        partial?: {
            perCorrect: number;
            perWrong: number;
            rounding: "down" | "half_up" | "up";
            minPercent: number;
            maxPercent: number;
        } | undefined;
        id: string;
        points: number;
        hintPenaltyPercent: number;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    })[], undefined>]>;
}, undefined>;
export type Quiz = v.InferOutput<typeof quizSchema>;
export type QuizTask = Quiz['tasks'][number];
export type TaskOf<K extends QuizTask['kind']> = Extract<QuizTask, {
    kind: K;
}>;
/**
 * Die Aufgaben als Fragemodell für die Pfade (26). Optionen tragen nur
 * Einzelwahl und Wahr/Falsch; eine Bedingung auf eine andere Aufgabe hat kein
 * Ziel und wird beim Lesen abgewiesen.
 */
export declare function pathModelOf(quiz: Quiz): QuestionModel;
/**
 * Nur die Form eines Quiz aus fremden Daten, ohne Prüfung der Bedingungen: für die Veröffentlichungsprüfung
 * (Ticket 12), die Kreise und fehlende Ziele als Befunde meldet statt als ersten Abweis.
 */
export declare function readQuizForm(raw: unknown): {
    quiz: Quiz;
} | Refusal<'invalid_input'>;
/** Ein Quiz aus fremden Daten; Bedingungen ohne Ziel oder im Kreis sind `invalid_input` mit Pfad. */
export declare function readQuiz(raw: unknown): {
    quiz: Quiz;
} | Refusal<'invalid_input'>;
export {};
