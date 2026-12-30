# 39: Doppelte Ticket- und ADR-Nummern zwischen offenen Pull Requests melden

**What to build:** Vergibt ein Branch eine Ticket- oder ADR-Nummer, die auf `main` oder in einem anderen offenen Pull Request schon etwas anderes bezeichnet, erfährt man es vor dem Merge.

**Type:** task

**Status:** needs-triage

Meldung: FB-070 (Feedback zu Remote Control) · Verwandt: infrastructure/34 (ADR-Nummern eindeutig), workflow-board/67 (nächste freie Nummer beim Anlegen)

## Anlass

Eine Session fand beim Planen eines Epics drei Fälle, und nur, weil sie die Branches von Hand verglich.

**Nutzen:** Verweise wie `Blocked by` zeigen auf das gemeinte Ticket, und niemand nummeriert kurz vor dem Merge um.

## Befund

**Gemeldet, nicht nachgeprüft:**

- `agents-actors-and-personas/69` bis `71` sind in #279 andere Tickets als auf `main`.
- ADR 0041 trägt in #279 einen anderen Titel als auf `main`.
- In #372 warten `agents-actors-and-personas/79` und `84` auf `agent-inbox/60`. Auf `main` ist das ein anderes Ticket; #369 nennt `agent-inbox/68`.

**Belegt:** `tests/lint/adr-nummern.test.ts` liest nur `docs/adr` im eigenen Arbeitsstand. Für Ticketnummern gibt es unter `tests/lint` keinen Wächter.

## Abnahmekriterien

- [x] Eine Prüfung nennt jede Nummer eines Tickets oder ADR, die im eigenen Branch neu ist und auf `main` oder in einem offenen Pull Request eine andere Datei bezeichnet, mit beiden Dateien und dem Pull Request.
  - Prüfung: standard · Test mit zwei Branches
  - Beleg: test · `.minimap/checks/nummern-kollision.test.mjs` (`node --test`); dazu ein Probe-Commit mit je einer Kollision mit `main` und mit #432, beide gemeldet
- [ ] Dieselbe Datei in mehreren Branches, auch weiterbearbeitet, zählt nicht als doppelt. Bei gestapelten Pull Requests zählt das Geerbte nicht.
  - Prüfung: standard · Unit-Test je Fall
- [ ] Ein Verweis auf ein Ticket, das auf `main` etwas anderes ist als im eigenen Branch, wird mitgemeldet.
  - Prüfung: standard · Unit-Test
- [ ] Ohne Netz oder GitHub vergleicht die Prüfung mit den lokal bekannten Branches und sagt das.
  - Prüfung: standard · Unit-Test
- [ ] Die Meldung steht da, wo man sie vor dem Merge sieht (Vorschlag: am Pull Request in Minimap und im Skill für den Merge).
  - Prüfung: review · Live-Prüfung

## Comments

- 27.12.2026, Feedback: Aus der Meldung einer anderen Session.
- 30.12.2026: Gebaut als Check `.minimap/checks/nummern-kollision.yaml` mit dem Skript daneben. Er gehört dem Team, nicht zu Minimap: `.minimap/checks/` ist von ESLint, oxlint, fallow, Tests und Umfang der CI ausgenommen. Von zwei offenen Pull Requests scheitert nur der jüngere. Ohne GitHub zählen Kollisionen mit lokal bekannten Branches als Hinweis (von Hand geprüft, kein Unit-Test für den Ausfall selbst). Offen: gestapelte Pull Requests sind nicht eigens getestet, Verweise auf ein anderes Ticket gleicher Nummer fehlen, und die Meldung am Pull Request ist nach dem Merge live zu prüfen. `required` ist noch nicht gesetzt.
