# 57: Umgebung und Hintergrundaufgaben in der Begleitfläche

**What to build:** Ein Reiter **Umgebung** in der Begleitfläche einer Agenten-Session (`NativeWorkspace.vue`, `NativeCompanions.vue`) nach Entscheidung 6 der [Spec](../spec.md): wo die Session arbeitet, was sie im Hintergrund laufen hat und welche Dateien sie erzeugt hat, wie die Seitenleiste der Claude-Desktop-App.

**Type:** feature

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Reiter **Umgebung** steht in der Begleitfläche neben Vorschau, Änderungen und Team; die Wahl bleibt je Session gespeichert wie bei den anderen Reitern (`nativeCompanions`).
- [ ] Abschnitt **Umgebung**: Lokal, Ordner mit übergeordnetem Pfad, Branch, Repository, die übrigen Worktrees je eine Zeile mit Branch, **Anweisungen** (Datei öffnet sie, sonst **Hinzufügen**), **Gedächtnis**. Daten aus Environment-, Git-Branch- und Worktree-Store; ohne Git entfallen Branch, Repository und Worktrees.
- [ ] Zeilen öffnen ihr Ziel: Ordner im Explorer, Branch in der Git-Leiste, Repository im Browser, Anweisungen und Gedächtnis als Datei.
- [ ] Abschnitt **Hintergrundaufgaben**: Subagents und Befehle der Session, laufende zuerst mit Laufzeit und ■ zum Stoppen, beendete mit Statuswort (Fertig, Fehlgeschlagen, Gestoppt). Ohne Aufgaben kein Abschnitt.
- [ ] Abschnitt **Dateien**: was die Session angelegt, geändert oder gelöscht hat, mit Name, Ordner, Statuswort (`nativeChanges.state`) und +/−-Zeilen, unter 420 px Breite ohne Zeilenzahlen. Ein Klick öffnet die Datei (gelöschte nicht), **Änderungen prüfen** wechselt zum Reiter Änderungen. Quelle wie der Umfang „Session“ der Änderungsprüfung. Ohne Dateien kein Abschnitt.
- [ ] Alle Listen zeigen höchstens vier Einträge, den Rest hinter „n weitere anzeigen“. Lange Namen kürzen mit Auslassung; unter 820 px liegt die Begleitfläche über dem Chat.
- [ ] Texte im Katalog (de, en) unter `nativeEnvironment`; Tests für Sortierung, Kürzung und die Fälle ohne Git, ohne Anweisungen, ohne Aufgaben, ohne Dateien.

## Offene Fragen

- Datenquelle der Hintergrundaufgaben: Welche Laufzeit meldet Subagents und Hintergrundbefehle (Claude Code, Codex App-Server), und wie wird Stoppen bestätigt?
- Ort: Nur „Lokal“, solange Sessions nicht entfernt laufen?

## Comments

Clickdummy: [prototype/umgebung](../prototype/umgebung/README.md) (`npm run clickdummy -- native-agent-sessions/umgebung`).
