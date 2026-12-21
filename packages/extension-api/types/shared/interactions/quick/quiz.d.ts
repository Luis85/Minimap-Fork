// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Inhaltstyp `quiz` (agent-driven-interactions/28; fuehrung.md, Quiz; vertrag.md, Erweiterung): Lernmodus und
 * Selbsttest mit lokaler Auswertung im App-Rahmen (Q89). Ein Quiz ist informativ: Üben, Prüfen und Wiederholen
 * erzeugen kein Ereignis, der Baustein hat keine Antwort. Teilen eines Versuchs (`quiz_result`) folgt mit 29.
 *
 * Der Rahmen bekommt die Aufgaben ohne Lösung (`QuizFrame`); Lösung, Erklärung und Beleg gibt erst der Lauf im
 * Hauptprozess nach der passenden Aktion frei (`quiz-run.ts`). Der lokale Schlüssel ist kein Sicherheitsmerkmal.
 */
import * as v from 'valibot';
import { type QuizContent } from './quiz-content';
import type { QuickType } from './quick-type';
/** Was der Rahmen zu einem Quiz zeigt: Lernziel, Grenze und die Aufgaben ohne Lösung. */
export declare const quizFrameSchema: v.ObjectSchema<{
    readonly goal: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly passPercent: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 100, undefined>]>, undefined>;
    readonly tasks: v.ArraySchema<v.ObjectSchema<{
        readonly prompts: v.ExactOptionalSchema<v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, undefined>;
        readonly segments: v.ExactOptionalSchema<v.ArraySchema<v.UnionSchema<[v.ObjectSchema<{
            readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>]>;
        }, undefined>, v.ObjectSchema<{
            readonly gap: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>], undefined>, undefined>, undefined>;
        readonly image: v.ExactOptionalSchema<v.ObjectSchema<{
            readonly path: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>]>;
            readonly alt: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
        readonly regions: v.ExactOptionalSchema<v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly x: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 1000, undefined>]>;
            readonly y: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 1000, undefined>]>;
            readonly width: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 1000, undefined>]>;
            readonly height: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>, v.MaxValueAction<number, 1000, undefined>]>;
        }, undefined>, undefined>, undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly kind: v.PicklistSchema<readonly ["single", "multiple", "true_false", "short_text", "number", "free_text", "matching", "ordering", "cloze", "hotspot"], undefined>;
        readonly question: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        /** Ganze Punkte der Aufgabe. */
        readonly points: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>]>;
        readonly options: v.ExactOptionalSchema<v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, undefined>;
        /** Erlaubte Einheiten einer Zahl; die erste steht am Feld. */
        readonly units: v.ExactOptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>, undefined>;
        /** Ob es einen Hinweis gibt; sein Text kommt erst mit der Aktion „Hinweis“. */
        readonly hint: v.BooleanSchema<undefined>;
        /** Lernziel und Schwierigkeitsgrad der Aufgabe (Ticket 32). */
        readonly objective: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly difficulty: v.ExactOptionalSchema<v.PicklistSchema<readonly ["basic", "intermediate", "advanced"], undefined>, undefined>;
    }, undefined>, undefined>;
    /** Die Lernziele mit Beschriftung (Ticket 32). */
    readonly objectives: v.ExactOptionalSchema<v.ArraySchema<v.ObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, undefined>;
    /** Gezogene Gruppen je Versuch, Gruppen und Aufgaben im Pool (Ticket 32); fehlt ohne Pool. */
    readonly pool: v.ExactOptionalSchema<v.ObjectSchema<{
        readonly draw: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>]>;
        readonly groups: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>]>;
        readonly tasks: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>]>;
    }, undefined>, undefined>;
    /** Die Zeitgrenze je Selbsttest in Minuten (Ticket 32). */
    readonly timeLimit: v.ExactOptionalSchema<v.ObjectSchema<{
        readonly minutes: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>]>;
        readonly extendMinutes: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 0, undefined>]>;
    }, undefined>, undefined>;
}, undefined>;
export type QuizFrame = v.InferOutput<typeof quizFrameSchema>;
export type QuizFrameTask = QuizFrame['tasks'][number];
/** Die Aufgaben ohne Lösung, Erklärung, Beleg und Hinweistext. */
export declare function quizFrameOf(content: QuizContent): QuizFrame;
export declare const quizType: QuickType<'quiz', QuizContent>;
