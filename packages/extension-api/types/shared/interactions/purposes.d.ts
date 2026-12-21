// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Zweck, Wartemodus und Darstellungsstufe sind drei unabhängige Achsen
 * (vertrag.md, Erweiterung für geführte Entscheidungen; Q10): `purpose`
 * beschreibt die Nutzeraufgabe, `mode` das Warten des Agenten, `level` die
 * Darstellung. Jede Kombination ist gültig.
 *
 * Fehlt `purpose`, folgt er dem Inhaltstyp: Quiz und Bericht (auch die
 * C4-Architektur) haben ihren eigenen Zweck, jede andere Frage, darunter die
 * frühere v1-Auswahlfrage `choice`, gilt als `decision`. Ein unbekannter Wert
 * ist `unsupported`, ein Wert falscher Art `invalid_input`.
 */
import { type Refusal } from './reasons';
export declare const PURPOSES: readonly ["decision", "quiz", "report"];
export type Purpose = (typeof PURPOSES)[number];
/** blocking: der Agent wartet; non-blocking: er arbeitet weiter; informational: keine Antwort nötig. */
export declare const WAIT_MODES: readonly ["blocking", "non-blocking", "informational"];
export type WaitMode = (typeof WAIT_MODES)[number];
export declare const LEVELS: readonly ["quick", "compose", "custom"];
export type Level = (typeof LEVELS)[number];
interface Framing {
    purpose: Purpose;
    mode: WaitMode;
    level: Level;
}
/** Die drei Achsen, wie sie in der Eingabe stehen; jede darf fehlen. */
interface FramingInput {
    purpose?: unknown;
    mode?: unknown;
    level?: unknown;
}
/** Der Zweck einer Eingabe ohne `purpose`: aus dem Inhaltstyp, sonst `decision`. */
export declare const defaultPurpose: (contentType: string) => Purpose;
/** Zweck, Modus und Stufe mit ihren Vorgaben; ein unbekannter Wert wird abgelehnt. */
export declare function resolveFraming(input: FramingInput, contentType: string): Framing | Refusal<'invalid_input' | 'unsupported'>;
export {};
