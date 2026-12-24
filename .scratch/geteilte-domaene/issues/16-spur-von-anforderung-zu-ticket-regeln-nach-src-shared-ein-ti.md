# 16: Spur von Anforderung zu Ticket: Regeln nach `src/shared`, ein Ticket-Parser

**What to build:** Die Lückenregeln der Spur ziehen aus `scripts/lib/wertstrom.mjs` nach `src/shared/workflow/`, und Status, Kriterien und Belege liest derselbe Parser wie das Board.

**Type:** task

**Blocked by:** 15

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 68, 141

**Anforderungen:** A13

[Erhebung](../../architecture/research/einordnung/g-projekt-kit.md), Folgeticket F5.

## Abnahmekriterien

- [ ] `scripts/lib/wertstrom.mjs` enthält nur noch den Bericht; `tests/unit/scripts/wertstrom.test.ts` läuft.
  - Prüfung: standard · Lauf des Tests · manual
- [ ] Ein Test liest jedes Ticket unter `.scratch/` mit beiden Wegen und vergleicht Status, Zahl der Kriterien und Zahl der belegten.
  - Prüfung: standard · Test ohne Abweichung, oder jede Abweichung als Kommentar im Ticket · manual
- [ ] `npm run wertstrom:spur` gibt für diesen Plan dasselbe aus wie vorher.
  - Prüfung: standard · Vergleich der Ausgabe vor und nach dem Umzug · manual

## Comments
