# 08: Knopf und Dialog „Autopilot“

**What to build:** Der Knopf „Autopilot“ im Kopf von „Alle Sessions“ zeigt den Zustand als Wort und öffnet den Dialog, in dem der Autopilot eingestellt und ein- und ausgeschaltet wird.

**Type:** task

**Blocked by:** 01, 04, 05, 07

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q19, Q20, Abschnitt „Dialog ‚Autopilot‘“ und das Ergebnis des Clickdummys (01).

## Abnahmekriterien

- [ ] Knopf vor „Beendet (n)“ in `OverviewTop.vue`, Zustand als Wort: „Autopilot aus“, „Autopilot · n läuft · m bereit“, „Autopilot angehalten“ (Q20).
- [ ] Dialog nach dem Clickdummy: Ein/Aus, Auslöserspalte, Features oder Epics, Gleichzeitigkeit, Vorlage je Einstieg, Modell, Effort, Berechtigungsmodus.
- [ ] Laufende, wartende und hängengebliebene Tickets mit „Erneut starten“; die letzten Läufe aus dem Verlauf.
- [ ] Alle Texte aus dem Katalog in Deutsch und Englisch, „Autopilot“ in beiden Sprachen (Q19); keine erklärenden Hinweissätze.
- [ ] Mit der Tastatur bedienbar.
- [ ] Unit-Tests (dom) für Zustandswort und Dialog; e2e für Einschalten und Ausschalten.

## Comments
