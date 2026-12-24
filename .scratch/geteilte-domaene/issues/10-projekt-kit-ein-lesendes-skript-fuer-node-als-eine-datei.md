# 10: Projekt-Kit: ein lesendes Skript für Node als eine Datei

**What to build:** Ein Skript für Node, gebündelt aus den reinen Lesefunktionen in `src/shared`, das ein geklontes Projekt ohne Minimap abfragt.

**Type:** task

**Blocked by:** 09

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 68, 94, 107

**Anforderungen:** A13

## Abnahmekriterien

- [ ] Das Skript beantwortet: Board und Tickets, Blocker, Pull Requests und ihre Stufe, Workflows, Agenten, Spur von Anforderung zu Ticket; als Text und mit `--json`.
  - Prüfung: standard · Test gegen ein Projekt unter `fixtures/`, gestartet mit Node allein in einem Ordner ohne `node_modules` · manual
- [ ] Es ist eine Datei ohne Abhängigkeiten, trägt seine Fassung und schreibt nichts.
  - Prüfung: critical · Test: Nach jedem Befehl ist der Ordner unverändert · manual
- [ ] Für alles mit Zustand außerhalb des Ordners (Sessions, Terminals, Autopilot) nennt es als Wort, dass Minimap nötig ist.
  - Prüfung: standard · Test der Ausgabe · manual
- [ ] Ein Build-Befehl erzeugt die Datei; ein Unit-Test vergleicht die eingecheckte Vorlage mit dem Bündel, wie bei `npm run diagrams:build`.
  - Prüfung: standard · Unit-Test des Vergleichs · manual
- [ ] Das Board eines geklonten Projekts ist damit ohne Minimap lesbar.
  - Prüfung: review · Wert für das Ziel im Plan nachgeführt · manual

## Comments
