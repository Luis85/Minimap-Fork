---
references:
  - .scratch/app-rahmen/specs/tabs.md
  - docs/adr/0033-tabs-im-hauptbereich.md
---

# 94: Ein Zuhause je Session und Datei über alle Tabs

**What to build:** Eine Session, Shell oder Datei steht in höchstens einem Feld über alle Tabs. Nur der vordere Tab wird gezeichnet; Terminals in Tabs dahinter hängen ohne neues `attach` an Kachel oder Seitenleiste und kommen beim Wechsel ins Feld zurück.

**Type:** task

**Blocked by:** 92

**Status:** ready-for-agent

## Ausgangslage

Plan: Entscheidungen 3, 15, 17, Abschnitt „Zeichnen“, Risiko „Neuaufbau beim Wechsel“. Heute sucht `paneOfTerminal` (`stores/view.ts:272`) nur in der gezeigten Anordnung; `targetOf` in `EnvironmentTerminals.vue`; `adoptIds` in `layout.ts`; Fenster übergreifend `terminals.showElsewhere`.

## Abnahmekriterien

- [ ] Öffnen einer Session oder Datei, die in einem anderen Tab steht, bringt diesen Tab nach vorn und aktiviert ihr Feld; Ziehen in eine Randzone ist für sie aus, wie heute für Inhalte der Anordnung
  - Prüfung: standard · Unit-Test, E2E · manual
- [ ] Ein Wechsel des Tabs startet kein `attach` und keine Shell; die Zahl der Prozesse bleibt gleich; ein ungespeicherter Entwurf bleibt und fragt nicht
  - Prüfung: critical · E2E zählt Prozesse; Nutzer prüft in der echten App mit vier Terminal-Feldern in zwei Tabs · manual
- [ ] Wechsel zwischen zwei Workspace-Tabs mit je vier Terminal-Feldern dauert gemessen höchstens 150 ms bis zum gezeichneten Terminal; der Messwert steht im Kommentar
  - Prüfung: critical · `npm run live` misst, Nutzer bestätigt den Eindruck · manual
- [ ] Mit zwei Fenstern desselben Ordners geht eine Session, die im anderen Fenster offen ist, dorthin (`showElsewhere`)
  - Prüfung: standard · E2E · manual
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün
  - Prüfung: standard · CI grün auf dem Commit · workflow:ci

## Comments
