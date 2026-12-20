// Erzeugt aus src/shared/ (scripts/lib/extension-api-types.mjs); nicht von Hand ändern.
/**
 * Zugriff je Aufrufer (agenten-zugriff/07, Q2, Q3, Q9, Q10): Vor jedem Handler der Agenten-API fragt das Tor
 * (Ticket 14) diese reine Entscheidung, ob der Aufrufer die Stufe der Operation hat. Kein Handler prüft selbst.
 *
 * - Stufen in ihrer Ordnung: Aus, Ansicht (`view`), Sehen (`see`), Steuern (`control`). Eine höhere Stufe
 *   schließt die niedrigeren ein.
 * - Eigene Agenten haben „Ansicht“ ohne Erteilung, außer „Seite mitsenden“ ist im Fenster aus; dann liest kein
 *   eigener Agent dessen Ansicht, auch nicht mit erteiltem Zugriff (Q2). Fremde Aufrufer haben ohne Erteilung nichts.
 * - Ein Fenster einer anderen Umgebung ist `outside-scope`, gleich, was freigegeben ist.
 * - Erteilte Zugriffe, offene Anfragen und beendete Zugriffe kommen als Liste `records` aus dem Register
 *   (`src/main/agent-api/access-register.ts`); ein Zugriff, dessen Frist um ist, gilt als abgelaufen, auch
 *   wenn das Register sie noch nicht beendet hat.
 *
 * Das Ergebnis ist erlaubt oder ein Grund aus `ACCESS_REASONS`; `askable` sagt dem Register, ob es dafür eine
 * offene Anfrage anlegt. Fälle: `fixtures/agenten-zugriff/cases.json`.
 */
import type { AbsolutePath } from '../brands';
import { type PathPlatform } from '../path-containment';
import { type AccessHolder, type Caller } from './caller';
/** Die Stufen in ihrer Ordnung; jede schließt die vor ihr ein. */
export declare const ACCESS_LEVELS: readonly ["off", "view", "see", "control"];
export type AccessLevel = (typeof ACCESS_LEVELS)[number];
/** Was eine Operation verlangt, eine Erteilung gibt oder eine Anfrage erbittet: jede Stufe außer Aus. */
export declare const GRANT_LEVELS: readonly ["view", "see", "control"];
export type GrantLevel = (typeof GRANT_LEVELS)[number];
/** Hat, wer `held` hat, auch `required`? */
export declare function covers(held: AccessLevel, required: AccessLevel): boolean;
/** Die Gründe, aus denen ein Aufruf nicht durchgeht; eine geschlossene Menge für CLI und MCP (Exitcode 3). */
export declare const ACCESS_REASONS: readonly ["no-access", "access-pending", "access-expired", "access-revoked", "outside-scope", "user-active"];
export type AccessReason = (typeof ACCESS_REASONS)[number];
/** Die Fristen eines Zugriffs (Q10): 15 Minuten, 1 Stunde, bis zum Ende der App. */
export declare const ACCESS_DURATIONS: readonly ["15m", "1h", "app"];
export type AccessDuration = (typeof ACCESS_DURATIONS)[number];
export declare const DEFAULT_ACCESS_DURATION: AccessDuration;
/** Bis wann ein Zugriff ab `now` gilt; `'app'`: bis zum Ende der App. */
export declare function untilOf(duration: AccessDuration, now: number): number | 'app';
/**
 * Warum ein Zugriff endete: Frist um, widerrufen, oder die Anfrage abgelehnt (agenten-zugriff/17). Abgelehnt gilt
 * wie widerrufen bis zum nächsten Erteilen, antwortet aber `no-access`: Ohne Ja bleibt es bei keinem Zugriff (Q9).
 */
export declare const ACCESS_ENDINGS: readonly ["expired", "revoked", "declined"];
export type AccessEnding = (typeof ACCESS_ENDINGS)[number];
interface RecordBase {
    holder: AccessHolder;
    environment: AbsolutePath;
    level: GrantLevel;
}
/** Ein Eintrag des Registers: laufender Zugriff, offene Anfrage oder beendeter Zugriff. */
export type AccessRecord = (RecordBase & {
    state: 'granted';
    until: number | 'app';
}) | (RecordBase & {
    state: 'pending';
}) | (RecordBase & {
    state: 'ended';
    ending: AccessEnding;
});
export interface AccessQuestion {
    caller: Caller;
    /** Die Stufe der Operation. */
    required: GrantLevel;
    records: readonly AccessRecord[];
    /** Die Umgebung des Fensters, auf das die Operation zielt. */
    environment: AbsolutePath;
    now: number;
    /** Der Schalter „Seite mitsenden“ dieses Fensters (Q2, je Fenster). */
    pageIncluded: boolean;
    /** Der Nutzer arbeitet gerade mit Eingabe im Fenster; nur Steuern wartet dann (Q8). */
    userActive?: boolean;
    platform: PathPlatform;
}
export type AccessVerdict = {
    ok: true;
    level: AccessLevel;
}
/** `askable`: Eine Erteilung könnte helfen, das Register legt eine offene Anfrage an. */
 | {
    reason: AccessReason;
    askable: boolean;
};
/** Läuft der Zugriff zu `now` noch? */
export declare function isRunning(record: AccessRecord, now: number): boolean;
export declare function accessFor(question: AccessQuestion): AccessVerdict;
export {};
