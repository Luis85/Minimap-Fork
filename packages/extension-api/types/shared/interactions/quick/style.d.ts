// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Kurztyp `style`: Stilrichtungen vergleichen und kombinieren (agent-driven-interactions/47, E9, gestaltung-c4.md).
 * Der Agent nennt ein Thema und mindestens zwei Richtungen mit stabiler ID, Beschriftung und je einem Wert für
 * Aufbau, Farbwelt, Schrift und Abstände. Die Werte stammen aus geschlossenen Mengen (`STYLE_VALUES`): Der
 * Baustein im App-Rahmen rendert dieselben lokalen Beispieldaten in jeder Richtung mit Minimap-Variablen; ein Wert
 * ist nur ein Schlüssel dafür, nie CSS, nie eine Klasse aus fremder Hand, nie ausgeführter Code. Abweichend von
 * `specs/mcp/quick.mjs` (dort freier Text) ist ein unbekannter Wert deshalb `allowed_value`.
 *
 * Die Antwort ist eine Stilpräferenz ohne Schreibrechte: gewählte Richtung, die vier Eigenschaften, welche davon
 * fixiert sind, worauf sich ein Kommentar bezieht und der optionale Kommentar. Der Entwurf steht im App-Rahmen als
 * Ganzes in `values` (`fitsValues`), denn ein Richtungswechsel ändert mehrere Eigenschaften auf einmal.
 */
import * as v from 'valibot';
import type { QuickType } from './quick-type';
/** Die Eigenschaften einer Richtung, in der Reihenfolge der Bedienung. */
export declare const STYLE_PROPERTIES: readonly ["layout", "palette", "typeface", "density"];
export type StyleProperty = (typeof STYLE_PROPERTIES)[number];
/** Die benannten Werte je Eigenschaft; der Baustein kennt für jeden genau eine Darstellung. */
export declare const STYLE_VALUES: {
    readonly layout: readonly ["dashboard", "editorial", "ledger"];
    readonly palette: readonly ["ink", "paper", "mint"];
    readonly typeface: readonly ["sans", "serif", "mono"];
    readonly density: readonly ["normal", "airy", "compact"];
};
export type StyleLook = {
    [P in StyleProperty]: (typeof STYLE_VALUES)[P][number];
};
/** Worauf sich ein Kommentar bezieht: eine Fläche der Beispieldaten. */
export declare const STYLE_TARGETS: readonly ["page", "heading", "chart", "figures"];
export type StyleTarget = (typeof STYLE_TARGETS)[number];
/** So lang darf ein Kommentar zur Auswahl höchstens sein. */
export declare const STYLE_COMMENT_MAX = 2000;
declare const styleContent: v.StrictObjectSchema<{
    readonly type: v.LiteralSchema<"style", undefined>;
    readonly subject: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly directions: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly layout: v.PicklistSchema<readonly ["dashboard", "editorial", "ledger"], undefined>;
        readonly palette: v.PicklistSchema<readonly ["ink", "paper", "mint"], undefined>;
        readonly typeface: v.PicklistSchema<readonly ["sans", "serif", "mono"], undefined>;
        readonly density: v.PicklistSchema<readonly ["normal", "airy", "compact"], undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        layout: "dashboard" | "editorial" | "ledger";
        palette: "ink" | "paper" | "mint";
        typeface: "sans" | "serif" | "mono";
        density: "compact" | "normal" | "airy";
        id: string;
        label: string;
    }[], 2, undefined>, v.MaxLengthAction<{
        layout: "dashboard" | "editorial" | "ledger";
        palette: "ink" | "paper" | "mint";
        typeface: "sans" | "serif" | "mono";
        density: "compact" | "normal" | "airy";
        id: string;
        label: string;
    }[], 50, undefined>]>;
}, undefined>;
type StyleContent = v.InferOutput<typeof styleContent>;
/** Was der Baustein zeigt: Thema und Richtungen, wie der Vertrag des Rahmens sie liest. */
export declare const styleFrameSchema: v.ObjectSchema<{
    readonly subject: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly directions: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly layout: v.PicklistSchema<readonly ["dashboard", "editorial", "ledger"], undefined>;
        readonly palette: v.PicklistSchema<readonly ["ink", "paper", "mint"], undefined>;
        readonly typeface: v.PicklistSchema<readonly ["sans", "serif", "mono"], undefined>;
        readonly density: v.PicklistSchema<readonly ["normal", "airy", "compact"], undefined>;
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly label: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    }, undefined>, undefined>, v.MinLengthAction<{
        layout: "dashboard" | "editorial" | "ledger";
        palette: "ink" | "paper" | "mint";
        typeface: "sans" | "serif" | "mono";
        density: "compact" | "normal" | "airy";
        id: string;
        label: string;
    }[], 2, undefined>, v.MaxLengthAction<{
        layout: "dashboard" | "editorial" | "ledger";
        palette: "ink" | "paper" | "mint";
        typeface: "sans" | "serif" | "mono";
        density: "compact" | "normal" | "airy";
        id: string;
        label: string;
    }[], 50, undefined>]>;
}, undefined>;
export type StyleFrame = v.InferOutput<typeof styleFrameSchema>;
export type StyleDirection = StyleFrame['directions'][number];
/** Die Antwort: Richtung, Eigenschaften, Fixierungen ohne Wiederholung, Bezug und optionaler Kommentar. */
declare const answerSchema: v.StrictObjectSchema<{
    readonly locked: v.SchemaWithPipe<readonly [v.ArraySchema<v.PicklistSchema<readonly ["layout", "palette", "typeface", "density"], undefined>, undefined>, v.MaxLengthAction<("layout" | "palette" | "typeface" | "density")[], 4, undefined>]>;
    readonly target: v.PicklistSchema<readonly ["page", "heading", "chart", "figures"], undefined>;
    readonly comment: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly layout: v.PicklistSchema<readonly ["dashboard", "editorial", "ledger"], undefined>;
    readonly palette: v.PicklistSchema<readonly ["ink", "paper", "mint"], undefined>;
    readonly typeface: v.PicklistSchema<readonly ["sans", "serif", "mono"], undefined>;
    readonly density: v.PicklistSchema<readonly ["normal", "airy", "compact"], undefined>;
    readonly directionId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
}, undefined>;
export type StyleAnswer = v.InferOutput<typeof answerSchema>;
/**
 * Die Nutzlast zu einem Entwurf im Rahmen; ein leerer Kommentar fällt weg. `undefined`, solange der Entwurf nicht
 * vollständig ist oder etwas nicht zum Inhalt passt. Dieselbe Prüfung im Hauptprozess und in der Oberfläche.
 */
export declare function stylePayloadOf(frame: StyleFrame, values: unknown): StyleAnswer | undefined;
export declare const styleType: QuickType<'style', StyleContent>;
export {};
