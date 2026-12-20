# 04: Sandbox-Projekte beim Beenden löschen

**What to build:** Beim Beenden der App löscht Minimap seine Sandboxes samt Worktrees und eigenen Daten; mit Änderungen oder laufender Session fragt es je Sandbox nach Löschen oder Behalten.

**Type:** task

**Blocked by:** 02, 03

**Status:** needs-triage

## Abnahmekriterien

- [ ] Gelöscht wird beim Beenden der App (Tray, Menü, Cmd+Q), nicht beim Schließen eines Fensters
  - Prüfung: standard · Test des Quit-Flows: Schließen löscht nichts, Beenden löscht · manual
- [ ] Wo nicht gefragt werden kann (Abmelden oder Herunterfahren unter Windows über `session-end`, kein Fenster mit bereiter Oberfläche), löscht Minimap nur unveränderte Sandboxes ohne laufende Session; geänderte bleiben und heißen beim nächsten Start „Verwaist“ (06)
  - Prüfung: critical · Test des Quit-Flows mit `session-end` und ohne Fenster: geänderte Sandbox bleibt · manual
- [ ] Eine Rückfrage, nicht zwei: Die Zeilen der Sandboxes stehen in der vorhandenen Rückfrage beim Beenden (QuitQuestionDialog), neben laufenden Sessions, Shells mit laufendem Programm und ungespeicherten Dateien; ungespeicherte Dateien fragt jedes Fenster wie bisher zuerst
  - Prüfung: review · Komponententest mit Sessions, Shells und Sandboxes zugleich · studio
- [ ] Ohne Änderungen und ohne laufende Session keine Frage; sonst eine Zeile je Sandbox in der Rückfrage beim Beenden mit Zustandswörtern und der Wahl Löschen | Behalten …, vorgewählt Löschen, mit eigener laufender Session „Stoppen und löschen“; Abbrechen beendet und löscht nichts
  - Prüfung: review · Komponententest des Dialogs; E2E-Journey Beenden mit geänderter Sandbox · studio
- [ ] Minimap stoppt vor dem Löschen nur Sessions, die es selbst gestartet hat; schreibt ein Prozess außerhalb darin, bleibt die Sandbox („Bleibt“, kein Löschen) und gilt beim nächsten Start als „Nicht gelöscht“
  - Prüfung: critical · Test mit einer fremden Session im Ordner: nichts gelöscht; manuell mit `claude` im eigenen Terminal · manual
- [ ] Löschen nur innerhalb des Sandbox-Ordners und nur mit gültiger Markierung; Verknüpfungen und Junctions werden entfernt, nie verfolgt; Worktrees `<sandbox>.worktrees/` gehen mit
  - Prüfung: critical · Unit-Test mit Symlink und Junction auf einen Ordner außerhalb: Ziel bleibt unverändert · manual
- [ ] Gelöscht wird erst nach dem Leeren der Terminals (`quit-drain`), wenn Watcher, Shells und Git die Sandbox losgelassen haben: erst Umbenennen in `.loeschen-<id>`, dann Löschen im Schritt des Beendens (höchstens 10 s); was übrig bleibt, vollendet 06. Scheitert schon das Umbenennen (unter Windows ein offenes Handle), bleibt die Sandbox und heißt beim nächsten Start „Nicht gelöscht“
  - Prüfung: critical · Test mit langsamem Datei-Fake und mit gesperrter Datei unter Windows: Beenden wartet nicht länger als der Schritt, nichts halb gelöscht außerhalb von `.loeschen-<id>` · manual
- [ ] „Behalten …“ beim Beenden: Der Ordnerdialog kommt vor den Schritten des Beendens, das Verschieben (05) läuft vor ihnen und ohne die Grenze von 10 s, mit dem Wort „Wird verschoben“; Abbrechen im Ordnerdialog bricht das Beenden ab
  - Prüfung: review · E2E mit großem Ordner auf einem anderen Volume · manual
- [ ] Mit der Sandbox gehen Minimaps eigene Daten zu ihr: Eintrag in `environments.json`, `worktrees.json`, Kostenbuch, Layouts, Markdown-Historie, Workflow-, Studio- und native Session-Dateien
  - Prüfung: review · Test über die Ports der Benutzerdaten: kein Schlüssel des Pfads bleibt · manual
- [ ] Daten der Anbieter bleiben unberührt; `docs/` nennt, was dort zurückbleibt (Transkripte, Vertrauen in `~/.claude.json`, Codex-Sitzungen)
  - Prüfung: standard · Doku gegen Entscheidung 7 lesen · manual

## Comments
