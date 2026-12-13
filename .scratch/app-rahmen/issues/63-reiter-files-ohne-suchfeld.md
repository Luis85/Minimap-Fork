---
references:
  - .scratch/suche/specs/app-suche.md
  - .scratch/app-rahmen/issues/31-seitenleiste-unter-der-titelzeile.md
---

# 63: Reiter „Files“ ohne Suchfeld

**What to build:** Der Reiter „Files“ der Seitenleiste verliert das Feld „Datei suchen“ über dem Baum. Seit es die Suche für die ganze App gibt (Lupe in der Titelzeile, Mod+K, Mod+P), ist es doppelt. „Alle zuklappen“ steht danach oben rechts wie im Reiter „Work“, und `/` im Reiter öffnet die Suche mit „Dateien“.

**Type:** task

**Status:** ready-for-agent

## Entscheidungen (Nutzer, 2026-12-13)

- Das Feld „Datei suchen“ (ein Knopf im Aussehen eines Suchfelds, `ExplorerSearchHeader.vue`) entfällt ersatzlos.
- Mod+P, die Lupe und „Datei suchen …“ im Menü „Datei“ bleiben und öffnen die Suche wie bisher mit „Dateien“.
- `/` im Reiter „Files“ öffnet die Suche mit „Dateien“, wie `/` im Reiter „Work“ mit „Sessions“ (suche, Q2 und Q27). Im Baum springt `/` nicht mehr per Tippen, kein Dateiname enthält `/`.

## Abnahmekriterien

- [ ] Über dem Datei-Baum steht kein Feld und kein Knopf „Datei suchen“ mehr; die Texte `searchFile` und `searchFileShortcut` sind aus beiden Katalogen entfernt.
- [ ] „Alle zuklappen“ steht im Reiter „Files“ oben rechts in derselben Zeile und Gestalt wie im Reiter „Work“.
- [ ] Der Hinweis „Ordner werden gelesen …“ erscheint weiter über dem Baum, solange gelesen wird.
- [ ] `/` irgendwo im Reiter „Files“, auch auf einer Zeile des Baums, öffnet die Suche mit „Dateien“; nicht beim Tippen in einem Feld (Unit-Test).
- [ ] Mod+P und „Datei suchen …“ im Menü öffnen die Suche weiter mit „Dateien“ (E2E).
- [ ] Unit- und E2E-Tests, die den Knopf erwarteten, sind angepasst.

## Comments
