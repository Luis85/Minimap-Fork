---
references:
  - .scratch/app-rahmen/specs/tabs.md
  - docs/adr/0033-tabs-im-hauptbereich.md
---

# 94: Ein Zuhause je Session und Datei über alle Tabs

**What to build:** Eine Session, Shell oder Datei steht in höchstens einem Feld über alle Tabs. Gezeichnet wird der vordere Tab, dazu bleibt der zuletzt gezeigte Workspace-Tab hinter einer Seite montiert; Terminals in Tabs dahinter hängen ohne neues `attach` an Kachel oder Seitenleiste. Entwürfe in Dateien und Canvas überstehen den Wechsel ohne Rückfrage.

**Type:** task

**Blocked by:** 92

**Status:** needs-info — wartet auf die Bestätigung von Entscheidung 3 (montiert lassen) im Plan

## Ausgangslage

Plan: Entscheidungen 3, 15, 17, Abschnitt „Zeichnen“, Risiko „Neuaufbau beim Wechsel“. Heute sucht `paneOfTerminal` (`stores/view.ts:272`) nur in der gezeigten Anordnung; `targetOf` in `EnvironmentTerminals.vue`; `adoptIds` in `layout.ts`; Fenster übergreifend `terminals.showElsewhere`.

## Abnahmekriterien

- [ ] Öffnen einer Session oder Datei, die in einem anderen Tab steht, bringt diesen Tab nach vorn und aktiviert ihr Feld; Ziehen in eine Randzone ist für sie aus, wie heute für Inhalte der Anordnung
  - Prüfung: standard · Unit-Test, E2E · manual
- [ ] Ein Wechsel des Tabs startet kein `attach` und keine Shell; die Zahl der Prozesse bleibt gleich
  - Prüfung: critical · E2E zählt Prozesse; Nutzer prüft in der echten App mit vier Terminal-Feldern in zwei Tabs · manual
- [ ] Workspace → Tab mit Seite → zurück baut die Felder nicht neu auf (der Workspace blieb montiert, wie app-rahmen/43)
  - Prüfung: standard · Komponententest zählt Montagen · manual
- [ ] Ein ungespeicherter Entwurf in Datei oder Canvas übersteht den Wechsel zwischen zwei Workspace-Tabs ohne Rückfrage und ist danach unverändert da; Vorschau- und Canvas-Slot folgen dem neuen Feld; erst Schließen des Tabs fragt
  - Prüfung: critical · Store-Test der Wächter; Nutzer prüft mit einer geänderten Markdown-Datei und einer Canvas · manual
- [ ] Die Dauer eines Wechsels zwischen zwei Workspace-Tabs mit je vier Terminal-Feldern ist gemessen und steht im Kommentar; der Nutzer legt danach die Grenze fest
  - Prüfung: critical · Messung in der echten App, Nutzer bestätigt den Eindruck · manual
- [ ] Mit zwei Fenstern desselben Ordners geht eine Session, die im anderen Fenster offen ist, dorthin (`showElsewhere`)
  - Prüfung: standard · E2E · manual
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün
  - Prüfung: standard · CI grün auf dem Commit · manual

## Comments
