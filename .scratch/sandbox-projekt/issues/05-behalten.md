# 05: Sandbox-Projekt behalten

**What to build:** „Behalten …“ verschiebt eine Sandbox an einen gewählten Ort und macht sie zu einem gewöhnlichen Ordner.

**Type:** task

**Blocked by:** 02, 04

**Status:** needs-triage

## Abnahmekriterien

- [ ] „Behalten …“ in der Rückfrage beim Beenden und auf der Karte einer verwaisten Sandbox öffnet den Ordnerdialog des Systems; Abbrechen dort lässt alles, wie es war
  - Prüfung: standard · Komponententest; E2E mit Fake-Dialog · studio
- [ ] Die Sandbox zieht samt Worktrees an den Ort (über Laufwerke hinweg Kopieren, Prüfen, dann Löschen); Git-Worktrees werden mit `git worktree repair` neu verbunden; die Markierung wird entfernt
  - Prüfung: critical · Test auf zwei Laufwerken bzw. Volumes; `git worktree list` stimmt danach · manual
- [ ] Der neue Ordner steht ohne Chip in „Zuletzt geöffnet“; Minimaps Daten zum alten Pfad werden gelöscht wie in 04, nicht mitgenommen
  - Prüfung: standard · Unit-Test der Liste und der Ports · manual
- [ ] Existiert das Ziel schon oder läuft eine Session in der Sandbox, verschiebt Minimap nicht und nennt den Grund
  - Prüfung: review · Test je Grund · manual

## Comments
