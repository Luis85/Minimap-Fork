# 50: Model-Router vor der Harness-Laufzeit

**What to build:** Startet eine Session oder ein Lauf ohne ausdrücklich gewählten Anbieter, wählt der Router ihn, bevor die Harness-Laufzeit ein Backend startet.

**Type:** task

**Blocked by:** 47, 48, 49, agent-harness/10, agent-harness/15, kosten/21

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen E405, E407, E408 · [ADR 0069](../../../docs/adr/0069-model-router-im-kern.md)

**Anforderungen:** A29

Der Auslöser bringt den Aufgabentyp mit, zum Beispiel der Schritt eines Workflows.

## Abnahmekriterien

- [ ] Der Router wählt genau einmal beim Start und nie mitten im Gespräch.
  - Prüfung: critical · Test mit Fake-Anbietern
- [ ] Eine ausdrückliche Wahl des Nutzers gilt, außer sie verletzt „lokal bleiben“. Dann startet nichts, und der Grund steht da.
  - Prüfung: critical · Test
- [ ] Terminal-Sessions laufen am Router vorbei.
  - Prüfung: critical · Test
- [ ] Der Router wechselt kein Konto.
  - Prüfung: critical · Test
- [ ] Jede Wahl steht mit Regel und Grund im Journal, ohne den Text des Prompts.
  - Prüfung: standard · Test

## Comments
