// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
import { type Refusal } from './reasons';
type Scalar = string | number | boolean | null;
interface Common {
    title?: string;
    description?: string;
    enum?: Scalar[];
    const?: Scalar;
}
export type AnswerSchema = (Common & {
    type: 'object';
    properties?: Record<string, AnswerSchema>;
    required?: string[];
    additionalProperties?: boolean;
}) | (Common & {
    type: 'array';
    items?: AnswerSchema;
    minItems?: number;
    maxItems?: number;
    uniqueItems?: boolean;
}) | (Common & {
    type: 'string';
    minLength?: number;
    maxLength?: number;
}) | (Common & {
    type: 'integer' | 'number';
    minimum?: number;
    maximum?: number;
}) | (Common & {
    type: 'boolean';
}) | (Common & {
    type?: undefined;
});
type Read = AnswerSchema | Refusal<'invalid_input' | 'unsupported' | 'limit_exceeded'>;
/** Das Nutzschema aus einer Eingabe; `base` ist der Pfad des Felds (etwa `/schema`). */
export declare function readAnswerSchema(raw: unknown, base?: string): Read;
type Problem = Refusal<'invalid_input'> | undefined;
/**
 * Prüft eine strukturierte Antwort gegen das Nutzschema; `undefined`, wenn sie
 * passt, sonst `invalid_input` mit dem Pfad in der Antwort (ohne ihren Inhalt).
 */
export declare function checkAnswer(schema: AnswerSchema, value: unknown, path?: string): Problem;
export {};
