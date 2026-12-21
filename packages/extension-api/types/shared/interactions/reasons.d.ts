// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Geschlossene Fehlergründe des Interaktionsvertrags v1 (vertrag.md, Prüffälle).
 * Jede Funktion dieses Ordners gibt bei einem Fehler `{ reason }` zurück, nie
 * einen Wurf und nie einen freien Text. `path` zeigt als JSON-Pointer auf das
 * Feld der Eingabe, ohne deren Inhalt zu spiegeln (Kurzformat, Toolfehler).
 */
import * as v from 'valibot';
import type { Refused } from '../file-problem';
import type { PublicationReport } from './publication-report';
export declare const INTERACTION_REASONS: readonly ["invalid_input", "unsupported", "unauthorized", "unavailable", "conflict", "expired", "closed", "limit_exceeded", "check_failed"];
type InteractionReason = (typeof INTERACTION_REASONS)[number];
/**
 * Korrekturregeln zu `invalid_input` (Kurzformat, Toolfehler): geschlossen,
 * damit ein Agent seinen Aufruf ohne Freitext berichtigen kann. Eine Regel
 * nennt, was am Feld unter `path` fehlt, nie den gesendeten Wert.
 */
export declare const INPUT_RULES: readonly ["required", "unknown_field", "wrong_type", "allowed_value", "not_empty", "too_short", "too_long", "too_few", "too_many", "pattern", "out_of_range", "whole_number", "timestamp", "unique_ids", "known_option", "schema_mismatch", "invalid_value", "one_score_per_criterion", "positive_weight", "earlier_step", "in_pool", "known_section"];
export type InputRule = (typeof INPUT_RULES)[number];
/** Ein abgewiesener Aufruf: einer der Gründe `R`, optional der JSON-Pointer auf das Feld und die Korrekturregel. */
export interface Refusal<R extends InteractionReason = InteractionReason> extends Refused<R> {
    path?: string;
    rule?: InputRule;
    /** Bei `check_failed` der Bericht der Veröffentlichungsprüfung (Ticket 12): was sperrt und was nur Hinweis ist. */
    check?: PublicationReport;
}
export declare function refuse<R extends InteractionReason>(reason: R, path?: string): Refusal<R>;
/**
 * Fester Katalog für close_interaction (vertrag.md, Kernwerkzeuge). Schließen
 * ist nie eine Zustimmung; der Grund sagt nur, warum die Frage nicht mehr gilt.
 */
export declare const CLOSE_REASONS: readonly ["cancelled", "superseded", "answered_elsewhere", "session_ended"];
export declare const closeReasonSchema: v.PicklistSchema<readonly ["cancelled", "superseded", "answered_elsewhere", "session_ended"], undefined>;
/** Ein gescheiterter Valibot-Lauf als `invalid_input` mit Feldpfad. */
export declare const invalidInput: (issues: readonly v.BaseIssue<unknown>[], base?: string) => Refusal<"invalid_input">;
/** Ein Feld mit Korrekturregel als `invalid_input`. */
export declare const breach: (path: string, rule: InputRule) => Refusal<"invalid_input">;
/** Ein gescheiterter Valibot-Lauf als `invalid_input` mit Feldpfad und Korrekturregel. */
export declare const inputBreach: (issues: readonly v.BaseIssue<unknown>[], base?: string) => Refusal<"invalid_input">;
export {};
