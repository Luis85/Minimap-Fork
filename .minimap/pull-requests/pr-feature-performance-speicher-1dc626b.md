---
schema_version: 3
id: "pr-feature-performance-speicher-1dc626b"
title: "Remote Control: Chat-Zweige mit weniger Speicher zuordnen"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-26T21:32:52.246Z"
blocked_by: []
arbeitsstand: null
branch: "feature/performance-speicher"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/feature-performance-speicher"
created_at: "2026-12-26T21:32:52.246Z"
updated_at: "2026-12-26T21:32:52.246Z"
github: null
---

# Remote Control: Chat-Zweige mit weniger Speicher zuordnen

`pr-feature-performance-speicher-1dc626b` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Der Handy-Chatbaum gruppiert Zweige einmal nach Auftrag und läuft die Zeilen vorwärts durch. Die passende Antwort findet er per binärer Suche.

**Nutzen:** Bei 250 Aufträgen mit je einem Zweig sinkt die Zahl der Zugriffe auf Zeilenschlüssel von 62.500 auf 999. Ohne Zweige entfällt die Suche.

**Outcome:** Bei 250 Zweigen sank der unmittelbar gemessene Speicherzuwachs pro Zuordnung von 227.216 auf 77.616 Bytes. Die Messung gilt für die einzelne Funktion unter Node 24.

**Vorhaben:** Performance · `.scratch/performance/specs/speichernutzung.md`

## Tickets

- Performance 13 und 14 messen den Verbrauch und trennen die Verläufe.
- Performance 15 und 16 betreffen offene Codeblöcke und die Lebensdauer von Anbieterprozessen.

## Von Hand prüfen

Eine ältere Seite laden, ab einer früheren Antwort abzweigen und über den Ursprung zurückkehren. Die Reihenfolge und der Platz jedes Zweigs bleiben erhalten.

Mit `node .scratch/performance/research/speichernutzung/chatbaum.mjs` die Schlüsselzugriffe nachzählen. Für die separate Dateimessung im Projektstamm `node --expose-gc .scratch/performance/research/speichernutzung/messen.mjs` ausführen. Die Einzeldatei bleibt bei 2.129 Bytes.

## Offen

Der dauerhafte Speicherverbrauch auf einem echten Handy bleibt zu messen. Die vier weiteren Arbeitspakete sind Vorschläge.

## Änderungen

<details>
<summary>Für Reviewer</summary>

Aufbauend auf #372. Die einzige Änderung am Laufzeitcode liegt in `src/renderer/src/phone/chat/chat-tree.ts`. Die Tests prüfen unter anderem gleiche Auftragsenden, Zeilenlücken und die Zahl der Zugriffe.

</details>

## Prüfung

Die Handyseite und beide Clickdummys (Ausbau und Gabeln) bauen. In Chromium lief der Ablauf im Clickdummy Gabeln bei 320 und 390 Pixeln von der Idee über den Zweig bis zum Entwurf. Die Zuordnung im Laufzeitcode wurde separat für 500 Zeilen in Chromium geprüft.

32 Tests zum Handyverlauf und Chatbaum bestanden. 10.000 künstliche Vergleichsfälle stimmten mit #372 überein.

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
