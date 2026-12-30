# 02: Recherche: Befehle durch das Betriebssystem abschotten

**What to build:** Eine Recherche zeigt je Betriebssystem, womit sich ein Befehl auf den Projektordner und ein erlaubtes Netz begrenzen lässt und was das kostet.

Plan: [Rechte und Werkzeuge der Agenten](../spec.md)

**Type:** research

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Für Linux, macOS und Windows ist je mindestens ein Weg beschrieben: was er begrenzt (Dateien, Netz, Prozesse), was der Nutzer dafür installieren oder erlauben muss und wo er versagt. Jede Aussage hat eine Quelle.
  - Prüfung: review · Bericht unter `research/02/` · manual
- [ ] Geprüft ist, ob sich die Abschottung nutzen lässt, die Claude Code und Codex mitbringen.
  - Prüfung: review · Bericht · manual
- [ ] Unter Linux zeigt ein Versuch, dass ein abgeschotteter Befehl im Projekt schreibt, außerhalb aber weder schreibt noch Zugangsdaten liest. Die zusätzliche Startzeit ist gemessen.
  - Prüfung: critical · Skript und Ausgabe · manual
- [ ] Üblicher Alltag ist geprüft: `git`, `npm install` und ein Testlauf. Was dabei scheitert, steht im Bericht.
  - Prüfung: review · Ausgabe · manual
- [ ] Der Bericht empfiehlt einen Weg je System und eine Reihenfolge.
  - Prüfung: review · Entscheidung des Nutzers · Nutzer

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
