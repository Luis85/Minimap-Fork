// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Kurztyp `report`: Befunde einer Revision mit Beleg oder benannter Lücke (agent-driven-interactions/30, E3,
 * fuehrung.md „Bericht“, specs/mcp/README.md „Prüfen“). Eingabe `title`, `revision` und `findings`; jeder Befund
 * nennt genau eins: eine Quelle (`source`, ein Pfad im Projekt, optional mit `:Zeile`) oder `unverified: true`.
 * Dazu optional Wirkung, Unsicherheit, nächster Schritt, Ausschnitt und die Revision des Belegs, und `checks`:
 * Anforderungen mit dem Test, der sie prüfen soll, und dessen Ergebnis.
 *
 * Ein Bericht ist informativ (purpose `report`, mode `informational`): Er hat keine Antwort, keinen offenen
 * Entscheidungsstatus und erhöht keinen Zähler. Der Baustein im Rahmen zeigt nur; Filter und gewählter Befund sind
 * Ansicht. Eine Quelle ist ein Verweis, keine Leseberechtigung (sicherheit.md): Ob die Datei in der Umgebung liegt,
 * prüft der Hauptprozess erst auf Nachfrage der Ansicht, gelesen wird nichts.
 *
 * Ein Test ohne Ergebnis lief nicht, eine Anforderung ohne Test ist ungeprüft; „bestanden“ geht nur mit genanntem
 * Test (Regel unten), damit ein fehlender Test nie als bestanden erscheint.
 *
 * Für den Vergleich zweier Stände und den Folgeauftrag (agent-driven-interactions/31): `rechecked` nennt Befunde eines
 * früheren Stands, die der Agent erneut geprüft und nicht mehr gefunden hat, optional mit der Prüfung dieses Stands,
 * die die Behebung belegen soll (`report-compare.ts` entscheidet, ob sie es tut). `ticket` ist der Pfad des Tickets,
 * in das ein Folgeauftrag aus gewählten Befunden gehen darf (Art `ticket` aus `document-target.ts`); geschrieben
 * wird erst nach Vorschau und Bestätigung des Nutzers.
 */
