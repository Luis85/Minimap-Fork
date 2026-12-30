# 97: Sehen, welche Tickets wirklich baubar sind

**What to build:** Menschen und Agenten erkennen auf einen Blick, welche Tickets gebaut werden können, welche fertig sind und auf Abnahme warten und bei welchen sich Status und Spalte widersprechen.

**Type:** task

**Status:** needs-triage

Meldung: FB-069 (Feedback zu Remote Control) · Verwandt: 44 (Status geht vor der Spalte), 67 (Board lesen als Operation)

## Anlass

Eine Session sollte einen Überblick über Backlog und Roadmap geben. Nach dem Status allein sah fast die Hälfte der Arbeit unerledigt aus, obwohl sie gebaut ist.

**Nutzen:** Wer plant, zählt richtig. Kein Agent greift ein fertiges Ticket noch einmal auf.

## Befund

**Belegt** (auf `main` nachgezählt, 27.12.2026, 2176 Tickets):

- 1206 Tickets tragen `ready-for-agent`. 957 davon stehen mit `stage: verify` in der Prüfspalte, bei 887 sind alle Kriterien abgehakt. Nur 249 stehen nicht in der Prüfspalte.
- 402 Tickets tragen `needs-triage`, 103 davon zugleich `stage: verify`.
- Beides folgt den Regeln in `docs/agents/issue-tracker.md` („Fields the board manages“): Der Status bleibt beim Verschieben stehen, und `needs-triage` geht vor `stage`. Die 103 Tickets stehen deshalb in der Spalte der Triage.

**Offen:** Wie die 103 Tickets entstanden sind, und ob sie fertige Arbeit oder ungeprüfte Ideen sind.

## Vorschlag

Die Bedeutung der Status bleibt. Eine gemeinsame Regel leitet aus Status, Spalte und Blockern ab, ob ein Ticket baubar ist, und Board, Operation und Doku nutzen dieselbe. Ein eigener Status für „wartet auf Abnahme“ wäre deutlicher, müsste aber knapp tausend Dateien ändern.

## Abnahmekriterien

- [ ] Es ist entschieden, ob eine abgeleitete Angabe reicht oder ein neuer Status kommt.
  - Prüfung: review · Entscheidung unter `## Comments`
- [ ] Das Board nennt die Zahl der baubaren Tickets und die der Tickets, die auf Abnahme warten, getrennt.
  - Prüfung: standard · Komponententest, Zahlen gegen eine Beispielmenge
- [ ] Die Regel steht an einer Stelle im Code und in `docs/agents/issue-tracker.md`, sodass ein Agent sie ohne eigenes Skript anwenden kann.
  - Prüfung: standard · Unit-Test der Regel
- [ ] Ein Ticket mit `needs-triage` oder `needs-info` und einer Prüfspalte in `stage` ist als Widerspruch erkennbar.
  - Prüfung: standard · Unit-Test
- [ ] Die 103 Tickets sind durchgesehen; keines ändert seinen Status ungeprüft.
  - Prüfung: review · Liste mit Ergebnis im Ticket

## Comments

- 27.12.2026, Feedback: Aus der Meldung einer anderen Session, Zahlen selbst nachgezählt.
