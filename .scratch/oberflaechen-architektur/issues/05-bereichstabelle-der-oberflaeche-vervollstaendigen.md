# 05: Tabelle der Bereiche in der Ordnerregel vervollständigen

**What to build:** Die Tabelle der Bereiche in `docs/architecture.md` nennt jeden Bereichsordner, den es unter `src/renderer/src/` gibt, mit einem Satz, wofür er gebaut ist.

**Type:** task

**Status:** needs-triage

## Befund

- `docs/architecture.md:68-84`: Die Tabelle nennt `canvas`, `explorer`, `search`, `preview`, `sessions`, `terminal`, `workflow`, `studio`, `autopilot`, `setup`, `start`, `settings`, `git-bar`, `system-monitor` und `frame`. Es fehlen `agent-inbox` (`src/renderer/src/agent-inbox/`, 13 Module, 73 Einträge unter `components/agent-inbox/`), `browser` (`src/renderer/src/browser/`, 5 Module, 15 Komponenten) und `workflows` (`src/renderer/src/workflows/`, 10 Module, Komponenten in 7 Unterordnern).
- Die Ordnerregel sagt, eine Datei finde ihren Ordner über die Tabelle (Frage 2). Für diese drei Bereiche gibt es keine Antwort; wer dort etwas anlegt, muss raten.
- Der Eintrag `studio` (`docs/architecture.md:77`) nennt Prototypen und Rückmeldungen, nicht aber Interviews, Personas und Recherche, die unter `components/studio/` liegen.
- PR #49 ergänzt die Tabelle um `extensions` und `src/renderer/src/plugins/`. Wer dieses Ticket vor dem Merge baut, rechnet mit einem Konflikt in derselben Tabelle.

## Abnahmekriterien

- [ ] Jeder Ordner reiner Module unter `src/renderer/src/` (außer `app`, `stores`, `composables`, `components`, `assets`, `styles`, `errors`, `menus`, `util`) hat eine Zeile in der Tabelle.
  - Prüfung: standard · Liste der Ordner gegen die Zeilen der Tabelle abgeglichen · manual
- [ ] Die Zeile `studio` beschreibt alles, was heute unter `components/studio/` und `studio/` liegt.
  - Prüfung: standard · Inhalt des Ordners gegen den Text abgeglichen · manual
- [ ] Ein frischer Agent ohne Vorwissen ordnet fünf Dateien aus den drei neuen Bereichen nur mit dem Abschnitt „Ordnerregel der Oberfläche“ richtig ein.
  - Prüfung: review · fünf von fünf richtig · manual

## Comments
