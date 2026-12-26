---
stage: build
---

# 32: `minimap serve` startet den Kern ohne Fenster

**What to build:** `minimap serve` startet das Programm der App ohne Fenster im Vordergrund; der Kern öffnet die lokale Tür, und jeder Befehl der CLI bekommt von ihm eine Antwort in der Hülle der Agenten-API statt `app-not-running`.

**Type:** task

**Blocked by:** 24

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 11, 14, 17, 98

**Anforderungen:** A1, A4, A25, A26

Befehle außerhalb des Katalogs zweigen vor `parseCli` ab wie `ecs` (`src/main/app/minimap-cli.ts`); an der Tür sind `stop` und die Verwaltung der Tokens weitere Rahmen neben Aufruf und `list` (`src/shared/agent-api/door-frames.ts`, Stand Pull Request #351). Baut auf PR #351 auf (E12), als Folgearbeit nach dessen Merge. Vorarbeit: Spike [Kern unter reinem Node](../../architecture/research/spikes/kern-unter-node/README.md), Lauf `tuer`. Geteilte Dateien mit 33 und 34: `src/main/app/compose.ts`, `src/main/app/minimap-cli.ts`, `src/main/app/agent-door-parts.ts`; die drei Tickets laufen nacheinander.

## Abnahmekriterien

- [x] `minimap serve` in einem Profil ohne laufende App: Der Befehl bleibt im Vordergrund, öffnet kein Fenster und meldet auf stdout als Wort, dass der Kern bereit ist, sobald die Tür offen ist. `minimap --help` nennt `serve`.
  - Prüfung: standard · E2E: Start gegen ein eigenes Profil, kein Fenster gezählt, die Zeile erscheint · manual
  - Beleg: test · tests/unit/main/app/minimap-serve.test.ts, tests/e2e/eigenschaften/kern-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `minimap-serve.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Solange `minimap serve` läuft, antwortet ein Befehl aus dem Katalog (etwa `minimap view windows --json`) aus einem zweiten Terminal mit der Hülle `{ apiVersion, ok, … }` des Kerns; ohne Token lautet der Grund `no-caller`, nicht `app-not-running`.
  - Prüfung: standard · E2E: Aufruf der CLI gegen den laufenden Kern, Hülle und Exitcode geprüft · manual
  - Beleg: test · tests/unit/main/app/minimap-serve.test.ts, tests/e2e/eigenschaften/kern-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `minimap-serve.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Strg+C ohne laufende Session beendet den Kern geordnet: Die Datei der Tür ist danach weg, der Exitcode ist 0, und der nächste Befehl antwortet wieder `app-not-running`. Was Strg+C bei laufender Session tut, regelt 33 (A25).
  - Prüfung: standard · E2E: Signal an den Prozess, Datei der Tür und Exitcode geprüft; unter Windows derselbe Weg · manual
  - Beleg: test · tests/unit/main/app/minimap-serve.test.ts, tests/e2e/eigenschaften/kern-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `minimap-serve.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Ohne laufenden Kern antwortet jeder Befehl außer `serve` weiter sofort `app-not-running` (Exitcode 5) und startet nichts; die Textfassung nennt `minimap serve`, deutsch und englisch aus dem Katalog `src/shared/i18n/`.
  - Prüfung: standard · Unit-Test des CLI-Gesichts in beiden Sprachen; kein Prozess wird gestartet · manual
  - Beleg: test · tests/unit/main/app/minimap-serve.test.ts, tests/e2e/eigenschaften/kern-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `minimap-serve.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [ ] `minimap serve` findet das Programm der App im Paket unter Windows, macOS und Linux, weil die App die CLI mitbringt. Findet es das Programm nicht, antwortet es mit einem geschlossenen Grund und einem Exitcode, ohne zu werfen.
  - Prüfung: review · Test des Pfads je System; Start aus dem gebauten Paket des eigenen Systems · manual
- [x] `minimap autopilot <Ordner>` bleibt, wie er ist: eigener Prozess, Sperre je Ordner, keine Tür. Läuft ein Autopilot neben `minimap serve` im selben Profil, überschreibt er die Datei der Tür nicht.
  - Prüfung: standard · Bestehende Tests des Autopiloten laufen durch; Test: Datei der Tür unverändert nach Start eines Autopiloten · manual
  - Beleg: test · tests/unit/main/app/minimap-serve.test.ts, tests/e2e/eigenschaften/kern-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `minimap-serve.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [ ] Der Kern ist binnen 5 Sekunden nach dem Start bereit (Startwert aus A26), gemessen je System.
  - Prüfung: review · Messung im E2E unter Windows, macOS und Linux, Wert im Kommentar des Tickets · manual

## Comments

- 2026-12-25 (Entscheidung des Nutzers): E260: Ist der Server `minimap` in den Einstellungen aus, startet `minimap serve` trotzdem, meldet sich bereit und sagt deutlich, dass der Zugang aus ist. Die Einstellung bleibt unberührt.
- 2026-12-25: Zeit bis „Kern bereit“ unter Linux (4 Kerne, 15 GB, Testbau `out-e2e`, CLI unter Node 24 in einem Pseudo-Terminal, fünf Läufe): 977, 1197, 1296, 1333 und 1408 ms, vom Start der CLI bis zur Zeile. Drei davon ohne Anzeige mit `--ozone-platform=headless`, zwei unter `xvfb-run`. Offen: Windows, macOS und das gebaute Paket. Der Fall `tests/e2e/eigenschaften/kern-ohne-fenster.e2e.mjs` schreibt den Wert auf jedem System ins Protokoll des Laufs.
- 2026-12-25: Abweichung von „zweigen vor `parseCli` ab wie `ecs`“: `ecs` geht seit studio-ecs/35 durch `parseCli`; nur `serve` zweigt vorher ab. Endet die CLI, beendet sich der Kern, sobald nichts mehr läuft (E256). Läuft beim ersten Strg+C noch etwas, beendet er nichts und meldet das als Wort. Das zweite Strg+C und das geschlossene Terminal bei laufender Session bleiben 33.
- 2026-12-25: SERVE-1, 2, 5 und 6 aus dem Review behoben. Auch Electrons Fehlerdialog bei einer nicht abgefangenen Ausnahme beendete den Kern ohne Anzeige (SIGTRAP); er geht jetzt über dieselbe Stelle. Für 33 (SERVE-4): Unter Linux ohne Anzeige öffnet ein zweiter Start der App im Kern ein Fenster, und Electron 45.7.0 stürzt dabei ab (SIGSEGV, nachgestellt); laufende Arbeit endet mit. Unter Windows ist nichts davon gemessen.
- 2026-12-26, Haken nach „frei“ des Reviews (`546abeec3`, CI-Läufe 51900092161 und 51900121887 grün, nur Linux). Offen: Kriterium 5, das gebaute Paket unter Windows und macOS ist nicht geprüft; Kriterium 7, gemessen ist nur Linux.
- 2026-12-26 (`serve` unter Windows): **Ursache:** Electron ersetzt unter Windows `process.stdin` durch einen Strom, der sofort zu Ende ist (gemessen mit Electron 45.7.0). Der Kern hielt die CLI darum gleich nach dem Start für fort und endete mit 0, ohne „bereit“. **Lösung:** Er liest dort Deskriptor 0 selbst (`src/main/adapters/core-input.ts`); die CLI startet ihn wie bisher. Dazu wartet die CLI unter Windows nach dem Ende des Kerns höchstens 500 ms auf dessen Ausgabe: Programme, die der Kern startet, erben seine Pipes, und überlebte eines, hing der Befehl. **Belege unter Windows 11:** Zeilen kommen an, das harte Ende der CLI meldet der Strom sofort (Probe mit Electron); `core-channel.platform.test.ts` (auch 2.000 Zeilen mit Umlauten, etwa 1 MB) und `core-launcher.platform.test.ts`; E2E der drei Dateien `*-ohne-fenster`: 24 von 24 grün im letzten Lauf, vorher 2 von 24. Dafür am Testtreiber berichtigt: Er hielt „noch nicht feststellbar“ für ein laufendes Programm, las den Fenstertitel von ConPTY als Text, ein Fall setzte SIGHUP voraus, und zwei Fälle mit zehn Starts brauchten mehr als 45 s (Grenze jetzt 180 s). **Zeit bis „Kern bereit“:** 6,0 bis 10,2 s im Testbau auf einem ausgelasteten Rechner, über den 5 s aus Kriterium 7. **Offen:** „Schließt das Terminal bei offenem Fenster …“ war im Lauf davor einmal rot, vor dem Schließen (die Umgebung öffnete nicht binnen 10 s); sechs Wiederholungen grün, Ursache unbekannt. **Nicht geprüft:** das gebaute Paket, ein zweites Benutzerkonto, macOS und Linux.
