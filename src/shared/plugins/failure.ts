/**
 * Die Gründe, aus denen der Host eine Erweiterung abschaltet (Architektur §4, Q23): eine geschlossene Menge, als
 * Wort in der Liste der Erweiterungen (erweiterungen/06, 07). Gesetzt werden sie mit dem Lader (10) und dem
 * Erweiterungs-Host-Prozess (12).
 */
export type FailureReason = 'crashed' | 'load-failed' | 'incompatible-version'
