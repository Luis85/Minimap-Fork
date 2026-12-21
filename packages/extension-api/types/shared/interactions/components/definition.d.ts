// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Die deklarative Definition einer eigenen Komponente (agent-driven-interactions/59; E12, komponenten.md
 * „Wiederverwenden und erweitern“): ID, unveränderliche Version, Titel und höchstens 20 Felder der Arten text, notes,
 * number, choice und many. Rein, ohne Dateisystem.
 *
 * Die Form prüft Valibot streng: Jedes fremde Feld ist `unknown_field`, also auch eingebettete Rechte
 * (`permissions`), Antworten oder Vorbelegungen (`value`, `answers`), Ausdrücke und Skripte; eine fremde Feldart
 * (`script`) ist `allowed_value`. Was das Schema der Werkzeugliste nicht ausdrückt, prüft `readDefinition` danach:
 * doppelte Feld- und Options-IDs (`unique_ids`) und IDs, die jedes Objekt schon erbt (`invalid_value`). Jede
 * Ablehnung nennt Feldpfad und Regel, nie den gesendeten Wert.
 *
 * Eine Definition wird nie über create_interaction ausgeführt und ersetzt keinen Kurztyp: Sie lebt in ihrem eigenen
 * Namensraum (`componentId`) und trägt nur Daten.
 */
import * as v from 'valibot';
import { type Refusal } from '../reasons';
/** Grenzen einer Definition (komponenten.md): Felder, Optionen je Auswahl, Länge der Anzeigenamen. */
export declare const COMPONENT_LIMITS: {
    readonly fields: 20;
    readonly options: 20;
    readonly minOptions: 2;
    readonly label: 120;
    readonly idLength: 48;
};
/**
 * Eine ID der Definition, eines Felds oder einer Option; kein geerbtes Glied (sonst läse `values[id]` es) und nicht
 * `prototype` (wie im Baukasten).
 */
export declare const componentPartId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>]>;
/** Die Form einer Definition; auch das Eingabeschema von define_component in der Werkzeugliste. */
export declare const componentDefinitionSchema: v.StrictObjectSchema<{
    readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly title: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly fields: v.SchemaWithPipe<readonly [v.ArraySchema<v.VariantSchema<"kind", [v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly kind: v.PicklistSchema<["text", "notes", "number"], undefined>;
        readonly optional: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
    }, undefined>, v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        readonly kind: v.PicklistSchema<["choice", "many"], undefined>;
        readonly options: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
            readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>]>;
            readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        }, undefined>, undefined>, v.MinLengthAction<{
            id: string;
            label: string;
        }[], 2, undefined>, v.MaxLengthAction<{
            id: string;
            label: string;
        }[], 20, undefined>]>;
        readonly optional: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
    }, undefined>], undefined>, undefined>, v.MinLengthAction<({
        id: string;
        label: string;
        kind: "number" | "text" | "notes";
        optional?: boolean | undefined;
    } | {
        id: string;
        label: string;
        kind: "choice" | "many";
        options: {
            id: string;
            label: string;
        }[];
        optional?: boolean | undefined;
    })[], 1, undefined>, v.MaxLengthAction<({
        id: string;
        label: string;
        kind: "number" | "text" | "notes";
        optional?: boolean | undefined;
    } | {
        id: string;
        label: string;
        kind: "choice" | "many";
        options: {
            id: string;
            label: string;
        }[];
        optional?: boolean | undefined;
    })[], 20, undefined>]>;
}, undefined>;
export type ComponentDefinition = v.InferOutput<typeof componentDefinitionSchema>;
export type ComponentField = ComponentDefinition['fields'][number];
/**
 * Liest eine Definition: Form, doppelte IDs, feste Form. `base` ist der Pfad der Definition in der Eingabe
 * (`/definition` bei define_component), damit der Fehler auf das Feld des Aufrufs zeigt.
 */
export declare function readDefinition(raw: unknown, base?: string): {
    definition: ComponentDefinition;
} | Refusal<'invalid_input'>;
