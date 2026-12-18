---
description: "Lohnen sich Property-based Tests mit fast-check für die Leser fremder und gespeicherter Daten?"
---

# 115: Property-based Tests für Leser fremder Daten

**What to build:** Für zwei Leser fremder oder gespeicherter Daten ist ausprobiert, ob Property-based Tests mit `fast-check` Fehler finden, die die Beispieltests nicht finden; daraus folgt eine Regel für den Skill `testing` oder die Entscheidung dagegen.

**Type:** research

**Status:** ready-for-agent

Aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md), zweite Reihe. Kandidaten: Frontmatter und Tracker-Zeilen der Tickets (`src/shared/workflow/`), Session-JSONL, Quoting für die Shell, Pfade.

## Abnahmekriterien

- [ ] Zwei Leser sind mit Eigenschaften geprüft (etwa: Lesen nach Schreiben ergibt dasselbe; fremde Eingaben ergeben einen Wert oder einen `reason`, nie eine Ausnahme).
  - Prüfung: standard · Tests laufen in `npm test` unter 5 s je Datei · manual
- [ ] Gefundene Fehler haben ein Ticket oder sind behoben, mit dem gefundenen Gegenbeispiel als Beispieltest.
  - Prüfung: standard · manual
- [ ] Empfehlung unter `## Comments`: wo Eigenschaften lohnen, mit Kosten (Laufzeit, Abhängigkeit); bei Ja eine Zeile im Skill `testing`.
  - Prüfung: review · Nutzer entscheidet über die Abhängigkeit · manual

## Comments

- 2026-12-18, Entscheidung des Nutzers: fast-check darf als Entwicklungsabhängigkeit dazukommen.
