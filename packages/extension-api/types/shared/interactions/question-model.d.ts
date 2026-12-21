// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Fragemodell für Fragepfade (fuehrung.md, Grilling; Q20, E1). Jede Frage hat
 * eine stabile ID, ihre Optionen ebenso; eine Bedingung `when` nennt die ID
 * einer anderen Frage und die ID der Option, die dort gewählt sein muss
 * (`grilling.steps[].when` im Kurzformat). Texte der Fragen bleiben außen vor:
 * Für den Pfad zählen nur IDs, Pflicht und Empfehlung.
 *
 * Ob ein Ziel fehlt oder Bedingungen einen Kreis bilden, prüft das Schema
 * nicht; das meldet `resolveActive` als geschlossenen Grund je Frage.
 */
import * as v from 'valibot';
import { type Refusal } from './reasons';
declare const modelSchema: v.ObjectSchema<{
    readonly questions: v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.ObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.ObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
        }[], 1, undefined>, v.MaxLengthAction<{
            id: string;
        }[], 50, undefined>, v.CheckAction<{
            id: string;
        }[], undefined>]>;
        readonly required: v.OptionalSchema<v.BooleanSchema<undefined>, true>;
        readonly recommendation: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly when: v.OptionalSchema<v.StrictObjectSchema<{
            readonly step: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
            readonly equals: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>;
    }, undefined>, v.CheckAction<{
        id: string;
        options: {
            id: string;
        }[];
        required: boolean;
        recommendation?: string | undefined;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    }, undefined>]>, undefined>, v.MaxLengthAction<{
        id: string;
        options: {
            id: string;
        }[];
        required: boolean;
        recommendation?: string | undefined;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    }[], 200, undefined>, v.CheckAction<{
        id: string;
        options: {
            id: string;
        }[];
        required: boolean;
        recommendation?: string | undefined;
        when?: {
            step: string;
            equals: string;
        } | undefined;
    }[], undefined>]>;
}, undefined>;
export type QuestionModel = v.InferOutput<typeof modelSchema>;
export type Question = QuestionModel['questions'][number];
/** Ein Modell aus fremden Daten, etwa den Schritten eines Grillings; fremde Felder fallen weg. */
export declare function readQuestionModel(raw: unknown): {
    model: QuestionModel;
} | Refusal<'invalid_input'>;
type PathProblemReason = 
/** Die Bedingung nennt eine Frage, die das Modell nicht hat. */
'missing_question'
/** Die genannte Frage hat die verlangte Option nicht. */
 | 'missing_option'
/** Die Bedingungen bilden einen Kreis, auch über die Frage selbst. */
 | 'cycle';
type PathProblem = {
    questionId: string;
    reason: PathProblemReason;
};
/** Die aktiven Fragen in Modellreihenfolge und die Fehler im Pfad; eine leere Menge ist gültig. */
export interface ActiveSet {
    active: string[];
    problems: PathProblem[];
}
/** Die Option, die zu einer Frage gerade gewählt ist; Freitext ist keine Auswahl. */
type SelectionOf = (questionId: string) => string | undefined;
/** Wertet die Bedingungen über alle Ebenen aus; nie ein Wurf, Fehler stehen in `problems`. */
export declare function resolveActive(model: QuestionModel, selectionOf: SelectionOf): ActiveSet;
/** Die Vorfahren einer Frage über ihre Bedingungen mit der Option, die jeweils verlangt ist. */
export declare function prerequisitesOf(model: QuestionModel, questionId: string): Record<string, string>;
export {};
