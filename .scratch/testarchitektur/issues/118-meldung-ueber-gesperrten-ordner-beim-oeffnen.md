# 118: Öffnen eines Ordners meldet manchmal „delivery-waiting“ als Fehler

**What to build:** Eine kurze Sperre von Git beim Öffnen einer Umgebung steht nicht als Fehler im Protokoll und macht keinen App-Test rot. Eine Sperre, die bleibt, wird weiter gemeldet.

**Type:** bug

**Status:** needs-triage

## Befund

CI-Lauf 52516990989 im Fork, Commit `3ce98a1cb2`, „Windows / Electron (3/3)“: `jobs/12-nichts-verlieren/ungespeichertes-beim-schliessen.e2e.mjs:82`. Alle Schritte liefen durch; der Fall fiel am Protokoll, `agents.halted: delivery-waiting`. Einzeln wiederholt war er grün.

Die Meldung schreibt `src/main/agents/runtime.ts` (`createAgentRuntime`, `changed(locked)`), wenn beim Öffnen `.git/index.lock` liegt (AGENT-35). Minimap versucht es danach selbst wieder. Vermutlich hielt ein Git-Aufruf den Index kurz, auf dem langsamen Windows-Läufer länger als die Versuche; belegt ist das nicht.

## Abnahmekriterien

- [ ] Offen bleibt, welcher Aufruf im ursprünglichen Windows-Lauf die Sperre hielt. Die Wartezeit bis zur Meldung ist gemessen.
- [ ] Eine kurze Sperre bleibt ohne Fehler im Protokoll. Eine anhaltende Sperre wird einmal je Ursache gemeldet. Die Zuordnung zum Stamm und das Zustelljournal sind getrennte Ursachen.
- [ ] Kein App-Test erlaubt die Meldung pauschal.

## Messung und Änderung am 29.12.2026

- Windows, Lauf 52516990989, Job 162480462985, 12:26:25.816 UTC. Die einzige Fehlerzeile nennt `agents.halted` und `delivery-waiting`. Der Einzelversuch und Job 162494693350 waren grün. Im ersten Lauf fehlen Pfad, Prozess und Dauer. Aus dieser Zeile lässt sich kein bestimmter Git-Prozess als Verursacher ableiten.
- In der Vorlage sind Nordlicht und der zweite Ordner zunächst keine Git-Repos. Der innere Abbau löschte den zweiten Ordner bei noch offenem Fenster. Die Freigabe läuft jetzt nach dem äußeren Abbau von Nordlicht. Die Fehlerprüfung bleibt unverändert.
- Linux auf `5488587992`, echter Aufruf `git commit -am Zweiter` mit wartendem pre-commit-Hook in `agent-lock.real-git.test.ts`. Die Sperre lag beim Öffnen bereits vor. Nach 1.135 ms sah die Probe den wartenden Agenten und bereits den Protokollfehler. Vorher genügte eine gescheiterte Wiederholung nach 1.000 ms. Auch das wartende Zustelljournal konnte dieselbe Zeile sofort schreiben.
- Gegenprobe mit Git 2.56.1, `strace -f -tt -e trace=file`, unveränderter Inhalt und geänderte mtime. Der ungestagte Aufruf aus `workingFiles` (`git --no-optional-locks --no-replace-objects diff` mit `--raw --numstat`) hielt `index.lock` vom Anlegen bis zum Umbenennen 11,68 ms. `worktree list` und `status --no-optional-locks` erzeugten in der Probe keine solche Sperre. Mit `diff.autoRefreshIndex=false` meldete die Rohausgabe eine unveränderte Datei als geändert. Deshalb bleiben die Git-Argumente gleich.
- Die Anzeige und das Anhalten bleiben erhalten. Bei unbekanntem Stamm schreibt erst die zweite erfolglose Wiederholung (nach 1 s und weiteren 2 s) eine Zeile je Ordner. Beim Zustelljournal bestätigt eine neue Abfrage nach 3 s die Sperre. Schließen und Erholung beenden die Meldung. Die Gegenproben mit kurzem Commit, mehreren Fenstern und Journal waren vorher rot.
