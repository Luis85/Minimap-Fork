// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Prüfung und Designregeln der Stilauswahl (agent-driven-interactions/48, E9, gestaltung-c4.md): Farben der drei
 * Farbwelten, Kontrast mit genanntem Messumfang, Abweichungen eines Entwurfs von seiner Grundrichtung mit den
 * betroffenen Flächen der Beispieldaten und die Zeilen des DESIGN.md-Entwurfs. Rein, ohne Dateisystem; geschrieben
 * wird nur nach Vorschau und Bestätigung (`main/interaction-frame/style-rules.ts`).
 *
 * Der Entwurf nennt nur benannte Werte als Katalogwörter, die eigenen Farbwerte der App und fremden Text (Thema,
 * Richtung, Kommentar) als eine Zeile (`plainLine`). Er nennt keine Schriftdateien, keine Schriftnamen, keine
 * Adressen und keine Freigaben der Frage: Er überträgt keine fremden Rechte.
 */
import type { DiffView } from '../../git/diff-lines';
import type { Interaction } from '../interaction';
import { type StyleAnswer, type StyleFrame, type StyleLook, type StyleProperty, type StyleTarget } from './style';
/** Die Farben je Farbwelt, wie `--style-<palette>-*` in `tokens.css` (ein Test hält beide gleich). */
export declare const STYLE_COLORS: {
    readonly ink: {
        readonly ground: "#202435";
        readonly text: "#f3f5ff";
        readonly accent: "#bbb5ff";
    };
    readonly paper: {
        readonly ground: "#f6f0df";
        readonly text: "#30271c";
        readonly accent: "#93341b";
    };
    readonly mint: {
        readonly ground: "#d4f5e1";
        readonly text: "#072e2c";
        readonly accent: "#116655";
    };
};
/** Die Grenze für normalen Text (WCAG 2.2, 1.4.3). */
export declare const CONTRAST_MIN = 4.5;
/** Die gemessenen Farbpaare: Text und Akzent je auf dem Grund der Farbwelt. */
export declare const CONTRAST_PAIRS: readonly ["text", "accent"];
type ContrastPair = (typeof CONTRAST_PAIRS)[number];
/** Ein gemessenes Paar: Verhältnis auf zwei Stellen und ob es die Grenze erreicht. */
export interface PairContrast {
    pair: ContrastPair;
    ratio: number;
    passes: boolean;
}
/** Das Kontrastverhältnis zweier Farben `#rrggbb`, auf zwei Stellen gerundet. */
export declare function contrastRatio(one: string, two: string): number;
/** Der Kontrast einer Farbwelt: genau die Paare aus `CONTRAST_PAIRS`, sonst nichts. */
export declare function paletteContrast(palette: StyleLook['palette']): PairContrast[];
/** Eine Abweichung von der Grundrichtung: Eigenschaft, Wert vorher und nachher, betroffene Flächen. */
interface StyleChange {
    property: StyleProperty;
    from: string;
    to: string;
    areas: readonly StyleTarget[];
}
/** Die Abweichungen eines Entwurfs von seiner Basis, in der Reihenfolge der Bedienung. */
export declare function styleChanges(base: StyleLook, look: StyleLook): StyleChange[];
/** Alle Flächen, die die Abweichungen zusammen betreffen, ohne Wiederholung. */
export declare const affectedAreas: (changes: readonly StyleChange[]) => StyleTarget[];
/** Die Wörter des Entwurfs aus dem Katalog; die App schreibt sie, nie der Agent. */
export interface StyleRuleWords {
    heading(subject: string): string;
    direction: string;
    properties: Record<StyleProperty, string>;
    values: {
        [P in StyleProperty]: Record<StyleLook[P], string>;
    };
    targets: Record<StyleTarget, string>;
    locked(value: string): string;
    colors: string;
    color: Record<'ground' | 'text' | 'accent', string>;
    changes(label: string): string;
    change(name: string, from: string, to: string, areas: string): string;
    unchanged: string;
    comment(target: string): string;
}
/**
 * Die Zeilen des DESIGN.md-Entwurfs zu einer Auswahl: Thema als Überschrift, Richtung, die vier Eigenschaften mit
 * Fixierung, die Farben der Farbwelt, die Abweichungen von der Grundrichtung und der Kommentar mit Bezug.
 */
export declare function styleRuleLines(frame: StyleFrame, answer: StyleAnswer, words: StyleRuleWords): string[];
/** Die Datei der Designregeln, im Projekt relativ zum Arbeitsordner, im Studio im neuen Ordner des Prototyps. */
export declare const DESIGN_FILE = "DESIGN.md";
/** Die Ziele der Übergabe: ins Projekt über die geprüfte Übernahme (Ticket 38), ins Studio als neuer Prototyp. */
export declare const STYLE_RULE_TARGETS: readonly ["project", "studio"];
export type StyleRuleTarget = (typeof STYLE_RULE_TARGETS)[number];
/** Die Vorschau der Übergabe ins Studio: Ort der neuen Ablage und der Diff zur neuen Datei. */
export interface StudioRulesPreview {
    path: string;
    diff: DiffView;
}
/**
 * Inhalt und gesendete Antwort einer Stilauswahl in der gezeigten Fassung `version`; `undefined`, wenn die Frage
 * keine Stilauswahl ist, `null`, wenn diese Fassung nicht beantwortet ist. Nie ein Entwurf im Rahmen.
 */
export declare function sentStyleOf(interaction: Interaction, version: number): {
    frame: StyleFrame;
    answer: StyleAnswer;
} | null | undefined;
export {};
