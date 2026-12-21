// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Teilersetzungen über Abschnitts-IDs (agent-driven-interactions/17, Q19, Q91): `update_interaction` nimmt statt
 * eines ganzen `content` eine Liste `sections` an. Ein Abschnitt ist jedes Objekt im Inhalt mit einer eindeutigen
 * `id` (ein Blatt, ein Schritt, eine Option, ein Datenknoten); er wird als Ganzes ersetzt und behält seine ID.
 * Das Ergebnis ist eine vollständige neue Fassung und durchläuft dieselbe Prüfung wie ein ganzer Inhalt.
 *
 * Abgewiesen mit `invalid_input` an `/sections/<n>/sectionId` und Regel `known_section`: eine ID, die im Inhalt
 * fehlt oder mehrfach vorkommt; an `/sections/<n>/content/id` (`invalid_value`), wenn der Ersatz eine andere ID
 * nennt; `unique_ids`, wenn eine Liste denselben Abschnitt zweimal ersetzt.
 */
import * as v from 'valibot';
import { type Refusal } from './reasons';
export declare const sectionsSchema: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
    readonly sectionId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    readonly content: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
}, undefined>, undefined>, v.MinLengthAction<{
    sectionId: string;
    content: {
        [x: string]: unknown;
    };
}[], 1, undefined>, v.MaxLengthAction<{
    sectionId: string;
    content: {
        [x: string]: unknown;
    };
}[], 20, undefined>]>;
export type SectionReplacement = v.InferOutput<typeof sectionsSchema>[number];
/** Ob `id` genau einen Abschnitt im Inhalt nennt (Markierungen, Ticket 18): dieselbe Adressierung wie beim Ersetzen. */
export declare const hasSection: (content: unknown, id: string) => boolean;
/**
 * Wendet die Ersetzungen der Reihe nach auf den Inhalt der gezeigten Fassung an. Geprüft wird hier nur die
 * Adressierung; Form und Fachregeln des Ergebnisses prüft danach `readContent` wie bei einem ganzen Inhalt.
 */
export declare function applySections(content: Record<string, unknown>, sections: readonly SectionReplacement[]): {
    content: Record<string, unknown>;
} | Refusal<'invalid_input'>;
