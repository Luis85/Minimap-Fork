---
stage: build
---

# 09: Sandbox-Projekte beim Beenden löschen, mit Rückfrage

**What to build:** Beim Beenden der App löscht Minimap seine Sandboxes über den Baustein aus 04; mit Änderungen oder laufender Session fragt die vorhandene Rückfrage beim Beenden je Sandbox nach Löschen oder Behalten.

Plan: [Entscheidungen](../specs/sandbox-projekt.md) 8, 9, 10, 12, 20, 24, 25; Clickdummy-Zustand `beenden`; [ADR 0045](../../../docs/adr/0045-sandbox-projekte-im-eigenen-ordner.md).

**Type:** task

**Blocked by:** 03, 04, 05

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Gelöscht wird beim Beenden der App (Tray, Menü, Cmd+Q), nicht beim Schließen eines Fensters
  - Prüfung: standard · Test des Quit-Flows: Schließen löscht nichts, Beenden ruft den Baustein · manual
- [ ] Ohne Änderungen und ohne laufende Session keine Frage. Sonst stehen die Sandboxes als Zeilen in der vorhandenen Rückfrage (`QuitQuestionDialog`, eine Rückfrage, nicht zwei) neben Sessions, Shells und Arbeit von Erweiterungen: Zustandswörter, Wahl Löschen | Behalten …, vorgewählt Löschen, mit eigener laufender Session „Stoppen und löschen“; eine Sandbox mit fremdem Schreiber steht mit „Bleibt“ ohne Wahl; Abbrechen beendet und löscht nichts. Ungespeicherte Dateien fragt jedes Fenster wie bisher zuerst
  - Prüfung: review · Komponententest mit Sessions, Shells und Sandboxes zugleich; Screenshot wie Clickdummy-Zustand `beenden` · studio
- [ ] Wo nicht gefragt werden kann (`session-end` unter Windows, kein Fenster mit bereiter Oberfläche), löscht Minimap nur Unverändertes ohne laufende Session; Geändertes bleibt und ist beim nächsten Start „Verwaist“
  - Prüfung: critical · Test des Quit-Flows mit `session-end` und ohne Fenster: geänderte Sandbox bleibt · manual
- [ ] Gelöscht wird nach dem Leeren der Terminals (`quit-drain`), mit der Frist des Schritts (10 s)
  - Prüfung: standard · Test der Reihenfolge der Schritte · manual
- [ ] „Behalten …“: Der Ordnerdialog kommt vor den Schritten des Beendens; das Verschieben (05) läuft davor und ohne die Frist, mit dem Wort „Wird verschoben“; Abbrechen im Ordnerdialog bricht das Beenden ab
  - Prüfung: review · Test mit Fake-Dialog und langsamem Verschieben · manual
- [ ] Texte nur aus dem Katalog `sandbox` (de, en), ohne Erklärsatz
  - Prüfung: standard · Lint der Texte, Review · manual

## Comments

- 2026-12-20: Neu geschnitten aus dem früheren Ticket 04 (Entscheidung 25).
- Prüfung von Hand vor dem Schließen: unter Windows abmelden mit geänderter Sandbox; sie steht beim nächsten Start als „Verwaist“.
- 2026-12-20: Übergabe an den Autopilot.
- 2026-12-22: Gebaut in Welle 4 (aea70f293 bis 9f59b3da6), Prüfung am Ende. Verwaiste aus einem früheren Lauf stehen nicht in der Rückfrage, sie warten auf der Startseite (Entscheidung 11). Offen bis dahin: Abmelden unter Windows, „Behalten …“ auf ein anderes Laufwerk, Beenden aus dem Tray ohne Fenster.
