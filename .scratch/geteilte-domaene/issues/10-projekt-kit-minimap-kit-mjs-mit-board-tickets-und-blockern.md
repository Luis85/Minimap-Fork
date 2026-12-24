# 10: Projekt-Kit: `.minimap/kit.mjs` mit Board, Tickets und Blockern

**What to build:** Ein Skript für Node, gebündelt aus den reinen Lesefunktionen in `src/shared`, das ein geklontes Projekt ohne Minimap abfragt; zuerst mit den Befehlen für Stand, Board, Tickets und Blocker.

**Type:** task

**Blocked by:** 09, 15

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 68, 94, 107, 141

**Anforderungen:** A13

Befehle und Form: [Erhebung](../../architecture/research/einordnung/g-projekt-kit.md), Teil 5 bis 7. ADR `0055`. Die Vorlage muss in die gepackte App (`electron-builder.yml`), damit 11 sie schreiben kann.

## Abnahmekriterien

- [ ] `node .minimap/kit.mjs <befehl>` beantwortet `stand`, `board`, `tickets`, `ticket`, `blocker`, `version` und `hilfe`, als Text und mit `--json`; Exit 0, 1 bei unlesbaren Dateien, 2 bei falschem Aufruf.
  - Prüfung: standard · Test gegen ein Projekt unter `fixtures/`, gestartet mit Node allein in einem Ordner ohne `node_modules` · manual
- [ ] Es ist eine lesbare Datei ohne Abhängigkeiten, trägt im Kopf Fassung, Prüfsumme und die Lizenzen der gebündelten Pakete und schreibt nichts.
  - Prüfung: critical · Test: Nach jedem Befehl ist der Ordner unverändert; Kopf im Test geprüft · manual
- [ ] Die Datei enthält keinen Pfad des Baurechners und kein Modul aus `src/shared/i18n/`.
  - Prüfung: critical · Test sucht Pfade und prüft die Modulliste · manual
- [ ] Für alles mit Zustand außerhalb des Ordners (Sessions, Terminals, Autopilot) nennt es als Wort, dass Minimap nötig ist; `--json` führt es unter `needsMinimap`.
  - Prüfung: standard · Test der Ausgabe · manual
- [ ] Ein Build-Befehl erzeugt die Datei; ein Unit-Test vergleicht die eingecheckte Vorlage mit dem Bündel, im Worktree und in der CI gleich, wie bei `npm run diagrams:build`.
  - Prüfung: standard · Unit-Test des Vergleichs · manual
- [ ] Das Board eines geklonten Projekts ist damit ohne Minimap lesbar.
  - Prüfung: review · Wert für das Ziel im Plan nachgeführt · manual

## Comments
