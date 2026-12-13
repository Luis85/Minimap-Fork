---
stage: verify
---

# 26: Entfernen eines Worktrees löscht nicht verfolgte Dateien bei `status.showUntrackedFiles=no`

**What to build:** Mit `status.showUntrackedFiles=no` in der Git-Konfiguration löschen Aufräumen, „Worktree entfernen …“ und „Erneut versuchen“ nicht verfolgte Dateien ohne Warnung.

**Type:** bug

**Status:** ready-for-agent

Aus der Produktrecherche RUN-20261212-02 (Lücke GAP-0027, Empfehlung REC-0010, Kandidat BLC-0010), Stand `main` d2399452. Die Wissensbasis liegt git-ignoriert unter `docs/research/product-intelligence/`.

## Was passiert

Mit `status.showUntrackedFiles=no` in der Git-Konfiguration löschen Aufräumen, „Worktree entfernen …“ und „Erneut versuchen“ nicht verfolgte Dateien ohne Warnung.

- Minimaps Prüfung „sauber“ ruft `git status` ohne Überschreibung auf (`STATUS_ARGS` in `src/main/adapters/git-cli/git-cli.ts`, kein `--untracked-files`, kein `-c`). Mit der Einstellung sieht sie nicht verfolgte Dateien nicht und hält den Worktree für sauber.
- Gits eigene Prüfung vor `git worktree remove` ohne `--force` folgt derselben Einstellung (`check_clean_worktree` in `builtin/worktree.c`), entfernt den Worktree also auch.
- Betroffen:
  1. Aufräumen (`src/main/git/worktree-cleanup.ts`): `worktree remove` ohne `--force`, danach `branch -d` oder `update-ref -d`.
  2. „Worktree entfernen …“ (`src/main/git/worktree-remove.ts`): dieselbe Prüfung, dasselbe Entfernen; die Commits des Branches bleiben.
  3. „Erneut versuchen“ nach Zeitlimit (`src/shared/git/timed-out-removal.ts`): `onlyDeletions` sieht nur gelöschte Einträge, weil die nicht verfolgte Datei unsichtbar ist, und ruft `worktree remove --force` auf. `onlyDeletions` ist auch wahr, wenn `status` gar nichts meldet.
- Die Rückfrage (`WorktreeCleanUpDialog.vue`) nennt unter „Geht verloren“ nur ignorierte Dateien, nicht verfolgte nie.
- Nicht betroffen von der Einstellung, aber verwandt: Das Verwerfen eines halb angelegten Worktrees (`src/main/git/incomplete-worktree.ts`) ruft kein `git status` auf, sondern `worktree remove --force` nach Merkern im Speicher. Was ein fremdes Werkzeug dort inzwischen geschrieben hat, geht mit jeder Einstellung verloren.

## Was passieren sollte

Kein Entfernen eines Worktrees verliert nicht verfolgte Dateien unbemerkt, gleich wie Git eingestellt ist. Entweder Minimap verweigert das Entfernen wie ohne die Einstellung, oder die Rückfrage nennt die Dateien unter „Geht verloren“.

Naheliegender Weg: Vor `status` und `worktree remove` die Einstellung pro Aufruf überschreiben, zum Beispiel mit `-c status.showUntrackedFiles=all`; damit verweigert git das Entfernen ohne `--force` wieder. In der Nachstellung reichte das.

## Schritte zum Nachstellen

1. In einem Wegwerf-Repository `git config status.showUntrackedFiles no` setzen.
2. In Minimap einen Worktree anlegen und darin eine neue, nicht ignorierte Datei schreiben, ohne sie zu committen.
3. Den Worktree mit „Worktree entfernen …“ entfernen (oder den Branch mergen und „Aufräumen“).
4. Die Rückfrage nennt die Datei nicht; nach dem Entfernen ist sie weg.

Nachgestellt mit git 2.43.0 unter Linux, nur mit Git-Befehlen, nicht in der App.

## Abnahmekriterien

- [x] Ein Test mit echtem git (temporäres Repository mit `status.showUntrackedFiles=no`) stellt den Verlust bei Aufräumen und „Worktree entfernen …“ nach, schlägt vor der Behebung fehl und läuft danach durch.
- [x] Mit der Einstellung entfernen Aufräumen und „Worktree entfernen …“ keinen Worktree mit nicht verfolgten Dateien ohne Rückfrage, und die Rückfrage nennt sie unter „Geht verloren“.
- [x] „Erneut versuchen“ nach Zeitlimit nimmt `--force` nur, wenn der frische Status keine nicht verfolgten Dateien zeigt, auch mit der Einstellung.
- [x] Die Schritte zum Nachstellen zeigen den Verlust nicht mehr.

