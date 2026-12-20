# 02: Sandbox-Projekt anlegen und öffnen

**What to build:** Ein Klick auf „Sandbox-Projekt“ auf der Startseite oder im Ordnerumschalter legt im Sandbox-Ordner einen eingerichteten Projektordner mit Git an, markiert ihn als Sandbox und öffnet ihn.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Knopf „Sandbox-Projekt“ (EN „Sandbox project“) neben „Ordner öffnen“ auf der Startseite und im Ordnerumschalter; höchstens ein primärer Knopf je Ansicht, „Ordner öffnen“ bleibt es
  - Prüfung: standard · Komponententest findet beide Knöpfe, Texte nur aus dem Katalog `sandbox` (de, en) · studio
- [ ] Der Ordner entsteht unter dem Sandbox-Ordner des Profils (Windows `%LOCALAPPDATA%\Minimap\Sandboxes\`, macOS `~/Library/Application Support/Minimap/Sandboxes/`, Linux `~/.local/share/minimap/sandboxes/`), Name `sandbox-<6 Zeichen>`, nie im Temp-Ordner des Systems
  - Prüfung: standard · Unit-Test des Pfads je System mit Fake der Plattform; ein Entwicklungsprofil bekommt einen anderen Sandbox-Ordner · manual
- [ ] Inhalt: dieselben Dateien wie „Projekt einrichten …“ in der Sprache der App (über `src/main/setup/`, kein zweiter Satz Vorlagen), `ENVIRONMENT.md` sobald ADR 0038 gemergt ist, dann `git init` und ein erster Commit
  - Prüfung: standard · Test über einen Port-Fake: Dateiliste gleich dem Plan der Einrichtung, `git log` hat genau einen Commit · manual
- [ ] Markierung `.minimap/sandbox.json` mit `version`, `id`, `createdAt`, `profile` und dem Hash des ersten Commits; gelesen mit einem Valibot-Schema, Ungültiges gilt als keine Sandbox
  - Prüfung: standard · Unit-Test mit gültiger, fehlender und kaputter Markierung · manual
- [ ] Angezeigter Name „Sandbox · <Datum> <Uhrzeit>“; das neue Fenster öffnet die Sandbox wie einen Ordner; mehrere Sandboxes nebeneinander gehen
  - Prüfung: standard · E2E-Journey: zwei Sandboxes anlegen, beide Fenster zeigen ihren Ordner · manual
- [ ] Scheitert das Anlegen (kein Git, kein Platz, keine Rechte), bleibt nichts halb liegen, und die Startseite nennt den Grund aus einer geschlossenen Menge
  - Prüfung: review · Test je Grund; Ergebnis statt Ausnahme (`reason`) · manual
- [ ] Nichts unter `~/.claude`, `~/.claude.json`, `~/.codex` oder anderen Daten der Anbieter wird geschrieben (ADR 0028)
  - Prüfung: review · Review des Diffs; Test mit Fake-Home ohne Änderungen dort · manual

## Comments
