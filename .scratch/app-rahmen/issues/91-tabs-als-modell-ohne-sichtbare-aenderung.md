---
stage: build
references:
  - .scratch/app-rahmen/specs/tabs.md
  - docs/adr/0046-tabs-im-hauptbereich.md
---

# 91: Tabs als Modell, ohne sichtbare Änderung

**What to build:** Ein reines Modul hält die Tabs eines Fensters (geordnete Liste, vorderer Tab, Art `workspace` / `loose` / `kept`, `View` je Tab), und der View-Store arbeitet über den vorderen Tab. Mit genau einem Tab verhält sich die App wie heute; keine Leiste, keine sichtbare Änderung.

**Type:** task

**Status:** ready-for-agent

## Ausgangslage

Plan: [Tabs im Hauptbereich](../specs/tabs.md), Entscheidungen 1, 3, 5, 15, Abschnitt „Modell“. Heute `Frame{view, parked}` in `main-view.ts` und `stores/view.ts`; `parked` bleibt in diesem Ticket, damit nichts sichtbar ändert. Ereignisse: Tab öffnen, schließen, nach vorn, ersetzen (loser Tab), behalten, verschieben, Inhalt finden (`tabOf(content | viewKey)`).

## Abnahmekriterien

- [ ] Modul `frame/tabs.ts` ohne Vue: öffnen, schließen (Platz an den rechten, sonst linken Nachbarn), nach vorn, umordnen, loser Tab ersetzt sich selbst, höchstens ein loser Tab, `tabOf` findet Session, Datei und Seite über alle Tabs
  - Prüfung: review · Unit-Tests decken jede Regel und den Fall „letzter Tab“ ab · manual
- [ ] Der View-Store liest und schreibt die `View` des vorderen Tabs; mit einem Tab sind alle bestehenden Unit-Tests und E2E unverändert grün
  - Prüfung: review · keine Test-Anpassung außer Importen · manual
- [ ] Schließen des letzten Tabs ergibt die Session-Übersicht im losen Tab (Entscheidung 16)
  - Prüfung: standard · Unit-Test · manual
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün
  - Prüfung: standard · CI grün auf dem Commit · manual

## Comments
- 2026-12-20: Übergabe an den Autopilot.
- 2026-12-22: Gebaut in Welle 1 (Commits d22536bfd, 75ce3db70, f79d17e2d; Merge a880613ee), Prüfung am Ende. Neu: `frame/tabs.ts` (30 Tests), Store schreibt die View des vorderen Tabs (4 Tests), kein bestehender Test geändert; `quality:change` ohne Befund. Volle Typprüfung (vue-tsc) und oxlint liefen lokal aus Speichermangel nicht, kommen aus der CI.