import * as v from 'valibot';
import type { QuickType } from './quick-type';
export declare const reportFindingSchema: v.StrictObjectSchema<{
    readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    /** Die Quelle: ein Pfad im Projekt, optional mit `:Zeile`; anderes bleibt als nicht prüfbar stehen. */
    readonly source: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    /** Eine Behauptung ohne Beleg; sie bleibt als ungeprüft sichtbar. */
    readonly unverified: v.ExactOptionalSchema<v.LiteralSchema<true, undefined>, undefined>;
    /** Die Revision, in der der Beleg gilt; fehlt sie, gilt die des Berichts. */
    readonly revision: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly excerpt: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly impact: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly uncertainty: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly next: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
}, undefined>;
declare const reportContent: v.StrictObjectSchema<{
    readonly title: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    readonly revision: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    readonly summary: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    readonly findings: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        /** Die Quelle: ein Pfad im Projekt, optional mit `:Zeile`; anderes bleibt als nicht prüfbar stehen. */
        readonly source: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Eine Behauptung ohne Beleg; sie bleibt als ungeprüft sichtbar. */
        readonly unverified: v.ExactOptionalSchema<v.LiteralSchema<true, undefined>, undefined>;
        /** Die Revision, in der der Beleg gilt; fehlt sie, gilt die des Berichts. */
        readonly revision: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly excerpt: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly impact: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly uncertainty: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly next: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        text: string;
        source?: string | undefined;
        unverified?: true | undefined;
        revision?: string | undefined;
        excerpt?: string | undefined;
        impact?: string | undefined;
        uncertainty?: string | undefined;
        next?: string | undefined;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        text: string;
        source?: string | undefined;
        unverified?: true | undefined;
        revision?: string | undefined;
        excerpt?: string | undefined;
        impact?: string | undefined;
        uncertainty?: string | undefined;
        next?: string | undefined;
    }[], 50, undefined>]>;
    readonly checks: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly requirement: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        /** Der Test, der die Anforderung prüfen soll; fehlt er, ist sie ungeprüft. */
        readonly test: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Das Ergebnis des Tests; fehlt es, lief der Test nicht. */
        readonly result: v.ExactOptionalSchema<v.PicklistSchema<readonly ["passed", "failed", "skipped"], undefined>, undefined>;
        readonly findingIds: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MaxLengthAction<string[], 50, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MaxLengthAction<{
        id: string;
        requirement: string;
        test?: string | undefined;
        result?: "failed" | "passed" | "skipped" | undefined;
        findingIds?: string[] | undefined;
    }[], 50, undefined>]>, undefined>;
    readonly rechecked: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly check: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MaxLengthAction<{
        id: string;
        check?: string | undefined;
    }[], 50, undefined>]>, undefined>;
    readonly ticket: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 500, undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>, v.BrandAction<string, "EntryPath">]>, undefined>;
    readonly type: v.LiteralSchema<"report", undefined>;
}, undefined>;
/** Was der Baustein im Rahmen zeigt: der Bericht ohne `type` (Vertrag des Rahmens). */
export declare const reportFrameSchema: v.ObjectSchema<{
    title: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
    revision: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
    summary: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    findings: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly text: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        /** Die Quelle: ein Pfad im Projekt, optional mit `:Zeile`; anderes bleibt als nicht prüfbar stehen. */
        readonly source: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Eine Behauptung ohne Beleg; sie bleibt als ungeprüft sichtbar. */
        readonly unverified: v.ExactOptionalSchema<v.LiteralSchema<true, undefined>, undefined>;
        /** Die Revision, in der der Beleg gilt; fehlt sie, gilt die des Berichts. */
        readonly revision: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly excerpt: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly impact: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly uncertainty: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        readonly next: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MinLengthAction<{
        id: string;
        text: string;
        source?: string | undefined;
        unverified?: true | undefined;
        revision?: string | undefined;
        excerpt?: string | undefined;
        impact?: string | undefined;
        uncertainty?: string | undefined;
        next?: string | undefined;
    }[], 1, undefined>, v.MaxLengthAction<{
        id: string;
        text: string;
        source?: string | undefined;
        unverified?: true | undefined;
        revision?: string | undefined;
        excerpt?: string | undefined;
        impact?: string | undefined;
        uncertainty?: string | undefined;
        next?: string | undefined;
    }[], 50, undefined>]>;
    checks: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly requirement: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>;
        /** Der Test, der die Anforderung prüfen soll; fehlt er, ist sie ungeprüft. */
        readonly test: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, number, undefined>, v.RegexAction<string, undefined>]>, undefined>;
        /** Das Ergebnis des Tests; fehlt es, lief der Test nicht. */
        readonly result: v.ExactOptionalSchema<v.PicklistSchema<readonly ["passed", "failed", "skipped"], undefined>, undefined>;
        readonly findingIds: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>, v.MaxLengthAction<string[], 50, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MaxLengthAction<{
        id: string;
        requirement: string;
        test?: string | undefined;
        result?: "failed" | "passed" | "skipped" | undefined;
        findingIds?: string[] | undefined;
    }[], 50, undefined>]>, undefined>;
    rechecked: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly id: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>;
        readonly check: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MaxLengthAction<{
        id: string;
        check?: string | undefined;
    }[], 50, undefined>]>, undefined>;
    ticket: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.NonEmptyAction<string, undefined>, v.MaxLengthAction<string, 500, undefined>, v.RegexAction<string, undefined>, v.CheckAction<string, undefined>, v.BrandAction<string, "EntryPath">]>, undefined>;
}, undefined>;
export type ReportFrame = v.InferOutput<typeof reportFrameSchema>;
export type ReportFinding = ReportFrame['findings'][number];
export type ReportCheck = NonNullable<ReportFrame['checks']>[number];
type ReportContent = v.InferOutput<typeof reportContent>;
export declare const reportType: QuickType<'report', ReportContent>;
export {};
