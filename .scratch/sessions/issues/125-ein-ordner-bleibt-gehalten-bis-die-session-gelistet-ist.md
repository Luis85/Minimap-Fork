# 125: Ein Ordner bleibt gehalten, bis die gestartete Session gelistet ist

**What to build:** Startet ein Workflow-Schritt eine Terminal-Session, gilt der Ordner erst dann wieder als frei, wenn Minimap die Session kennt. In der Lücke davor startet dort niemand unbeaufsichtigt.

**Type:** bug

**Blocked by:** 76

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7

Zwischen dem Start des Terminals und der ersten Auflistung einer Gemini-Session ist die Leihe schon frei (`src/main/sessions/direct-reservation.ts`). Am Code gelesen, nicht mit echter CLI nachgestellt. Vor sessions/76 war die Lücke größer.

## Abnahmekriterien

- [ ] Nach dem Start bleibt der Ordner für jeden anderen Start `busy`, bis die Session gelistet ist, wie bei Claude über `holdBackground`; das gilt für jeden Anbieter.
  - Prüfung: critical · Test je Anbieter mit verzögerter Auflistung, zweiter Start in der Lücke
- [ ] Erscheint die Session nie oder endet ihr Prozess vorher, wird der Ordner wieder frei.
  - Prüfung: critical · Test für beide Fälle
- [ ] Der nächste Schritt desselben Workflows startet danach wie bisher.
  - Prüfung: standard · Bestehende Tests der Workflow-Schritte laufen

## Comments

- 2026-12-28 (Leitung): Befund P3 aus der Prüfung von sessions/76 bei `0ff923b05d`.
- Codex 1 · Mit sessions/77 steht die direkte PTY bereits vor dem ersten Transkript in der Liste des Kerns. Eine früher begonnene Abfrage gleicht vor der Entscheidung den aktuellen Registerstand ab. Fehlt die neue Session dort noch in der gelesenen Liste, gilt der Ordner als belegt. Ein verlorener Helfer ist kein Beleg für das Ende seines Prozesses.
- Prüfstellen für Gemini und Codex sind `direct-occupancy.test.ts` und `direct-workflow.test.ts`. Die Hintergrundübernahme bei Claude prüfen `background-writer.test.ts` und `workflow-actors.test.ts`.
