---
stage: build
---

# 57: Umgebung und Dateien in der Begleitfläche

**What to build:** Ein Reiter **Umgebung** in der Begleitfläche einer Agenten-Session (`NativeWorkspace.vue`, `NativeCompanions.vue`): wo die Session arbeitet und welche Dateien sie erzeugt hat, wie die Seitenleiste der Claude-Desktop-App. Die Hintergrundaufgaben folgen in 58.

**Plan:** Entscheidungen 6 und 7 der [Spec](../spec.md); Entwurf `NativeEnvironment.vue` im [Clickdummy](../prototype/umgebung/README.md), ohne den Abschnitt Hintergrundaufgaben.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Der Reiter **Umgebung** steht in der Begleitfläche neben Vorschau, Änderungen und Team (`Companion` in `use-native-desk.ts`); die Wahl bleibt je Session gespeichert wie bei den anderen Reitern (`nativeCompanions`).
  - Prüfung: standard · Komponententest: Reiter wählen, Fläche neu einhängen, Reiter bleibt gewählt · studio
- [ ] Abschnitt **Umgebung**: „Lokal“, Ordner mit übergeordnetem Pfad, Branch, Repository, die übrigen Worktrees je eine Zeile mit Branch, **Anweisungen**, **Gedächtnis**. Daten aus Environment-, Git-Branch- und Worktree-Store; ohne Git entfallen Branch, Repository und Worktrees.
  - Prüfung: standard · Komponententests mit Fakes: mit Git, ohne Git, Session im Worktree · studio
- [ ] **Anweisungen** zeigt die Datei `AGENTS.md` oder `CLAUDE.md` im Ordner der Session und öffnet sie; fehlt beides, öffnet **Hinzufügen** eine neue `AGENTS.md` im Editor, geschrieben erst beim Speichern. **Gedächtnis** steht nur, wenn der Anbieter einen Gedächtnisordner des Projekts hat (Claude Code), und öffnet dessen `MEMORY.md`; Minimap schreibt dort nichts.
  - Prüfung: standard · Tests: Datei vorhanden, fehlend, Codex ohne Gedächtnis; kein Schreibzugriff ohne Speichern · studio
- [ ] Zeilen öffnen ihr Ziel: Ordner im Explorer, Branch in der Git-Leiste, Repository im Browser.
  - Prüfung: standard · Komponententest: Klick ruft die jeweilige Aktion · studio
- [ ] Abschnitt **Dateien**: was die Session angelegt, geändert oder gelöscht hat, aus derselben Abfrage wie der Umfang „Session“ der Änderungsprüfung (`use-native-changes.ts`), mit Name, Ordner, Statuswort (`nativeChanges.state`) und +/−-Zeilen, unter 420 px Breite ohne Zeilenzahlen. Ein Klick öffnet die Datei (gelöschte nicht), **Änderungen prüfen** wechselt zum Reiter Änderungen. Ohne Dateien kein Abschnitt.
  - Prüfung: standard · Komponententests: Liste, gelöschte Datei, leer, Wechsel zu Änderungen · studio
- [ ] Beide Listen zeigen höchstens vier Einträge, den Rest hinter „n weitere anzeigen“. Lange Namen kürzen mit Auslassung; unter 820 px liegt die Begleitfläche über dem Chat.
  - Prüfung: standard · Reine Logik als `*.node.test.ts` (Kürzung, Sortierung), Breiten mit `npm run live` · studio
- [ ] Texte im Katalog (de, en) unter `nativeEnvironment`; keine erklärenden Sätze.
  - Prüfung: standard · Lint-Test „feste Texte“ grün · studio

## Comments

Clickdummy: [prototype/umgebung](../prototype/umgebung/README.md) (`npm run clickdummy -- native-agent-sessions/umgebung`), vom Nutzer am 2026-12-19 angenommen.

2026-12-19: Übergabe an den Autopilot.

Entscheidung im Lauf, 2026-12-22: Die Zeile Ordner (und die Worktree-Zeilen) zeigt den Ordner im eigenen Dateibaum von Minimap (`useExplorerStore().showEntry`), nicht im Dateimanager des Systems. Ordner außerhalb der Umgebung sind nicht wählbar.

Entscheidung im Lauf, 2026-12-22: **Hinzufügen** öffnet eine neue `AGENTS.md` im Ordner der Session im normalen Editor, als leere Datei, die es noch nicht gibt (`useEditingStore().startNewFile`, `createEditModel().startNew`). Geschrieben wird erst beim Speichern, mit `expectedHash: null`: Entsteht die Datei inzwischen, überschreibt das Speichern sie nicht still, sondern meldet die Änderung von außen wie jeder Editor.

2026-12-22: Gebaut in Welle 1 (implement-feature auf PR #165), Commits 4fe44a13b..1ed718516, zusammengeführt in c67e53514. Prüfung am Ende.

Entscheidung im Lauf, 2026-12-22: Der Reiter heißt in der Oberfläche **Umgebung** (en Environment), als einzige Ausnahme zur Glossarregel „Ordner“; GLOSSARY.md nennt die Ausnahme und den Begriff **Begleitfläche**.

2026-12-22: Spec-, Integrations- und Standardprüfung (je ein unabhängiger Prüfer) ohne P0; alle P1 und die P2 bis auf das Zählen mehrerer Felder mit derselben neuen Datei behoben (64972ddbb..8eb4b02fa, zusammengeführt in 3aeb7a206).
