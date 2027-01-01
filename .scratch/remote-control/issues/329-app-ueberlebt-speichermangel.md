---
stage: verify
---

# 329: Die App übersteht Speichermangel durch Programme der Agenten

**What to build:** Beendet der Kernel ein Programm eines Agenten aus Speichermangel, läuft die App weiter oder startet von selbst neu, und typbasiertes Lint aus einer Session bekommt eine Speichergrenze.

**Type:** bug

**Status:** ready-for-agent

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

- [x] Ein Test stellt das Ende nach `oom-kill` mit Code 0 nach und ist nach dem Fix grün.
  - Prüfung: standard · Unit-Test zu `keepRunning`, vorher rot · manual
  - Beleg: test · tests/unit/scripts/app-dienst.test.ts, vorher rot, danach 37 grün · f35b1fe15d
- [x] Wird ein Kindprozess der App aus Speichermangel beendet, läuft die App weiter, oder der Dienst startet sie ohne Zutun neu, und Remote Control antwortet wieder.
  - Prüfung: critical · Probe mit einem Prozess in einem Scope mit kleiner Speichergrenze, nie durch Füllen des ganzen Rechners · manual
  - Beleg: manuell · 28.12.2026, 11:41 Uhr an der laufenden App (`app-minimap-20863.scope`, `OOMPolicy=continue`): Der Kernel beendete den Probeprozess im Scope der App, `oom_kill` stieg von 0 auf 1. Die App lief mit derselben PID weiter, die Handyseite antwortete danach viermal in 20 s mit 200 · 6900dcad23
- [x] Beendet der Nutzer die App selbst, startet der Dienst sie weiterhin nicht neu.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/scripts/app-dienst.test.ts, „startet nach dem Beenden durch den Nutzer nicht neu“ grün · f35b1fe15d
- [x] Nach drei erfolglosen Versuchen gibt der Dienst auf und nennt den Speichermangel als Grund im Protokoll.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/scripts/app-dienst.test.ts, „gibt nach dreimal Speichermangel auf und nennt ihn als Grund“ grün · f35b1fe15d
- [x] Typbasiertes Lint über die Prüfbefehle des Repositorys läuft auf einem kleinen Rechner unter Linux mit einer Speichergrenze. Reicht sie nicht, scheitert nur dieser Befehl, mit einer Meldung, die den Grund nennt.
  - Prüfung: review · Lauf mit absichtlich kleiner Grenze · manual
  - Beleg: befehl · MINIMAP_SPEICHERGRENZE=1200 mit echtem oxlint und tsgolint über schwer.mjs: zweimal Abbruch nach 12 und 17 s mit dem Grund, App und Remote Control liefen weiter · 11d118ad3f
- [x] `docs/howto/app-dienst.md` beschreibt das Verhalten bei Speichermangel.
  - Prüfung: standard · Durchsicht · manual
  - Beleg: commit · Abschnitt „Was er tut“ in docs/howto/app-dienst.md · f35b1fe15d

## Comments

**28.12.2026:** Verwandt: 121 (der Dienst), dessen Kriterium zum Start nach einem Absturz noch offen ist. Die App lief nach `systemctl --user start minimap-app.service` um 01:07 Uhr wieder.

**28.12.2026, Umsetzung:** Gebaut in `f35b1fe15d`.

- `tsgolint` startete aus `npm run check:push` einer anderen Session, also über die Warteschlange. Es belegte 5,2 GB Speicher und dazu 4,2 GB Auslagerung.
- Probe mit kleinen Scopes (80 MB): Ohne Ergänzung bekommt der Elternprozess SIGTERM, endet mit Code 0, und der Scope nennt `Result=oom-kill`. Mit `OOMPolicy=continue` über den Ordner nach Namensanfang läuft er weiter.
- Probe der Grenze: `MINIMAP_SPEICHERGRENZE=200` bei 800 MB Bedarf bricht nur den Befehl ab, Code 1, mit dem Grund. Mit 1200 läuft er durch. Andere Endcodes kommen unverändert an.
- Offen: Die Probe an der App selbst. Sie braucht ein erneutes `einrichten` und einen Neustart der App.
- Nachtrag `11d118ad3f`: Feste 60 % waren neben der App zu viel; ein `check:push` wurde deshalb mangels Speicher abgebrochen, ohne Schaden für die App. Die Grenze richtet sich jetzt auch nach dem freien Speicher. An der Grenze stand `tsgolint` bis über 200 s, ohne zu enden; `schwer.mjs` beendet einen solchen Befehl nach 15 s.
- Folge: Das typbasierte `oxlint` über das ganze Repository wurde mit 3 GB nicht fertig. Neben der App prüft es auf diesem Rechner oft nur die CI.

**28.12.2026:** Am selben Tag um 10:25:21 Uhr endete die App noch einmal so: #404 war gemergt, der Dienst lief aber noch mit dem alten Skript, und die Regel für den Scope war nicht eingerichtet. Seit 11:22 Uhr gilt beides. Die Probe setzte die Speichergrenze des Scopes für Sekunden knapp über den Verbrauch und hob sie danach auf. Der Neustart durch den Dienst nach Speichermangel kam dabei nicht vor; ihn belegen nur die Unit-Tests. Beim Einrichten fiel 331 auf.
