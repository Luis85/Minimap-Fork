// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Kurztyp `component` (agent-driven-interactions/60; E12, komponenten.md „Mit neuen Daten verwenden“): eine mit
 * define_component gespeicherte Definition (Ticket 59), verwendet über ID und genaue Version mit einem neuen
 * Gegenstand. Minimap rendert sie ohne Zusatzcode als flachen Compose-Baum im App-Rahmen (Q89): text als einzeiliges,
 * notes als mehrzeiliges Textfeld, number als Zahl (`compose-number.ts`), choice als Auswahl, many als
 * Mehrfachauswahl, jeweils mit der Beschriftung der Definition.
 *
 * Der Agent sendet nur `{type, componentId, version, inputs: {subject}}`. Die Schicht vor dem Controller
 * (`main/interaction-mcp/component-uses.ts`) sucht die Definition im Bereich der Verbindung und legt sie als
 * `definition` in den gespeicherten Inhalt: So zeigt jede Verwendung genau die Fassung, mit der sie angelegt wurde,
 * auch nachdem eine neue Version gespeichert ist, und der Rahmen braucht keinen Zugriff auf die Bibliothek. Ein
 * Agent kann `definition` selbst nicht mitschicken (dort `unknown_field`).
 *
 * Die Antwort ist `{componentId, version, values}`: in `values` genau die Felder der Definition, deren Wert der Nutzer
 * gesetzt hat, Text getrimmt, Zahlen endlich (auch `0`), Auswahl als Options-ID. Ein leeres optionales Feld entfällt;
 * ein fehlendes Pflichtfeld sperrt das Senden. Entwürfe, fremde Werte und Rechte verlassen den Host nie.
 */
import * as v from 'valibot';
import { type ComponentDefinition } from '../components/definition';
import { type ComposeLeaf, type ComposeNode } from './compose-tree';
import type { QuickType } from './quick-type';
/** Was der Agent sendet: Komponente, Version und der Gegenstand dieser Verwendung. */
export declare const componentUseEntries: {
    type: v.LiteralSchema<"component", undefined>;
    componentId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>]>;
    version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    inputs: v.StrictObjectSchema<{
        readonly subject: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>;
};
/** Der gespeicherte Inhalt: der Aufruf des Agenten und die Definition, die der Host dazu fand. */
declare const componentContent: v.StrictObjectSchema<{
    readonly definition: v.StrictObjectSchema<{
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
    readonly type: v.LiteralSchema<"component", undefined>;
    readonly componentId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly inputs: v.StrictObjectSchema<{
        readonly subject: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>;
}, undefined>;
type ComponentContent = v.InferOutput<typeof componentContent>;
/** Was der Rahmen über dem Baum zeigt: welche Komponente in welcher Version, wie der Vertrag des Rahmens sie liest. */
export declare const componentFrameSchema: v.ObjectSchema<{
    readonly componentId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>]>;
    readonly version: v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 2147483647, undefined>]>;
    readonly title: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
}, undefined>;
export type ComponentFrame = v.InferOutput<typeof componentFrameSchema>;
/** Die Blätter einer Definition in ihrer Reihenfolge. */
export declare const componentLeaves: (definition: ComponentDefinition) => ComposeLeaf[];
/**
 * Die Werte der Antwort zu einem Entwurf (dieselbe Rechnung in Host, Rahmen und Vorschau): je Blatt mit Wert der
 * Wert, leere optionale entfallen; `undefined`, solange ein Pflichtfeld fehlt oder ein Wert nicht passt. Werte zu
 * anderen IDs im Entwurf bleiben liegen und gehen nie mit.
 */
export declare function componentValuesOf(nodes: readonly ComposeNode[], values: unknown): Record<string, unknown> | undefined;
export declare const componentType: QuickType<'component', ComponentContent>;
/** Die Nutzlast zu einem Entwurf, wie sie gesendet würde; `undefined`, solange er nicht reicht. */
export declare function componentPayloadOf(frame: ComponentFrame, nodes: readonly ComposeNode[], values: unknown): Record<string, unknown> | undefined;
export {};
