# 36: Neue Vorlagenvariablen: Branch, Feature und weitere

**What to build:** Die entschiedenen neuen Variablen (Q12: `branch`, `base`, `feature`, `feature-ordner`, `epic-titel`, `projekt`, `umgebung`, `datum`, `sprache`, `anbieter`, `modell`, `ticket-titel`, `ticket-status`, `ticket-typ`, `spalte`) kommen als Einträge ins Verzeichnis, mit Resolver und Text; `branch` und `base` gelten überall, wo ein Git-Repository ist.

**Type:** task

**Blocked by:** 34

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Jede Variable aus Q12 ist ein Eintrag mit Resolver und Beschreibung; `projekt`/`project` vereint `{{project}}` der Setup-Vorlagen; der Test aus 34 deckt sie ohne Änderung des Tests ab.
  - Prüfung: standard · Test über das Verzeichnis · manual
- [ ] `branch` und `base` außerhalb von Worktrees: der Hauptprozess liest sie über den Git-Port in den `TemplateContext`; ohne Repository leer; im Worktree wie heute.
  - Prüfung: standard · Tests mit Fake-Git: Repository, Worktree, kein Repository · manual
- [ ] Die eingebauten Vorlagen bleiben im Text gleich; die neuen Variablen stehen für Benutzervorlagen und Prompttexte bereit. Kein Eintrag aus Erweiterungen (Q12).
  - Prüfung: review · Unterschied der Vorlagen im Commit · manual
- [ ] Eintrag in `docs/breaking-changes.md`, falls eine Benutzervorlage einen jetzt belegten Namen als Text enthielt.
  - Prüfung: standard · Inhalt verglichen · manual

## Comments

- 2026-12-21 (Umsetzung, Writer): Die 15 Variablen aus Q12 stehen im Verzeichnis, je Kontext eine Datei: `ticket.ts` (`ticket-titel`, `ticket-status`, `ticket-typ`, `spalte` als Titel der Spalte nach `columnOf`), `feature.ts` (`feature`, `feature-ordner`), `epic.ts` (`epic-titel`: im Epic sein Titel, sonst der Titel aus `epic:` des Features über `config.epics`, ohne Eintrag die ID), neu `git.ts` (`branch`, `base`, aus `worktree.ts` verschoben), `environment.ts` (`projekt`/`project`, `umgebung`), `app.ts` (`datum`, `sprache`), `provider.ts` (`anbieter`, `modell`); Beschreibungen unter `templateVariables` in de/en; Beispielwerte in `fixtures/vorlagenvariablen/kontext.json`. `registry.test.ts` deckt sie ohne Änderung ab. `projekt`/`project` behält die ID `project` und gilt in Setup-Vorlagen (`setup?.project`) und beim Start (Ordnername der Umgebung). **`name`:** bleibt ein eigener Eintrag (ID `name`, Resolver wie bisher: im Feature dessen Titel, im Epic dessen Titel), kein Alias von `feature` oder `epic-titel`; als Alias beider gehörte ein Name zwei Variablen, was die Prüfung auf Kollisionen zu Recht ablehnt. **Neues `use` `start`:** der Schritt jedes Starts im Hauptprozess (`main/sessions/start-context.ts`, `fillStartInput`, ersetzt `prepareStartInput` aus `direct-start.ts`) setzt `worktree`, `branch`, `base`, `projekt`, `umgebung`, `datum`, `sprache`, `anbieter`, `modell` ein (`shared/template-variables/start.ts`). Grund: Ein `use` bekommt eine Variable nur, wenn jeder Aufrufer ihren Wert mitgibt; sonst würde die Sitzungsvorlage im Renderer sie leeren, bevor der Start sie kennt. So bleibt `{{branch}}` in einer Ticket-Vorlage stehen und füllt sich beim Start. `fillWorktreePlaceholders` (`use` `worktree`, Vorlage „Zusammenführen …“) bleibt gleich. **Branch und Basis außerhalb von Worktrees:** `main/git/branch-and-base.ts` liest über den Git-Port nur mit vorhandenen Lesebefehlen (`currentBranch`, `listBranches`, `remoteBranches`), kein neuer Befehl; Basis ist der Standard-Branch von `origin` (`origin/HEAD`), sonst `main`, sonst `master` (`mainBranchOf` in `shared/git/branches.ts`); ohne Repository leer; im Worktree die Werte des Worktrees ohne Git-Aufruf. Git wird nur gefragt, wenn der Prompt `{{branch}}` oder `{{base}}` nennt; ein Fehler leert nur die Werte. Neue optionale Abhängigkeit `gitCli` in `NewSessionDependencies` (die Teile von Route, Autopilot und Workflow-Start tragen `gitCli` schon). **Kontext gefüttert:** Board-Session bekommt `config` (für `{{epic-titel}}`), der Autopilot liest Titel und Epic des Features aus `spec.md` (`featureInfo`), damit `{{feature}}`/`{{epic-titel}}` dort nicht leer werden; `PromptTicket` hat optional `title`. Nicht eingetragen: `use` `cli` (Q17) und ein `use` für Prompttexte bleiben für 33/35/15. Eingebaute Vorlagen unverändert (nur der Kommentar in `builtin-templates.ts` nennt die neuen Variablen). Eintrag in `docs/breaking-changes.md` (belegte Namen in Benutzervorlagen und getippten Prompts). Tests: `tests/unit/shared/template-variables/new-variables.test.ts`, `tests/unit/main/git/branch-and-base.test.ts` (Fake-Git: Repository, ohne origin/HEAD, detached, kein Repository), `tests/unit/main/sessions/start-context.test.ts` (Repository, Worktree, kein Repository, kein Git-Aufruf ohne Platzhalter, wörtlicher Prompt).
