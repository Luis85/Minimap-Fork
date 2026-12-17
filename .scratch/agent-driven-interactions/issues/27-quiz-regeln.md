---
stage: build
---

# 27: Quizaufgaben und Bewertung modellieren

**What to build:** Implementiere die versionierten Regeln für Quizaufgaben und Punkte inklusive manueller Bewertung und leerer aktiver Menge.

**Type:** task

**Blocked by:** 26

**Status:** ready-for-agent

Plan: [E2, Q81](../specs/entscheidungen.md) · [Auftrag 27](../specs/uebergabe.md#auftrag-27) · [Fachregeln](../specs/fuehrung.md) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

## Abnahmekriterien

- [ ] Einzelwahl, Wahr/Falsch, Mehrfachwahl, Kurztext, Zahl mit Einheit und Toleranz sowie manuell bewerteter Freitext haben Testfälle.
- [ ] Exakte Menge, Teilpunkte mit Grenzen, Normalisierung, Hinweise, leere Antwort und Rundung sind reproduzierbar. Nur aktive Aufgaben zählen.
- [ ] Bei ausstehender Bewertung oder leerem Nenner gibt es kein endgültiges Bestehen. Ein neuer Schlüssel überschreibt keine abgeschlossenen Versuche.

## Comments

- 2026-12-17: Vom Nutzer zur Umsetzung freigegeben (implement-feature, Lauf bis zur manuellen Prüfung 05). Branch feature/agent-driven-interactions, Ziel: PR-Branch codex/agent-driven-interactions.
- 2026-12-17: Gebaut in Welle 4, Prüfung am Ende. Commits 81fbddfcf, 32af8a599 (`quiz-model.ts`, `quiz-answers.ts`, `quiz-scoring.ts`). Punkte in Hundertsteln, keine Gleitkommazahlen. Offen für spätere Tickets: Einheit von `score`/`possible` im `quiz_result`-Ereignis (29); Abbildung des Kurzformats `quiz.items` (28); Versionsbindung nur über die Nummer, ein geänderter Schlüssel unter derselben Nummer ist hier nicht erkennbar. Bewusst so: vollständig falsche Teilpunktantwort erhält `minPercent`, leere 0; kein `ß`/`SS`-Abgleich; keine Einheitenumrechnung.
