---
stage: build
---

# 05: Sandbox-Projekt behalten

**What to build:** „Behalten …“ verschiebt eine Sandbox an einen gewählten Ort und macht sie zu einem gewöhnlichen Ordner; ein Baustein im Hauptprozess, den 06 und 09 aufrufen.

Plan: [Entscheidungen](../specs/sandbox-projekt.md) 10, 13, 20, 24; [ADR 0048](../../../docs/adr/0048-sandbox-projekte-im-eigenen-ordner.md).

**Type:** task

**Blocked by:** 02, 04

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Der Aufruf nimmt einen Zielpfad aus dem Ordnerdialog des Systems; Abbrechen dort ändert nichts
  - Prüfung: standard · Test mit Fake-Dialog · manual
- [ ] Die Sandbox zieht samt Worktrees an den Ort: Umbenennen auf demselben Laufwerk, bei `EXDEV` Kopieren, Prüfen, dann Löschen der Quelle über den Baustein aus 04; `git worktree repair` verbindet die Worktrees neu; die Markierung wird entfernt
  - Prüfung: critical · Test mit Datei-Fake, der beim Umbenennen `EXDEV` liefert; danach stimmt `git worktree list` · manual
- [ ] Der neue Ordner steht ohne Sandbox-Kennzeichen in „Zuletzt geöffnet“; Minimaps Daten zum alten Pfad werden gelöscht wie in 04, nicht mitgenommen
  - Prüfung: standard · Unit-Test der Liste und der Ports · manual
- [ ] Ergebnis statt Ausnahme: existiert das Ziel schon, läuft eine Session in der Sandbox oder scheitert das Kopieren, verschiebt Minimap nicht (Quelle unverändert) und nennt den Grund aus einer geschlossenen Menge
  - Prüfung: review · Test je Grund; nach Abbruch beim Kopieren bleibt die Quelle vollständig · manual

## Comments

- Prüfung von Hand vor dem Schließen: eine Sandbox mit Worktree auf ein zweites echtes Laufwerk behalten.
- 2026-12-20: Übergabe an den Autopilot.
- 2026-12-22: Gebaut in Welle 3 (e927c521a bis 06342366d), Prüfung am Ende. Offen bis dahin: Behalten auf ein zweites echtes Laufwerk von Hand; macOS mit exFAT ungeprüft.
