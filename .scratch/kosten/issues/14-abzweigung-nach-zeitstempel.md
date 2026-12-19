# 14: Abzweigung erkennt Kopien am Zeitstempel

**What to build:** Endet das Transkript des Ursprungs mit einer user-Zeile nach der letzten Antwort (unbeantworteter Prompt, lokaler Befehl, `/compact`, Abbruchmarke), zählt diese kopierte Zeile heute für die Abzweigung. Kopien sollen am Zeitstempel erkannt werden.

**Type:** bug

**Blocked by:** 12

**Status:** needs-triage

## Was passiert

Endet das Transkript des Ursprungs mit einer user-Zeile nach der letzten Antwort (unbeantworteter Prompt, lokaler Befehl, `/compact`, Abbruchmarke), zählt diese kopierte Zeile heute für die Abzweigung.

## Was passieren sollte

Kopierte Zeilen behalten die Zeitstempel des Ursprungs und liegen vor der ersten eigenen Zeile ohne `uuid` der Abzweigung (etwa `queue-operation`). Eine Zeile zählt nur für die Abzweigung, wenn sie danach liegt.

## Schritte zum Nachstellen

1. Eine Session mit `/compact` oder einer Abbruchmarke als letzter Zeile beenden.
2. Sie mit `claude --resume <id> --fork-session` abzweigen und eine Frage stellen.
3. Auf der Kostenseite der Abzweigung stehen ein Prompt bzw. eine Verdichtung zu viel, oder der Beginn liegt zur Zeit der Abbruchmarke.

## Abnahmekriterien

- [ ] Ein Test mit einer Fixture im echten Format (nur Antworten tragen `requestSessionId`) stellt alle vier Fälle nach und scheitert vor dem Fix.
- [ ] Nach dem Fix zählen Prompts, Verdichtungen, Beginn und Laufzeit aus Zeitstempeln nur die eigenen Zeilen, auch zeilenweise inkrementell gelesen.
- [ ] `startsOwnTurn` in `src/shared/claude-data/fork-copies.ts` verwendet keine eigene, von `promptPart` abweichende Regel mehr dafür, was ein Prompt ist.

## Comments

- 2026-12-19: Aus dem erneuten Review von kosten/12 (Ergebnis dort). Von 66 Transkripten auf dem Rechner des Reviews enden 4 mit einer Abbruchmarke und 1 mit einem unbeantworteten Prompt.
