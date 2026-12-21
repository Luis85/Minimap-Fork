# 34: Verzeichnis der Vorlagenvariablen und eine Ersetzung, genau wie heute

**What to build:** In `src/shared/template-variables/` das Verzeichnis aller heutigen Variablen und die eine Funktion `substitute`; Sitzungs-, Einstiegs-, Worktree- und Setup-Vorlagen nehmen sie, mit genau dem heutigen Ergebnis.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Jede heutige Variable aus dem Variablen-Inventar ist ein Eintrag mit `id`, Namen de und en, Aliasen, Beschreibung (Katalog der UI, de und en), Kontext, `uses` und Resolver; die Formatierungen der Werte (`referenzen`, `beschreibung`, `datei` als `@pfad`) liegen im Resolver.
  - Prüfung: standard · Unit-Test über das Verzeichnis: Namen in de und en, keine Kollision, Beschreibung in beiden Sprachen, Resolver, mindestens ein `uses`, Beispielwert aus `fixtures/vorlagenvariablen/` · manual
- [ ] `fill` (`workflow/prompt.ts:273`), `freeSessionPrompt`, `fillWorktreePlaceholders` (`git/worktree-agent.ts:80`) und `fillPlaceholders`/`fillSection` (`setup/templates.ts:58-65`) rufen `substitute`; kein eigenes Muster mehr.
  - Prüfung: review · Suche im Code nach eigenen `{{…}}`-Mustern · manual
- [ ] Grammatik der Namen nach der Spec (`^[a-z][a-z0-9-]*$`, Präfix `baustein:`); jeder heutige Name passt; ein Name außerhalb bleibt Text.
  - Prüfung: standard · Unit-Tests der Grammatik · manual
- [ ] Unbekanntes bleibt stehen wie heute; `substitute` nennt es in `unknown`; eine bekannte Variable ohne Wert ergibt leer, Leerraum am Zeilenende fällt weg.
  - Prüfung: standard · Unit-Tests · manual
- [ ] Ergebnis wie heute: `builtin-templates.test.ts`, `board.prompts.test.ts`, `templates.test.ts`, `setup.test.ts`, die Tests von `worktree-agent.ts` und `direct-start.ts` ohne Änderung der Erwartung grün.
  - Prüfung: standard · bestehende Tests · manual
- [ ] Die Pflichtplatzhalter (`workflow/config.ts:364-387`) kommen aus `uses`.
  - Prüfung: standard · Test von `missingPlaceholders` grün · manual

## Comments
