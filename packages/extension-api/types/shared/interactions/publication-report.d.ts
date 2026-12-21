// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Der Bericht der Veröffentlichungsprüfung einer Custom-Seite (agent-driven-interactions/12;
 * Q30, Q62–Q64; sicherheit.md „Ressourcen vor Veröffentlichung in unveränderlichen Stand
 * kopieren“; vertrag.md „Beim Veröffentlichen … ablehnen“). Rein und ohne Wurf.
 *
 * Jede Prüfung steht im Bericht, mit `passed`, `failed` oder `skipped` samt Grund: Eine
 * ausgelassene Prüfung ist als solche sichtbar, nie stillschweigend grün. Ein Befund hat
 * eine Art aus einer geschlossenen Liste; die Schwere folgt fest aus der Art. Funktions-
 * und Sicherheitsfehler sperren die Veröffentlichung, Gestaltungshinweise gehen nur an
 * den Agenten (Q64). Ein Befund trägt höchstens den Pfad einer Datei im Paket, die ID
 * einer Frage oder Aufgabe und eine Breite, nie Inhalt der Seite oder Text einer Meldung.
 */
import * as v from 'valibot';
/** Die Prüfungen in fester Reihenfolge. */
export declare const PUBLICATION_CHECKS: readonly ["paths", "resources", "answer", "model", "render"];
type PublicationCheck = (typeof PUBLICATION_CHECKS)[number];
/** Warum eine Prüfung ausgelassen wurde. */
declare const SKIP_REASONS: readonly ["not_applicable", "unavailable", "prerequisite_failed"];
type SkipReason = (typeof SKIP_REASONS)[number];
declare const SEVERITIES: readonly ["security", "function", "design"];
type Severity = (typeof SEVERITIES)[number];
/** Jede Art eines Befunds mit ihrer festen Schwere. */
declare const KINDS: {
    /** Paket oder Verweis verlässt Arbeitsordner oder Paket. */
    readonly path_escape: "security";
    /** Ein Verweis, eine Junction oder ein harter Link im Paket. */
    readonly linked_file: "security";
    /** Eine Ressource aus dem Netz oder einem fremden Schema. */
    readonly foreign_resource: "security";
    /** Der Paketordner fehlt. */
    readonly missing_package: "function";
    /** Die HTML-Datei des Einstiegs fehlt. */
    readonly missing_entry: "function";
    /** Ein Verweis nennt eine Datei, die das Paket nicht ausliefert. */
    readonly missing_resource: "function";
    /** Mehr Dateien oder Bytes als erlaubt. */
    readonly too_large: "function";
    /** Keine Stelle der Seite meldet eine Auswahl (`minimap.select`). */
    readonly no_answer_path: "function";
    /** Die Seite lud im Prüflauf nicht. */
    readonly load_failed: "function";
    /** Ein Skriptfehler im Prüflauf. */
    readonly runtime_error: "function";
    /** Bedingungen bilden einen Kreis. */
    readonly cycle: "function";
    /** Eine Bedingung nennt eine Frage oder Option, die es nicht gibt. */
    readonly invalid_jump: "function";
    /** Eine Pflichtaufgabe ist auf keinem Weg erreichbar. */
    readonly unreachable_required: "function";
    /** Lösung, Punkte und Schwelle widersprechen sich. */
    readonly contradictory_scoring: "function";
    /** Die Fachdaten haben nicht die Form des Vertrags. */
    readonly invalid_model: "function";
    /** Eine Datei, die das Schema nicht ausliefert (Name oder Endung). */
    readonly unserved_file: "design";
    /** Der Einstieg hat kein `<meta name="viewport">`. */
    readonly no_viewport: "design";
    /** Eine feste Breite über der schmalsten geprüften Breite. */
    readonly fixed_width: "design";
    /** Waagrechter Überlauf bei einer geprüften Breite. */
    readonly overflow: "design";
};
type FindingKind = keyof typeof KINDS;
export declare const severityOf: (kind: FindingKind) => Severity;
/** Was eine Prüfung über einen Befund weiß; Prüfung und Schwere ergänzt der Bericht. */
export interface FindingInput {
    kind: FindingKind;
    /** Die Datei im Paket, in der der Befund steht (mit `/`). */
    file?: string;
    /** Die Datei im Paket, die ein Verweis nennt und die fehlt. */
    target?: string;
    /** Die ID der Frage oder Aufgabe. */
    at?: string;
    /** Die geprüfte Breite in CSS-Pixeln. */
    width?: number;
}
/** Was eine Prüfung ergab: ihre Befunde oder warum sie ausgelassen wurde. */
export type CheckOutcome = readonly FindingInput[] | {
    skipped: SkipReason;
};
/** Der Bericht als Daten, für den Weg über die Pipe zum Agenten. */
export declare const publicationReportSchema: v.StrictObjectSchema<{
    readonly checks: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly check: v.PicklistSchema<readonly ["paths", "resources", "answer", "model", "render"], undefined>;
        readonly status: v.PicklistSchema<["passed", "failed", "skipped"], undefined>;
        readonly skipped: v.ExactOptionalSchema<v.PicklistSchema<readonly ["not_applicable", "unavailable", "prerequisite_failed"], undefined>, undefined>;
    }, undefined>, undefined>, v.MaxLengthAction<{
        check: "model" | "resources" | "paths" | "answer" | "render";
        status: "failed" | "passed" | "skipped";
        skipped?: "unavailable" | "not_applicable" | "prerequisite_failed" | undefined;
    }[], 5, undefined>]>;
    readonly findings: v.SchemaWithPipe<readonly [v.ArraySchema<v.StrictObjectSchema<{
        readonly check: v.PicklistSchema<readonly ["paths", "resources", "answer", "model", "render"], undefined>;
        readonly kind: v.PicklistSchema<["too_large" | "path_escape" | "linked_file" | "foreign_resource" | "missing_package" | "missing_entry" | "missing_resource" | "no_answer_path" | "load_failed" | "runtime_error" | "cycle" | "invalid_jump" | "unreachable_required" | "contradictory_scoring" | "invalid_model" | "unserved_file" | "no_viewport" | "fixed_width" | "overflow", ...("too_large" | "path_escape" | "linked_file" | "foreign_resource" | "missing_package" | "missing_entry" | "missing_resource" | "no_answer_path" | "load_failed" | "runtime_error" | "cycle" | "invalid_jump" | "unreachable_required" | "contradictory_scoring" | "invalid_model" | "unserved_file" | "no_viewport" | "fixed_width" | "overflow")[]], undefined>;
        readonly severity: v.PicklistSchema<readonly ["security", "function", "design"], undefined>;
        readonly file: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MaxLengthAction<string, 1024, undefined>]>, undefined>;
        readonly target: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MaxLengthAction<string, 1024, undefined>]>, undefined>;
        readonly at: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.MaxLengthAction<string, 1024, undefined>]>, undefined>;
        readonly width: v.ExactOptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.SafeIntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 10000, undefined>]>, undefined>;
    }, undefined>, undefined>, v.MaxLengthAction<{
        check: "model" | "resources" | "paths" | "answer" | "render";
        kind: "too_large" | "path_escape" | "linked_file" | "foreign_resource" | "missing_package" | "missing_entry" | "missing_resource" | "no_answer_path" | "load_failed" | "runtime_error" | "cycle" | "invalid_jump" | "unreachable_required" | "contradictory_scoring" | "invalid_model" | "unserved_file" | "no_viewport" | "fixed_width" | "overflow";
        severity: "function" | "design" | "security";
        file?: string | undefined;
        target?: string | undefined;
        at?: string | undefined;
        width?: number | undefined;
    }[], 200, undefined>]>;
}, undefined>;
export type PublicationReport = v.InferOutput<typeof publicationReportSchema>;
/** Der Bericht aus den Ergebnissen aller Prüfungen. */
export declare function publicationReport(outcomes: Readonly<Record<PublicationCheck, CheckOutcome>>): PublicationReport;
/** Ob der Bericht die Veröffentlichung sperrt: eine gescheiterte Prüfung oder ein sperrender Befund. */
export declare const blocksPublication: (report: PublicationReport) => boolean;
export {};
