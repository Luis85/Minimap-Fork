# 04: Sandbox-Projekte beim Beenden löschen

**What to build:** Beim Beenden der App löscht Minimap seine Sandboxes samt Worktrees und eigenen Daten; mit Änderungen oder laufender Session fragt es je Sandbox nach Löschen oder Behalten.

**Type:** task

**Blocked by:** 02, 03

**Status:** needs-triage

## Abnahmekriterien

- [ ] Gelöscht wird beim Beenden der App (Tray, Menü, Cmd+Q, Abmelden unter Windows), nicht beim Schließen eines Fensters
  - Prüfung: standard · Test des Quit-Flows: Schließen löscht nichts, Beenden löscht · manual
- [ ] Ohne Änderungen und ohne laufende Session keine Frage; sonst eine Zeile je Sandbox in der Rückfrage beim Beenden mit Zustandswörtern und der Wahl Löschen | Behalten …, vorgewählt Löschen, mit eigener laufender Session „Stoppen und löschen“; Abbrechen beendet und löscht nichts
  - Prüfung: review · Komponententest des Dialogs; E2E-Journey Beenden mit geänderter Sandbox · studio
- [ ] Minimap stoppt vor dem Löschen nur Sessions, die es selbst gestartet hat; schreibt ein Prozess außerhalb darin, bleibt die Sandbox („Bleibt“, kein Löschen) und gilt beim nächsten Start als „Nicht gelöscht“
  - Prüfung: critical · Test mit einer fremden Session im Ordner: nichts gelöscht; manuell mit `claude` im eigenen Terminal · manual
- [ ] Löschen nur innerhalb des Sandbox-Ordners und nur mit gültiger Markierung; Verknüpfungen und Junctions werden entfernt, nie verfolgt; Worktrees `<sandbox>.worktrees/` gehen mit
  - Prüfung: critical · Unit-Test mit Symlink und Junction auf einen Ordner außerhalb: Ziel bleibt unverändert · manual
- [ ] Erst Umbenennen in `.loeschen-<id>`, dann Löschen im Schritt des Beendens (höchstens 10 s); was übrig bleibt, vollendet 06
  - Prüfung: standard · Test mit langsamem Datei-Fake: Beenden wartet nicht länger als der Schritt · manual
- [ ] Mit der Sandbox gehen Minimaps eigene Daten zu ihr: Eintrag in `environments.json`, `worktrees.json`, Kostenbuch, Layouts, Markdown-Historie, Workflow-, Studio- und native Session-Dateien
  - Prüfung: review · Test über die Ports der Benutzerdaten: kein Schlüssel des Pfads bleibt · manual
- [ ] Daten der Anbieter bleiben unberührt; `docs/` nennt, was dort zurückbleibt (Transkripte, Vertrauen in `~/.claude.json`, Codex-Sitzungen)
  - Prüfung: standard · Doku gegen Entscheidung 7 lesen · manual

## Comments
