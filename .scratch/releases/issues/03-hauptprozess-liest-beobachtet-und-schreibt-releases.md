# 03: Hauptprozess liest, beobachtet und schreibt Releases

**What to build:** Der Hauptprozess liest die Release-Dateien unter `<Basisordner>/releases/plan/`, beobachtet den Ordner je Fenster und meldet den Stand; er legt Releases an und schreibt Frontmatter und Umfang nur nach dem Diff und nur auf den gelesenen Stand (`expect`).

Plan: [Releases](../spec.md), D1, D8, D11; Festlegungen 4, 5, 8, 9. Vorbild: `src/main/environment/environment-file.ts`; Rezepte `docs/howto/beobachtetes-ding.md`, `docs/howto/port-mit-adapter.md`.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Lesen nutzt die Funktionen aus 02 und liefert je Datei Version, Stand der Datei (gültig, teilweise ungültig, ungültig mit Grund) und eine Kennung des gelesenen Stands; ein fehlender Ordner ergibt eine leere Liste, keinen Fehler.
  - Prüfung: standard · Tests mit Fakes der Ports zeigen leeren, gültigen und kaputten Ordner · manual
- [ ] Beobachten je Fenster nur `<Basisordner>/releases/plan/`, Tiefe 0, nur `*.md`; eine Änderung von außen meldet den neuen Stand; ein zweites Beobachten beendet das erste; ein älterer Stand zählt nicht.
  - Prüfung: standard · Test mit echtem Ordner (`node-io`) meldet eine Änderung von außen · manual
- [ ] Schreiben ändert nur die geänderten Felder; Text, unbekannte Schlüssel, Kommentare, Reihenfolge, BOM und Zeilenenden bleiben (Festlegung 9).
  - Prüfung: standard · Rundlauf-Test ohne Änderung am übrigen Text, mit CRLF und BOM · manual
- [ ] Schreiben gegen einen anderen Stand ergibt `changed`, Anlegen über eine vorhandene Datei `exists`; eine ungültige Datei oder ungültige Werte schreiben nichts. Gründe kommen aus einer geschlossenen Menge (`Refused<…>`), nie als freier Text (D8).
  - Prüfung: standard · Unit-Tests je Grund · manual
- [ ] Anlegen legt den Ordner `releases/plan/` an, wenn er fehlt, und schreibt `<version>.md` mit `schema_version: 1`; die Version muss SemVer sein und darf es noch nicht geben.
  - Prüfung: standard · Test legt das erste Release in einem leeren Basisordner an; `releases/` gilt danach nicht als Feature · manual
- [ ] Mehrere Dateien in einem Schritt (für 05): Minimap prüft vor dem Schreiben den Stand jeder Datei und schreibt keine, wenn sich eine geändert hat; geschrieben wird in der Reihenfolge, die der Aufrufer nennt (Festlegung 8).
  - Prüfung: standard · Test mit zwei Dateien, von denen eine von außen geändert wurde, schreibt nichts · manual
- [ ] Der Vertrag zum Renderer läuft über Valibot-Schemas (ADR 0002); kein zusätzliches Recht wird angefragt (D8).
  - Prüfung: standard · Vertragstests für Lesen, Beobachten, Anlegen und Schreiben · manual
- [ ] `npm run check:fast`, `npm run quality:change` und die CI des Pull Requests sind grün.
  - Prüfung: standard · grüner CI-Lauf des Commits unter `## Comments` · manual

## Comments

- 2026-12-20, angelegt aus dem Grilling (Spec D1 bis D11).

- 2026-12-20 · Übergabe an den Autopilot.
