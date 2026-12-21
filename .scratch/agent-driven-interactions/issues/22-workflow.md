# 22: Entscheidungen in Workflow und Autopilot einbauen

**What to build:** Lasse einen Workflow-Zweig auf eine bestimmte Entscheidung warten. Prüfe Ablehnung und Wiederaufnahme mit einem lokalen Fake ohne echte Hintergrundaufträge.

**Type:** task

**Blocked by:** 21

**Status:** needs-triage

Plan: [Q47, Q81](../specs/entscheidungen.md) · [Auftrag 22](../specs/uebergabe.md#auftrag-22) · [Systemgrenzen](../specs/architektur.md) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

## Abnahmekriterien

- [ ] Nur der betroffene Zweig wartet auf die benannte Entscheidung. Unabhängige Aufgaben laufen weiter.
- [ ] Ablehnung, eigener Text, Ablauf und ausstehende Antwort gelten nicht als Freigabe.
- [ ] Nach Neustart und wiederholter Zustellung läuft der nächste Schritt höchstens einmal.

## Comments

- 2026-12-21 (Review, bewusste Abweichung): Das zweite Kriterium nennt eigenen Text als Nicht-Freigabe. Für Autopilot-Läufe, die auf eine Entscheidungsseite warten, gilt seit [Q94](../specs/entscheidungen.md) anders: Jede gesendete Antwort der gezeigten Fassung gibt frei, auch eigener Text (`anyAnswer` in `src/shared/interactions/decision-release.ts`). Ablehnung, Ablauf und Schließen geben weiter nicht frei. Für benannte Entscheidungen wartender Workflow-Zweige bleibt das Kriterium, wie es steht.
