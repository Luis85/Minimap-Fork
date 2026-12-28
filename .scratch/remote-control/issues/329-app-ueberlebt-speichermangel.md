# 329: Die App übersteht Speichermangel durch Programme der Agenten

**What to build:** Beendet der Kernel ein Programm eines Agenten aus Speichermangel, läuft die App weiter oder startet von selbst neu, und typbasiertes Lint aus einer Session bekommt eine Speichergrenze.

**Type:** bug

**Status:** needs-triage

## Was passiert

Beendet der Kernel ein Programm eines Agenten aus Speichermangel, läuft die App weiter oder startet von selbst neu, und typbasiertes Lint aus einer Session bekommt eine Speichergrenze. Heute endet die ganze App mit, und Remote Control bleibt aus, bis jemand am Rechner den Dienst startet.

So geschehen am 28.12.2026 auf dem Linux-Rechner mit 7,7 GB Speicher:

1. 00:58:58: Der Speicher des Rechners war erschöpft. Der Kernel beendete `tsgolint` (5,4 GB) im Scope der App, `app-minimap-2772670.scope`.
2. 00:59:03: Die App beendete sich geordnet (`app.quit`). 00:59:04: systemd meldete für den Scope `Failed with result 'oom-kill'`.
3. 00:59:05: Der Dienst schrieb „Die App wurde beendet; der Dienst startet sie erst nach der nächsten Anmeldung“ und endete mit Code 0.

**Ursache:**

- `OOMPolicy=continue` aus `unitOf` (`scripts/lib/app-dienst.mjs`) gilt nur für `minimap-app.service`. Der Hauptprozess von Electron läuft in einem eigenen Scope `app-minimap-<pid>.scope`, und dort gilt `OOMPolicy=stop` (geprüft mit `systemctl --user show`). Der Schutz greift also nicht: Wird darin ein Prozess aus Speichermangel beendet, stoppt systemd den ganzen Scope.
- Die App endet auf das Signal hin mit Code 0. `keepRunning` hält das für ein Beenden durch den Nutzer und startet nicht neu.
- `Restart=on-failure` hilft nicht, weil auch der Dienst mit Code 0 endet.
- Der Scope hat keine Speichergrenze (`MemoryMax=infinity`).

## Was passieren sollte

Ein Lint-Lauf, dem der Speicher ausgeht, scheitert für sich. Die App und Remote Control bleiben erreichbar. Endet die App doch, startet der Dienst sie neu. Nur wenn der Nutzer sie selbst beendet, bleibt sie aus.

## Hinweise zum Bau

- Zuerst klären, wer `tsgolint` gestartet hat: `check:fast` und `check:push` laufen über die Warteschlange (`scripts/lib/machine-queue.mjs`), `npm run lint` und ein direkter Aufruf von `oxlint` nicht. Auch die Warteschlange lässt den vordersten Befehl immer laufen, selbst wenn sein Bedarf das Budget übersteigt.
- Offen: ob sich der Scope der App mit `OOMPolicy=continue` anlegen lässt oder ob der Dienst das Ende des Scopes auswertet (`Result=oom-kill`). Das Zweite hilft auch, wenn es die App selbst trifft.
- Ein Neustart nach Speichermangel braucht die vorhandene Grenze von drei Versuchen, sonst startet die App in denselben Mangel hinein.
- Die Grenze gilt den Prüfbefehlen dieses Repositorys, nicht den Sessions der Nutzer: Minimap greift nicht in deren Werkzeuge ein (ADR 0028).

## Abnahmekriterien

- [ ] Ein Test stellt das Ende nach `oom-kill` mit Code 0 nach und ist nach dem Fix grün.
  - Prüfung: standard · Unit-Test zu `keepRunning`, vorher rot · manual
- [ ] Wird ein Kindprozess der App aus Speichermangel beendet, läuft die App weiter, oder der Dienst startet sie ohne Zutun neu, und Remote Control antwortet wieder.
  - Prüfung: critical · Probe mit einem Prozess in einem Scope mit kleiner Speichergrenze, nie durch Füllen des ganzen Rechners · manual
- [ ] Beendet der Nutzer die App selbst, startet der Dienst sie weiterhin nicht neu.
  - Prüfung: critical · Unit-Test · manual
- [ ] Nach drei erfolglosen Versuchen gibt der Dienst auf und nennt den Speichermangel als Grund im Protokoll.
  - Prüfung: standard · Unit-Test · manual
- [ ] Typbasiertes Lint über die Prüfbefehle des Repositorys läuft auf einem kleinen Rechner unter Linux mit einer Speichergrenze. Reicht sie nicht, scheitert nur dieser Befehl, mit einer Meldung, die den Grund nennt.
  - Prüfung: review · Lauf mit absichtlich kleiner Grenze · manual
- [ ] `docs/howto/app-dienst.md` beschreibt das Verhalten bei Speichermangel.
  - Prüfung: standard · Durchsicht · manual

## Comments

**28.12.2026:** Verwandt: 121 (der Dienst), dessen Kriterium zum Start nach einem Absturz noch offen ist. Die App lief nach `systemctl --user start minimap-app.service` um 01:07 Uhr wieder.
