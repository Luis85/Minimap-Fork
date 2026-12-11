---
stage: build
---

# 16: Befunde der Review

**What to build:** Alle P1 und P2 der Review über den ganzen Branch vom 2026-12-11 (Spec, Integration, Standards) und die Entscheidungen Q75–Q80.

**Type:** task

**Blocked by:** 14

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q61, Q75–Q81.

## Abnahmekriterien

- [ ] Worktree-Pfade werden plattformfest verglichen; eine gestartete, nicht gefundene Session belegt ihren Platz auch unter Windows (Integration P1).
- [ ] Ein Start, der das Ticket nicht aus der Auslöserspalte bewegt, zählt als *Start gescheitert*; der Dialog übernimmt keine Vorlage mit leerem Ziel oder Ziel links der Auslöserspalte (Q76).
- [ ] „Erneut starten“ lehnt bei unbekanntem Status ab (Q75) und bei fehlendem Worktree-Ordner mit „Worktree fehlt“ (Q77).
- [ ] Gründe gescheiterter Starts als Wort aus dem Katalog; unter „Ausgabe“ nur echte Ausgabe (Q78, Standards P1).
- [ ] Knopf zeigt vor dem ersten Lesen „Autopilot an“ bzw. „Autopilot aus“ (Q79); „Letzte Läufe“ mit Start und Ende (Q80).
- [ ] Gescheitert und blockiert außerhalb der Auswahl erscheint unter „Blockiert“ (Q61).
- [ ] Die übrigen P2 der drei Reviews sind behoben oder mit Grund hier vermerkt.
- [ ] Unit-Tests für jedes geänderte Verhalten.

## Comments
