# 07: Pull-Request-Skills im frischen Klon

**What to build:** Das Skript für die Akten der Pull Requests läuft mit Node allein, ohne `npm install`.

**Type:** task

**Status:** ready-for-human

Plan: [Delivery System](../spec.md) · Entscheidungen D1

**Anlass:** Im frischen Klon bricht `node .claude/skills/claim-pr/pr-record.mjs --fields` mit `ERR_MODULE_NOT_FOUND` für `yaml` ab (nachgestellt am 28.12.). 14 Skills nennen dieses Skript, darunter `start-pr`, `claim-pr` und `continue-pr`. Die Skripte von `session-channel` und `product-team` laufen dort.

**Weg:** Wie beim Projekt-Kit und den Diagrammen ein lesbares Bündel einchecken, mit einem Test, der es mit der Quelle vergleicht. Der Aufruf `node .claude/skills/claim-pr/pr-record.mjs` bleibt.

**Wo:** `.claude/skills/claim-pr/`, `scripts/lib/pr-record.mjs`, `record-file.mjs`, `record-folder.mjs`; Vorbild `scripts/project-kit/bundle.mjs`; Test `tests/unit/scripts/skill-skripte.test.ts`.

**Grenzen:** `idea` und `pr-report` laden ebenfalls Pakete und bleiben hier außen vor. Format und Sperre der Akten ändern sich nicht.

## Abnahmekriterien

- [x] In einem frischen Klon ohne `node_modules` laufen `--fields`, `--new`, `--set` und `--sync`.
  - Prüfung: critical · Test in einem Ordner ohne `node_modules` · manual
- [x] Das Bündel ist lesbar, nennt die Lizenzen der enthaltenen Pakete und keinen Pfad des Baurechners.
  - Prüfung: standard · Test · manual
- [x] Ein Test wird rot, wenn Quelle und Bündel auseinanderlaufen, und nennt den Befehl zum Neubauen.
  - Prüfung: standard · Test mit geänderter Quelle · manual
- [x] Alle vorhandenen Tests zu den Akten laufen unverändert.
  - Prüfung: critical · Lauf der Tests `pr-record*` und `record-file` · manual

## Comments

- 2027-01-02 · Gebaut. Der Quelltext liegt jetzt in `scripts/package/pr-record-entry.mjs`, das Bündel mit dem Paket `yaml` beim Skill. Neu bauen: `npm run pr-record:build`; `check:push` vergleicht mit.
- 2027-01-02 · Im echten frischen Klon gefunden: Auch `worktree:add` und `worktree:list` brachen ab, weil sie `valibot` luden, und mehrere dieser Skills rufen sie auf. Sie lesen die zwei Antworten von `gh` jetzt ohne Paket; ein Test hält das fest.
- 2027-01-02 · Belege: `pr-record-bundle.test.ts` fährt `--fields`, `--new`, `--set` und `--sync` in einem Ordner ohne `node_modules` und prüft Lizenzen, Lesbarkeit, Pfade und die Meldung bei altem Stand. Die vorhandenen Tests der Akten sind unverändert grün. Von Hand in einem frischen Klon gelaufen, mit Node 22 und 24.
- 2027-01-02 · Nicht gelöst: `worktree:add -- --pr <n>` fragt `gh pr`, und das lehnen Cloud-Sessions ab. Gehört zu [45](45-subfactory-ausstatten.md).
