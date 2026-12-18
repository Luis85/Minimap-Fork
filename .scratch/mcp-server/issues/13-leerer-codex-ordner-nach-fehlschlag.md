# 13: Leerer `.codex`-Ordner bleibt nach fehlgeschlagener Einrichtung

**What to build:** Schlägt das Schreiben der Projektdatei `.codex/config.toml` fehl, bleibt der leere Ordner `.codex/` zurück, den die Einrichtung angelegt hat. Die Einrichtung räumt ihn wieder weg, wenn sie ihn angelegt hat und er noch leer ist. Einen Ordner, der schon vorher da war, entfernt sie nie.

**Type:** bug

**Status:** ready-for-agent

Fund P2 aus dem Review von PR #114. Stelle: `src/main/mcp-endpoint/project/setup.ts` (`folderFor` legt den Ordner an, bevor die Datei geschrieben wird), Formate in `codex-toml.ts` (gleiches Muster für `.gemini/` in `gemini-settings.ts`). Das Ergebnis bleibt ein Grund aus der geschlossenen Menge (`ProjectSetupReason`), kein Fehler.

## Abnahmekriterien

- [ ] Schlägt das Schreiben von `.codex/config.toml` fehl, nachdem die Einrichtung den Ordner `.codex/` angelegt hat, ist der Ordner danach weg; das Ergebnis trägt den Grund des Fehlschlags wie bisher.
  - Prüfung: critical · Unit-Test mit Fake-Port: Anlegen gelingt, Schreiben scheitert, Ordner fehlt danach · manual
- [ ] Ein schon vorhandener Ordner `.codex/` bleibt erhalten, auch wenn das Schreiben scheitert und er leer ist.
  - Prüfung: critical · Unit-Test mit vorhandenem leerem Ordner: nach dem Fehlschlag existiert er noch · manual
- [ ] Enthält der Ordner nach dem Fehlschlag etwas, wird er nicht entfernt (kein rekursives Löschen).
  - Prüfung: standard · Unit-Test mit einer Datei im Ordner · manual
- [ ] Dasselbe gilt für `.gemini/`, wo das gleiche Muster gilt.
  - Prüfung: standard · Unit-Test wie oben für `.gemini/settings.json` · manual
- [ ] Schlägt das Aufräumen selbst fehl, bleibt der erste Grund das Ergebnis; es wird nichts geworfen.
  - Prüfung: standard · Unit-Test mit scheiterndem Löschen · manual

## Comments
