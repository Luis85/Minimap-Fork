---
stage: build
---

# 10: Regelgraph visuell bearbeiten

**What to build:** Ein Graph zeigt typisierte Anschlüsse und Ergebniswege. Nutzer können Bausteine verbinden, trennen, ergänzen, entfernen und als wiederverwendbare Gruppe speichern.

**Type:** task

**Plan:** [Entscheidungen D1, D3, D10](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 08, 09, 36

**Status:** ready-for-agent

## Umsetzungsschnitt

Vue-Flow und vorhandene Canvas-Bedienung wiederverwenden. Der Prüffall verbindet Titel, Verweis und Status, gruppiert die Auswahl und öffnet sie nach dem Speichern erneut. Nur deklarative Bausteine zulassen. Fachliche Gleichheit ignoriert Position und Zoom.

## Abnahmekriterien

- [ ] Eine neue Prüfung entsteht aus Titel, Zielverweis und Status ohne Code. Unverträgliche Typen und unbeschränkte Zyklen zeigen vor dem Start den konkreten Fehler.
  - Prüfung: standard · Die ungültige Kante bleibt mit Fehler am Anschluss markiert · studio
- [ ] Tastatur und Listenansicht erreichen dieselben Bearbeitungen. Ein verschobener Knoten ändert keine fachliche Revision.
  - Prüfung: standard · Der Tastaturweg führt zu derselben gespeicherten Gruppe · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Test mit eigenem Prüfauftrag, ungültiger Kante, Gruppierung, Rücknahme und erneutem Öffnen · studio

## Comments

21.12.2026 · 3581faa04 und 909d15093 · Der Editor unterstützt lineare Prüfketten per Graph und Liste. Gruppen sind im Projekt speicherbar. Freie Testgraphen haben keine produktiven Wirkungen.

21.12.2026 · Übergabe an den Autopilot. Schema aus 36, vorhandene Canvas-Bedienung.
