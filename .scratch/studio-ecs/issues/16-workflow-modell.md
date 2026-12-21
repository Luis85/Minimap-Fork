---
stage: build
---

# 16: BPMN und ECS zusammenführen

**What to build:** Die Workflow-Definition bleibt die fachliche Quelle für Start, Ende, Aufgaben, Flüsse, Bahnen und Unterprozesse. Ansichten werden aus ihr abgeleitet.

**Type:** task

**Plan:** [Entscheidungen D3, D6, D11](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 03, 09

**Status:** ready-for-agent

## Umsetzungsschnitt

Die vorhandene WorkflowDefinition aus src/shared/workflows/model.ts auf stabile Bezüge abbilden. Die zehn Bereiche sind eine Navigationshilfe. Die 56 Nummern sind ein Prüfbestand und keine feste Liste produktiver Funktionen. Nicht verfügbare Operationen bleiben sichtbar gesperrt.

## Abnahmekriterien

- [ ] Die Auswahl im ECS öffnet in beiden Richtungen denselben BPMN-Knoten mit Fassung und Pfad. Einmalige IDs bleiben bei Umbenennung erhalten.
  - Prüfung: standard · Öffnen im Teilprozess bewahrt die Knotenkennung · studio
- [ ] Die 56 Ticketbezüge aus dem Prototyp werden auf fachliche Konzepte abgebildet. Nicht umgesetzte Fähigkeiten zeigen ihren Planungsstand und lösen keine Operation aus.
  - Prüfung: standard · Jede der zehn Gruppen hat Quelle und belegten Umfang · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Abgleich der zehn Bereiche mit der aktuellen Workflow-Spezifikation und Import zweier Modelle mit gleichen Knotennamen · studio

## Comments

21.12.2026 · be860c657 · BPMN-Definitionen bleiben die Quelle. Die 56 Bezüge sind ein Prüfbestand unter fixtures/studio. In der Live-App öffnete sich der eingebettete BPMN-Editor mit Beispiel.

21.12.2026 · Übergabe an den Autopilot. BPMN-Modell ist im Zielzweig vorhanden.
