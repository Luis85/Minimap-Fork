---
stage: build
---
# 03: Hauptprozess liest, beobachtet und schreibt Releases

**What to build:** Der Hauptprozess liest die Release-Dateien unter `<Basisordner>/releases/plan/`, beobachtet den Ordner je Fenster und meldet den Stand; er legt Releases an und schreibt Frontmatter und Umfang nur nach dem Diff und nur auf den gelesenen Stand (`expect`).

Plan: [Releases](../spec.md), D1, D8, D11, D16, D20, D23, D27; Festlegungen 4, 5, 8, 9, 10, 11, 12. Vorbild: `src/main/environment/environment-file.ts`; Rezepte `docs/howto/beobachtetes-ding.md`, `docs/howto/port-mit-adapter.md`.

**Anforderungen:** A1, A12

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Einstieg: Lesen und Beobachten des Boards in `src/main/workflow/read.ts` und `watch.ts`; Schreiben über `update` und `createExclusive` des Ports `src/main/ports/environment-files.ts`; Routen `src/main/ipc/routes/workflow.ts`, Vertrag `src/shared/contract/` (eigene Datei für Releases).

## Abnahmekriterien

- [ ] Lesen nutzt die Funktionen aus 02 und liefert je Datei Version, Stand der Datei (gültig, teilweise ungültig, ungültig mit Grund) und eine Kennung des gelesenen Stands; ein fehlender Ordner ergibt eine leere Liste, keinen Fehler.
  - Prüfung: standard · Tests mit Fakes der Ports zeigen leeren, gültigen und kaputten Ordner · manual
- [ ] Beobachten je Fenster nur `<Basisordner>/releases/plan/`, Tiefe 0, nur `*.md`; eine Änderung von außen meldet den neuen Stand; ein zweites Beobachten beendet das erste; ein älterer Stand zählt nicht.
  - Prüfung: standard · Test mit echtem Ordner (`node-io`) meldet eine Änderung von außen · manual
- [ ] Schreiben ändert nur die geänderten Felder; Text, unbekannte Schlüssel, Kommentare, Reihenfolge, BOM und Zeilenenden bleiben (Festlegung 9).
  - Prüfung: standard · Rundlauf-Test ohne Änderung am übrigen Text, mit CRLF und BOM · manual
- [ ] Geschrieben werden können `name`, `planned_release_date`, `release_date`, `status`, `scope`, `shipped`, `criteria` und `follow_ups`. An einem veröffentlichten Release nimmt das Schreiben nur `follow_ups` und den Abschnitt der Release Notes an (Festlegung 12), alles andere lehnt es mit einem Grund ab.
  - Prüfung: standard · Unit-Tests je Feld und für ein veröffentlichtes Release · manual
- [ ] Der Abschnitt `## Release Notes` im Text lässt sich ersetzen oder anlegen; der übrige Text, Frontmatter, BOM und Zeilenenden bleiben (Festlegung 11).
  - Prüfung: standard · Rundlauf-Tests: Abschnitt fehlt, steht am Ende, steht zwischen zwei Überschriften · manual
- [ ] Schreiben gegen einen anderen Stand ergibt `changed`, Anlegen über eine vorhandene Datei `exists`; eine ungültige Datei oder ungültige Werte schreiben nichts. Gründe kommen aus einer geschlossenen Menge (`Refused<…>`), nie als freier Text (D8).
  - Prüfung: standard · Unit-Tests je Grund · manual
- [ ] Anlegen legt den Ordner `releases/plan/` an, wenn er fehlt, und schreibt `<version>.md` mit `schema_version: 1`; die Version muss SemVer sein und darf es noch nicht geben.
  - Prüfung: standard · Test legt das erste Release in einem leeren Basisordner an; `releases/` gilt danach nicht als Feature · manual
- [ ] Mehrere Dateien in einem Schritt (für 07 und 05): Minimap prüft vor dem Schreiben den Stand jeder Datei und schreibt keine, wenn sich eine geändert hat; geschrieben wird in der Reihenfolge, die der Aufrufer nennt (Festlegung 8).
  - Prüfung: standard · Test mit zwei Dateien, von denen eine von außen geändert wurde, schreibt nichts · manual
- [ ] Der Vertrag zum Renderer läuft über Valibot-Schemas (ADR 0002); kein zusätzliches Recht wird angefragt (D8).
  - Prüfung: standard · Vertragstests für Lesen, Beobachten, Anlegen und Schreiben · manual
- [ ] `npm run check:fast`, `npm run quality:change` und die CI des Pull Requests sind grün.
  - Prüfung: standard · grüner CI-Lauf des Commits unter `## Comments` · manual

## Comments

- 2026-12-20, angelegt aus dem Grilling (Spec D1 bis D11).

- 2026-12-20 · Übergabe an den Autopilot.

- 2026-12-24 · Dazu: `criteria`, `follow_ups` und der Abschnitt der Release Notes, damit 10, 11 und 12 den Hauptprozess nicht mehr ändern.

- 2026-12-24 · gebaut in Welle 2 (Commits 463afeda4, 3348ec82d), Prüfung am Ende. Dazu `previewCreate`: Anlegen zeigt erst den Diff (ADR 0042, Ticket 04). `quality:change` grün; `check:fast` mit fünf Testdateien, die unter Last scheiterten und einzeln bestehen (`mcp-server-mode`, `design-system-prototype`, `token-blocks`, `mcp-process`, `point-evidence`). Gelesen werden höchstens 500 Dateien, aufsteigend.
