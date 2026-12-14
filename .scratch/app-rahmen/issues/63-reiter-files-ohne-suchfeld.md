---
stage: verify
references:
  - .scratch/suche/specs/app-suche.md
  - .scratch/app-rahmen/issues/31-seitenleiste-unter-der-titelzeile.md
---

# 63: Reiter „Files“ ohne Suchfeld

**What to build:** Der Reiter „Files“ der Seitenleiste verliert das Feld „Datei suchen“ über dem Baum. Seit es die Suche für die ganze App gibt (Lupe in der Titelzeile, Mod+K, Mod+P), ist es doppelt. „Alle zuklappen“ steht danach allein oben rechts über dem Baum, und `/` im Reiter öffnet die Suche mit „Dateien“.

**Type:** task

**Status:** resolved

## Entscheidungen (Nutzer, 2026-12-13)

- Das Feld „Datei suchen“ (ein Knopf im Aussehen eines Suchfelds, `ExplorerSearchHeader.vue`) entfällt ersatzlos.
- Mod+P, die Lupe und „Datei suchen …“ im Menü „Datei“ bleiben und öffnen die Suche wie bisher mit „Dateien“.
- `/` im Reiter „Files“ öffnet die Suche mit „Dateien“, wie `/` im Reiter „Work“ mit „Sessions“ (suche, Q2 und Q27). Im Baum springt `/` nicht mehr per Tippen, kein Dateiname enthält `/`.

## Abnahmekriterien

- [x] Über dem Datei-Baum steht kein Feld und kein Knopf „Datei suchen“ mehr; die Texte `searchFile` und `searchFileShortcut` sind aus beiden Katalogen entfernt.
- [x] „Alle zuklappen“ steht im Reiter „Files“ oben rechts über dem Baum, rechtsbündig mit dem Knopf am Ende der Zeile „Inbox“ im Reiter „Work“ (suche/07).
- [x] Der Hinweis „Ordner werden gelesen …“ erscheint weiter über dem Baum, solange gelesen wird.
- [x] `/` irgendwo im Reiter „Files“, auch auf einer Zeile des Baums, öffnet die Suche mit „Dateien“; nicht beim Tippen in einem Feld (Unit-Test).
- [x] Mod+P und „Datei suchen …“ im Menü öffnen die Suche weiter mit „Dateien“ (E2E).
- [x] Unit- und E2E-Tests, die den Knopf erwarteten, sind angepasst.

## Comments

**2026-12-13, Umsetzung (Branch `worktree-app-rahmen-63-files-ohne-suche`):**

- `ExplorerSearchHeader.vue` heißt jetzt `ExplorerHeader.vue` und trägt nur noch den Platz `tools` (oben rechts, Gestalt wie `.tools` in `SessionTree.vue`) und den Ladehinweis. `/` im Datei-Baum springt nicht mehr per Tippen (`jumpsByTyping` in `explorer/explorer-navigation.ts`), die Seitenleiste öffnet damit die Suche mit „Dateien“.
- Geprüft: alle Schritte von `npm run check` grün (deps, format, typecheck, oxlint, Unit-Tests 9565 bestanden, build, budget, quality), `npm run quality:change` ohne neuen oder verschlechterten Befund. **Abweichung:** `eslint .` lief in `npm run check` auf diesem Rechner aus dem Speicher (rund 3 GB frei, bekannt); ESLint lief deshalb mit `--max-old-space-size=3072` nur über die geänderten Dateien, ohne Befund. Den vollen ESLint-Lauf deckt die CI.
- E2E (Stufe fake, gefiltert): `18-datei-suchen` (4 Fälle, darunter `/` im Baum und „Datei suchen …“ im Menü) und der Fall aus `03-explorer-loeschen` bestanden, unter Linux. Mod+P selbst prüft die E2E nur über den Menüeintrag mit seinem Kürzel; echte Tasten erreichen das Menü von macOS nicht. Nicht von Hand in der laufenden App angesehen.

**2026-12-13, nach dem Merge von `origin/main` (PR #48, #51):** suche/07 hat „Alle zuklappen“ im Reiter „Work“ an das Ende der Zeile „Inbox“ gesetzt und die Zeile `.tools` im Session-Baum entfernt. Im Reiter „Files“ steht der Knopf deshalb allein oben rechts, bündig mit dem Knopf in „Work“; das zweite Kriterium ist entsprechend umformuliert. `docs/user-flows.md` nennt das Suchfeld im Explorer nicht mehr. Danach erneut geprüft: alle Schritte von `npm run check` grün (Unit-Tests 9569 bestanden; ESLint wieder nur über die geänderten Dateien, wie oben), `npm run quality:change` ohne Befund, E2E `18-datei-suchen` (4) und der Fall aus `03-explorer-loeschen` bestanden.

**2026-12-13, Prüfung (auf `main` nach PR #54, `2c526060b`):** Alle Kriterien selbst nachgeprüft, alle halten.

- 1: Weder `search-trigger` noch `searchFile`, `searchFileShortcut` oder `ExplorerSearchHeader` kommen unter `src/` noch vor.
- 2: In der laufenden App (E2E-Build, Linux) gemessen: „Alle zuklappen“ steht in „Files“ allein über dem Baum (Knopf 82–112 px, Baum ab 116 px), rechter Rand 239 px, genau wie der Knopf am Ende der Zeile „Inbox“ in „Work“ (239 px).
- 3: `LoadingNotice` steht weiter in `ExplorerHeader.vue`; der Unit-Test in `FileExplorer.test.ts` prüft „Ordner werden gelesen“ und dass der Hinweis danach verschwindet.
- 4: `slashSearch($event, 'files')` am Reiter in `SidePanel.vue`, `jumpsByTyping` lässt `/` im Baum durch; Unit-Tests in `SidePanel.test.ts`, `FileExplorer.test.ts` und `explorer-navigation.test.ts`.
- 5 und 6: E2E `18-datei-suchen` und `03-explorer-loeschen` lokal bestanden, in der CI von PR #54 alle Jobs grün (Windows-E2E 3/3 erst nach einem zweiten Lauf, Fehler `EPERM` in `45-agent-inbox-haertung`, unabhängig von diesem Ticket).