## Comments

- 2026-12-12, aus der Produktrecherche RUN-20261212-02. Offen: Verhalten mit Git for Windows, Apple Git und Git älter als 2.43; eine Repo-eigene `.git/config` wurde nicht getrennt geprüft. Verwandt: nach einem Squash-Merge löschen „Branch löschen …“ und der erneute Versuch nach gespeichertem Plan statt nach frischem Vergleich (ADR 0016 verlangt den Vergleich unmittelbar davor).

- 2026-12-12, Welle 0, Basis `47ca5910c`. 1. Vor dem Entfernen immer auch nicht verfolgte Dateien abfragen, in der Vorschau nennen und das Entfernen wie bei einem schmutzigen Worktree verweigern. Auch Git selbst muss die Prüfung unabhängig von der Nutzerkonfiguration vornehmen. Die normale Statusanzeige bleibt unverändert. 2. Beim erneuten Versuch darf kein ungeprüftes Erzwingen folgen. Ein gespeicherter Squash-Plan ersetzt den frischen Vergleich aus ADR 0016 nicht.

- 2026-12-12, Gebaut in Welle 1, Prüfung am Ende. `e95339bcf`, `c11938ddd`. Die vier mit echtem Git 2.48.1.windows.1 reproduzierten Fehler sind behoben. 261 unterschiedliche fokussierte Tests bestanden. Bei einem nur teilweise gelöschten Worktree bleibt zwischen frischer Prüfung und erzwungenem Aufräumen ein Zeitfenster für externe Änderungen. Das Verwerfen eines halb angelegten Worktrees ist ein eigener Vorgang.

- 2026-12-12, Review-Korrekturen `c012db743`, `135c4e346`, `8519a2f97`, `352bf877f`, `46a3b850a`: Neue Starts und Fortsetzungen prüfen die Reservierung. Nach dem Entsperren und unmittelbar vor dem erzwungenen Entfernen werden Belegung und Dateistand erneut geprüft. Bei Konflikten bleibt die Sperre erhalten. 94 fokussierte Tests inklusive fünf echter Git-Fälle bestanden. Beide E2E-Fälle scheiterten zunächst an veralteten Git-Antworten. Nach Korrektur der Fixture in `14d058a50` bestanden beide. Git bietet weiterhin keine atomare Prüfung gegen einen externen Schreibzugriff nach dem letzten Status.

- 2026-12-12, Integrierter Stand `46a3b850a` unter Windows x64. `npm run check` mit `MINIMAP_TEST_WORKERS=3` bestanden, 773 Dateien, 9.083 Tests bestanden und 36 übersprungen. Typprüfung, Lint, Build, Einstiegsbudget und gemessene Qualität grün. `npm run quality:change -- --base 47ca5910c` bestanden, keine neue Komplexität, Duplikate oder toter Code. Der erste Gesamtlauf meldete viermal `Failed to start threads worker` bei 8.965 bestandenen Tests. Die vier Dateien bestanden auf Basis und Zweig mit je 83/83. Die sechs Zeitüberschreitungen im Schnelllauf betrafen Setup, Epics und die Unix-Simulation. Die drei Dateien bestanden auf beiden Ständen mit je 66/66. Die vier verletzten Testgrenzen und die auffälligen Funktionen im ersten Audit wurden korrigiert.

- 2026-12-13, Auf `a72322a1c` unter Windows x64 bestand `npm run check` im Gesamtlauf mit drei Vitest-Workern. 9.083 Tests bestanden, 36 übersprungen, 773 Dateien. `quality:change -- --base 47ca5910c` bestand. 58 native PTY-Fälle, 14 Browserfälle sowie alle Electron-Stufen bestanden (Fake 215, ein Linux-Fall übersprungen, real 4, sprache 1, englisch 1). `npm run check:full` endete erst beim Paketstarttest mit Exit 1: „App (PID 48348) nach 15 s nicht beendet. Noch laufende Prozesse: Minimap.exe (38824)“. Der isolierte Wiederholungslauf von `node scripts/package/check-package.mjs` bestand ohne Restprozesse. Die Ursache des sporadisch verzögerten Endes ist offen.
