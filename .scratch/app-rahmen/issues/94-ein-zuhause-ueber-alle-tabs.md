---
references:
  - .scratch/app-rahmen/specs/tabs.md
  - docs/adr/0040-tabs-im-hauptbereich.md
---

# 94: Ein Zuhause je Session und Datei über alle Tabs

**What to build:** Eine Session, Shell oder Datei steht in höchstens einem Feld über alle Tabs. Gezeichnet wird der vordere Tab, dazu bleibt der zuletzt gezeigte Workspace-Tab hinter einer Seite montiert; Terminals in Tabs dahinter hängen ohne neues `attach` an Kachel oder Seitenleiste. Entwürfe in Dateien und Canvas überstehen den Wechsel ohne Rückfrage.

**Type:** task

**Blocked by:** 92

**Status:** ready-for-agent

## Ausgangslage

Plan: Entscheidungen 3, 15, 17, 20, 21, 22, 23, 26, Abschnitt „Zeichnen“, Risiko „Neuaufbau beim Wechsel“. Heute sucht `paneOfTerminal` (`stores/view.ts:272`) nur in der gezeigten Anordnung; `targetOf` in `EnvironmentTerminals.vue`; `adoptIds` in `layout.ts`; Fenster übergreifend `terminals.showElsewhere`.

## Abnahmekriterien

- [ ] Öffnen einer Session oder Datei, die in einem anderen Tab steht, bringt diesen Tab nach vorn und aktiviert ihr Feld; Ziehen in eine Randzone ist für sie aus, wie heute für Inhalte der Anordnung
  - Prüfung: standard · Unit-Test, E2E · manual
- [ ] Ein Wechsel des Tabs startet kein `attach` und keine Shell; die Zahl der Prozesse bleibt gleich
  - Prüfung: critical · E2E zählt Prozesse und `attach`-Aufrufe über mehrere Wechsel · manual
- [ ] Workspace → Tab mit Seite → zurück baut die Felder nicht neu auf (der Workspace blieb montiert, wie app-rahmen/43)
  - Prüfung: standard · Komponententest zählt Montagen · manual
- [ ] Ein ungespeicherter Entwurf in Datei oder Canvas übersteht den Wechsel zwischen zwei Workspace-Tabs ohne Rückfrage und ist danach unverändert da (je Pfad gehalten); Vorschau- und Canvas-Slot folgen dem neuen Feld; erst Schließen des Tabs fragt, einmal für alle seine ungespeicherten Dateien (Entscheidung 21)
  - Prüfung: critical · Store-Test der Wächter und E2E mit geänderter Markdown-Datei · manual
- [ ] Ein Wechsel zwischen zwei Workspace-Tabs mit je vier Terminal-Feldern zeichnet das erste Bild in unter 100 ms; der Messwert steht im Kommentar. Wird das verfehlt, bleiben die zwei zuletzt benutzten Workspace-Tabs montiert (Entscheidung 26)
  - Prüfung: critical · Messung mit `npm run live` in der echten App, Wert im Kommentar · manual
- [ ] Neue Session, neues Terminal, Cmd+P, „Daneben öffnen“ und Session aus einem Ticket landen nach Entscheidung 22: Workspace-Tab vorn → neues Feld dort; Seite oder loser Tab vorn → loser Tab; „Daneben öffnen“ im losen Tab macht ihn zum Workspace-Tab
  - Prüfung: standard · Store-Test je Weg · manual
- [ ] Ein Link in einem festen Tab mit Seite öffnet sein Ziel im losen Tab (Entscheidung 23)
  - Prüfung: standard · Store-Test · manual
- [ ] Mit zwei Fenstern desselben Ordners geht eine Session, die im anderen Fenster offen ist, dorthin (`showElsewhere`)
  - Prüfung: standard · E2E · manual
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün
  - Prüfung: standard · CI grün auf dem Commit · manual

## Comments
- 2026-12-20: Prüfung von Hand nach dem Bau (Nutzer): vier Terminal-Felder in zwei Tabs wechseln, Eindruck des Tempos; geänderte Markdown-Datei und Canvas über einen Wechsel.
- 2026-12-20: Übergabe an den Autopilot.
