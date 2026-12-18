---
stage: backlog
---
# 22: Probe „Entfernen“ automatisiert

**What to build:** Ein Skript nimmt je Kern-Erweiterung ihre drei Listeneinträge und ihre eigenen Dateien in einer Wegwerf-Kopie heraus und lässt die Typprüfungen laufen; ein CI-Job führt es für jede Kern-Erweiterung aus. Heute ist die Probe eine Anleitung für Hand und Gedächtnis (`docs/howto/neue-kern-erweiterung.md`, Zeile 43). Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 6).

**Type:** task

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q2, Q11), [Architektur](../specs/architektur.md) §3 (letzte Zeile der Tabelle: „Probe: Eintrag entfernen ohne fremde Datei“), `docs/howto/neue-kern-erweiterung.md` §„Probe ‚Entfernen‘“, die drei Listen `src/shared/plugins/index.ts`, `src/main/ipc/plugins/index.ts`, `src/renderer/src/plugins/index.ts`.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. Die Namen der Typprüfungen stimmen: `tsconfig.node.json`, `tsconfig.web.json` (mit `vue-tsc`) und `tests/e2e/tsconfig.e2e.json` (`scripts/lib/parallel-steps.mjs`, `typecheckSteps`). Die vierte Prüfung von `npm run typecheck`, `tsconfig.scripts.json`, läuft nicht mit: Unter `scripts/` importiert keine Datei `src/shared/plugins/` (Grep am 18. Dezember 2026).
2. Die Probe läuft nacheinander, je Prüfung ein eigener Prozess, nicht über `npm run typecheck`: Nebeneinander scheitern die Prüfungen bei wenig Speicher ohne Exit-Code (Howto, Zeile 43).
3. Was „eigene Dateien“ sind, steht heute nur als Prosa im Howto, mit Ausnahmen je Erweiterung (Systemmonitor: `shared/system-monitor/snapshot.ts` gehört dem Kern; Inbox: `shared/agent-profiles/`; Worktrees: `stores/worktrees.ts` u. a.). Die Probe braucht eine Liste, die eine Maschine lesen kann.
4. Frage: Wo steht die Liste der eigenen Dateien?
   - (a) eine Datei je Erweiterung neben ihren Daten, `src/shared/plugins/<id>/files.json` (Muster, Ausnahmen);
   - (b) eine Datei für alle unter `scripts/quality/plugin-removal.json`;
   - (c) aus den fallow-Zonen ableiten (`core-plugin-*/<id>`) und nur die Dateien außerhalb der drei Ordner nennen.
   Empfehlung: (b). Die Liste ist ein Prüfmittel, kein Laufzeitwissen, und gehört nicht unter `src/`. Ein Lint-Test hält sie ehrlich (Kriterium 2).
5. Frage: Wo läuft die Probe?
   - (a) in `npm run check`;
   - (b) als eigener CI-Job in `.github/workflows/checks.yml`, dazu lokal `npm run probe:remove -- <id>`;
   - (c) nur lokal vor der Prüfspalte.
   Empfehlung: (b). Drei Prüfungen mal vier Erweiterungen kosten lokal 10 bis 20 Minuten; `check` bliebe zu langsam. Der Job läuft für Änderungen unter `src/` und als Matrix je Erweiterung.
6. Die Probe arbeitet in einer Wegwerf-Kopie (`git worktree add` in ein temporäres Verzeichnis, danach entfernt), nie im Arbeitsbaum. Unter Windows wird eine `node_modules`-Junction vor dem Entfernen gelöst, sonst löscht git das Ziel.

## Abnahmekriterien

- [ ] `scripts/quality/plugin-removal.mjs <id>` legt eine Wegwerf-Kopie an. Dort entfernt es Import und Eintrag der Erweiterung aus den drei Listen und löscht ihre eigenen Dateien, auch ihre Tests. Dann laufen nacheinander `tsc -p tsconfig.node.json`, `vue-tsc -p tsconfig.web.json` und `tsc -p tests/e2e/tsconfig.e2e.json`. Am Ende ist die Kopie weg. Prüfweg: Unit-Test `tests/unit/scripts/plugin-removal.test.ts` mit einer Probe-Erweiterung in einem Fixture-Ordner unter `fixtures/erweiterungen/`.
- [ ] Die Liste der eigenen Dateien deckt jede Datei unter `src/shared/plugins/<id>/`, `src/main/ipc/plugins/<id>/` und `src/renderer/src/plugins/<id>/` ab, und jedes Muster darin trifft mindestens eine Datei. Prüfweg: Lint-Test `tests/lint/plugin-removal-list.test.ts`.
- [ ] Für jede Kern-Erweiterung aus `corePlugins` (heute `system-monitor`, `inbox`, `canvas`, `worktrees`) endet die Probe mit Exit-Code 0, also ohne Typfehler in einer fremden Datei. Prüfweg: Befehl `npm run probe:remove -- <id>` je ID, Ausgabe im Kommentar.
- [ ] Bricht eine fremde Datei die Probe, nennt die Ausgabe die Datei und die Prüfung und endet mit Exit-Code 1. Prüfweg: Unit-Test wie in Kriterium 1, mit einer fremden Datei, die die Probe importiert.
- [ ] Der CI-Job „Probe Entfernen“ läuft als Matrix je ID aus `corePlugins` und ist Teil von „CI grün“. Die Matrix liest die IDs mit `node scripts/quality/plugin-removal.mjs --list` aus `corePlugins`; eine neue Kern-Erweiterung kommt ohne Änderung am Job dazu. Prüfweg: Grep nach `plugin-removal.mjs --list` in `.github/workflows/checks.yml` und nach dem Job unter den `needs` von „CI grün“; Unit-Test, dass `--list` genau die IDs aus `corePlugins` ausgibt; ein grüner CI-Lauf.
- [ ] `docs/howto/neue-kern-erweiterung.md` §Probe beschreibt den Befehl statt der Schritte von Hand; die Ausnahmen je Erweiterung stehen nur noch in der Liste. Prüfweg: Grep nach `git reset --hard` im Howto ohne Treffer.

## Comments
