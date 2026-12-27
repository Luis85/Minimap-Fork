# 67: Der Kern ohne Fenster endet mit der Sitzung des Systems

**What to build:** Meldet sich der Nutzer unter Windows oder Linux ab oder fährt der Rechner herunter, endet der Kern aus `minimap serve` ohne Fenster auch bei laufender oder ungespeicherter Arbeit, ebenso, wenn der Nutzer den Dienst anhält, in dem er läuft. Er hält das System nicht auf und baut ab, soweit ihm Zeit bleibt.

**Type:** task

**Blocked by:** 33

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 256, 263, 284, 289, 308

**Anforderungen:** A25

Meilenstein M3; das Ticket hält M2 nicht auf. macOS steht in [64](64-hinweis-wenn-der-kern-das-abmelden-am-mac-aufhaelt.md), weil dort ein Hinweis dazugehört (E274).

Stand `pr-369/agenten-zugriff-33`, aus dem Code gelesen, nicht erprobt:

- **Windows:** `query-session-end` und `session-end` meldet Electron nur an Fenstern (`src/main/adapters/electron/app-shell.ts`). Ohne Fenster erfährt der Kern nichts, das System beendet ihn hart, und die Datei der Tür bleibt liegen. Liegt ein Fenster im Tray, hält der Kern `query-session-end` ohne ein Wort an, sobald etwas offen ist (`src/main/app/quit-flow.ts`).
- **Linux:** SIGTERM ist eine Bitte, bei SIGHUP endet der Kern, sobald ihn nichts mehr hält (`src/main/app/serve-core.ts`). Was mit laufender Arbeit geschieht, hängt davon ab, wer das Signal bekommt:
  - **CLI und Kern zugleich**, der Regelfall, wenn systemd einen Dienst oder die ganze Sitzung beendet (Vorgabe `KillMode=control-group`): Die CLI reicht ihres als Zeile `stop` weiter (`src/main/app/minimap-serve.ts`), der Kern zählt zwei Bitten binnen fünf Sekunden und endet sofort, auch mit laufender Session.
  - **Nur der Kern:** Er läuft weiter, bis die Arbeit zu Ende ist oder das System ihn hart beendet.

Woran der Kern das Ende der Sitzung erkennt:

| System | Zeichen | Was der Kern tut |
| --- | --- | --- |
| Windows | `session-end` an einem Fenster, das nie erscheint und nur dafür da ist | sofort die Schritte des Beendens |
| Linux, Herunterfahren und Neustart | `shutdown` von Electrons `powerMonitor` (Linux und macOS; der Kern nutzt es nur unter Linux) | im Ereignis sofort `preventDefault()`, dann die Schritte des Beendens, danach beendet er sich selbst |
| Linux, Abmelden von der grafischen Oberfläche | Verliert der Prozess seine Anzeige, endet er; das ist zu messen | nichts Eigenes, solange die Messung es bestätigt |
| Linux, Ende einer SSH- oder Textsitzung | die Eingabe der CLI endet, SIGHUP | gilt als geschlossenes Terminal (Folgerung aus E256, E263): Laufende Arbeit hält ihn |
| Linux, als Dienst gestartet (systemd): der Rechner fährt herunter | wie oben `shutdown` von `powerMonitor`, vor dem Signal an den Dienst | wie oben (E284) |
| Linux, als Dienst gestartet: der Nutzer hält den Dienst an, oder er meldet sich ab und der Dienst endet damit | SIGTERM an einen Kern, den der Dienstverwalter gestartet hat: `SYSTEMD_EXEC_PID` nennt den Prozess der CLI; das ist zu messen | sofort die Schritte des Beendens, auch mit laufender Arbeit (E284, E289) |

Ohne `preventDefault()` schiebt Electron das Herunterfahren nicht auf (`node_modules/electron/electron.d.ts`, Ereignis `shutdown`); der Kern bekäme dann keine Zeit zum Abbauen. Wie lange der Aufschub reicht, begrenzt das System.

Außerhalb eines Dienstes bleibt ein einzelnes SIGTERM eine Bitte: Der Kern kann `kill` nicht vom Ende der Sitzung unterscheiden. `INVOCATION_ID` allein taugt nicht als Zeichen für einen Dienst: Ein Terminal, das selbst als Dienst läuft, vererbt die Variable an alles, was darin startet.

Was beim Anhalten mit den Sessions geschieht, bestimmt auch die Unit. In der Vorgabe `KillMode=control-group` schickt systemd SIGTERM an jeden Prozess der cgroup, also auch an die Sessions, die der Kern gestartet hat; `detached` gibt ihnen eine eigene Session von Unix, keine eigene cgroup. Eine Session, die auf SIGTERM endet, ist damit weg, ohne dass der Kern sie beendet hat. Mit `KillMode=mixed` oder `process` bekommt nur die CLI das Signal; der Kern beendet die Sessions dann selbst. Das folgt aus dem Handbuch (`systemd.kill`) und dem Code und ist nicht mit einer Unit erprobt.

## Abnahmekriterien

- [ ] Windows: Beendet das System die Sitzung, während der Kern ohne Fenster läuft, laufen sofort und ohne Rückfrage die Schritte des Beendens, auch mit laufender Session und mit ungespeicherter Änderung in einem Fenster im Tray. Reicht die Zeit, ist die Datei der Tür danach weg.
  - Prüfung: critical · Test des Ablaufs mit `session-end` aus dem Fake der Hülle, je Art von Arbeit; von Hand unter Windows: abmelden und herunterfahren mit laufender Session · manual
- [x] Windows: Ist kein Fenster offen, hält der Kern `query-session-end` nie an, auch nicht mit laufender Arbeit. Mit offenem Fenster fragt die App wie bisher.
  - Prüfung: critical · Test je Fall: ohne Fenster, nur im Tray, offenes Fenster · manual
  - Beleg: test · serve-core.test.ts prüft query-session-end im Tray und mit offenem Fenster · 7e698d6d4b
- [ ] Das Fenster, das nur dem Zeichen dient, entsteht nur im Kern aus `minimap serve` und nur unter Windows. Es erscheint nirgends, lädt keine Seite, hält den Kern nicht, zählt für `minimap stop`, Strg+C, `core.status` und das Beenden nach dem letzten Fenster nicht als Fenster und lässt die Operationen der Ansicht weiter `no-window` antworten.
  - Prüfung: critical · Test je genanntem Weg; Lauf am gebauten Paket unter Windows · manual
- [x] Linux: Meldet das System das Herunterfahren oder den Neustart, ruft der Kern noch im Ereignis `preventDefault()` auf, führt sofort die Schritte des Beendens aus, auch mit laufender Arbeit, und beendet sich danach selbst. Reicht die Zeit, ist die Datei der Tür danach weg. Das gilt auch, wenn er als Dienst läuft. Unter macOS und Windows meldet er sich für dieses Ereignis nicht an. Gibt es den Dienst nicht, der es meldet (logind), startet der Kern trotzdem und bleibt bei seinem Verhalten auf SIGTERM.
  - Prüfung: critical · Test des Ablaufs mit dem Ereignis aus dem Fake der Hülle, auch mit einem Schritt, der warten lässt. Der Fake verhält sich wie Electron: Ohne `preventDefault()` im Ereignis fährt er sofort herunter, und der wartende Schritt kommt nicht zu Ende; der Test ist ohne den Aufruf rot. Start ohne System-Bus; von Hand unter Linux: herunterfahren mit laufender Session, einmal aus dem Terminal und einmal als Dienst gestartet · manual
  - Beleg: test · Echtes logind mit ersetztem poweroff.target, Terminal und Dienst, laufende Session und ungespeicherte Änderung, wartender Schritt 10/10 fertig · 378bc94dab
- [ ] Linux: Nach dem Abmelden von der grafischen Oberfläche läuft kein Prozess des Kerns mehr, auch mit laufender Session. Die Messung steht unter `## Comments`. Bleibt der Kern dabei übrig, beendet er sich, sobald seine grafische Sitzung bei logind endet (Zustand `closing`).
  - Prüfung: critical · Messung von Hand unter X11 und Wayland; Test des Zusatzes, falls er nötig ist · manual
- [x] Linux, direkt gestarteter Dienst mit `KillMode=mixed` (E308): Beim Anhalten genügt das erste SIGTERM an der CLI. Bei laufender Session und ungespeicherter Arbeit endet der Kern geordnet. Die Ausgabe nennt einmal die betroffene Arbeit, Exitcode 0. Mit `control-group` kann der Kern vor Ende des Abbaus mit Fehler abbrechen. Anleitung und ADR nennen diese Grenze. Ein in einem Terminal gestarteter Prozess gilt nicht wegen geerbter Umgebungsvariablen als Dienst.
  - Prüfung: critical · Test der Zustellung an CLI, Kern und beide, mit und ohne Arbeit. Gegenprobe aus einem Terminal. Dienst mit `systemctl --user stop` und laufender Session unter `mixed` prüfen. `control-group` als Vergleich dokumentieren · manual
  - Beleg: test · Nachmessung der Leitung mit systemd 255, SIGTERM an CLI, Kern und beide, Paket mit der dokumentierten Unit nach Bereitschaft 15/15 geordnet · 378bc94dab
- [x] Außerhalb eines Dienstes wirken SIGTERM, SIGHUP und das geschlossene Terminal wie in 33: Eine einzelne Bitte beendet laufende Arbeit nicht.
  - Prüfung: critical · Bestehende Tests zu `serve-core` laufen unverändert · manual
  - Beleg: test · serve-core.busy.test.ts, serve-core.claude.test.ts und serve-core.test.ts grün · 7e698d6d4b
- [ ] Beendet das System den Kern hart, ist der nächste Start sauber: Er schreibt die liegen gebliebene Datei der Tür neu, und nichts wird von selbst fortgesetzt.
  - Prüfung: critical · E2E: Kern mit laufender Session hart beenden, neu starten · manual
- [x] ADR `0059-kern-ohne-fenster-mit-lokaler-tuer` nennt je System, woran der Kern das Ende der Sitzung erkennt, was er dann tut und wo ihn das System hart beendet (E284), dazu das Verhalten als Dienst: beim Herunterfahren, beim Abmelden, beim Anhalten des Dienstes (E289), und dass systemd in der Vorgabe `KillMode=control-group` auch die Prozesse der Sessions beendet.
  - Prüfung: review · Nachtrag im Diff · manual
  - Beleg: commit · ADR 0059, Nachtrag mit Systemsignalen und Grenzen des Dienstbetriebs · 7e698d6d4b

## Comments

- 2026-12-25: Angelegt nach der Prüfung von E284 (`abmelden-beendet-kern`). Das Verhalten beim Ende der Sitzung stand als Kriterium in 64, einem Ticket für macOS mit `needs-triage`, und war so nicht baubar. Folgerungen des Autors, nicht eigens gefragt: Das Ende einer SSH- oder Textsitzung zählt als geschlossenes Terminal, und ein einzelnes SIGTERM bleibt eine Bitte.
- 2026-12-25 (Prüfung, EIN336-1 und EIN336-2): Das vierte Kriterium verlangt jetzt `preventDefault()`, und der Fake prüft es; ohne den Aufruf schiebt Electron nicht auf. Neu sind die zwei Kriterien zum Dienst. Der alte Satz „wartet, bis das System ihn hart beendet“ stimmte im Regelfall nicht: Erreicht SIGTERM CLI und Kern zugleich, endet der gebaute Kern sofort. Beim Herunterfahren entspricht das E284, aber nur aus Versehen; ein angehaltener Dienst verlöre so nach E263 geschützte Arbeit. Kein Kriterium ist gelockert.
- 2026-12-25 (Nachprüfung zu EIN336-2): Zwei Berichtigungen.
  - Das Kriterium zum einzelnen SIGTERM ließ alle Tests zu `serve-core` unverändert; einer davon verlangt aber, dass die Zeile der CLI und ein Signal am Kern zusammen durchsetzen, also genau die doppelte Zustellung. Beides zugleich war nicht erfüllbar. Er darf darum den Weg seiner zweiten Bitte ändern. Seine Aussage, dass die zweite Bitte nicht auf die Prüfung der ersten wartet, bleibt, und zweimal derselbe Weg setzt weiter durch (A25).
  - „Laufende Arbeit hält ihn“ versprach beim Anhalten eines Dienstes mehr, als der Kern leisten kann: systemd beendet in der Vorgabe auch die Prozesse der Sessions. Das Kriterium verlangt jetzt, was am Kern liegt, und die Prüfung von Hand nennt den `KillMode`. Was der Kern dafür tun muss, ist gleich geblieben.
- 2026-12-25: Der Nutzer hat die offene Frage beantwortet (`kern-als-dienst`; „ja, beide Empfehlungen annehmen“ im Chat): Wer den Dienst anhält, beendet Minimap auch bei laufender Arbeit (E289). Damit entfällt das Kriterium, nach dem ein doppelt zugestelltes SIGTERM als eine Bitte zählt: Es hielt nur bis zur Antwort das Engere fest. An seiner Stelle verlangt ein Kriterium das geordnete Ende beim ersten Signal, für Anhalten und Abmelden zusammen. Der Test in `serve-core.busy.test.ts` bleibt dadurch unverändert. Dass `SYSTEMD_EXEC_PID` als Zeichen trägt, ist ein Vorschlag aus dem Handbuch, nicht erprobt.
- 2026-12-25 (Hinweise des Reviews für den Bau, kein Befund): `SYSTEMD_EXEC_PID` nennt laut Handbuch (`systemd.exec`, ab Version 248) den Prozess aus `ExecStart=`. Vergleichen muss darum die CLI mit ihrer eigenen PID, nicht der Kern, und es ihm sagen. Startet die Unit ein Shell-Skript ohne `exec`, trägt das Zeichen nicht; vor 248 fehlt es. Mit einer echten Unit hat es noch niemand gemessen.

- 2026-12-26 · Paket 01. Windows 11 und Electron 45.7.0: Der unsichtbare Empfänger hatte null Browserfenster und null Webinhalte, empfing ein künstliches `session-end` einmal, verschwand beim ersten Browserfenster und entstand nach dessen Schließen erneut. Aufräumen ließ null Fenster übrig. Ablauf und Aufschub unter Linux über Fakes geprüft, einschließlich wartendem Schritt. Echte Abmeldung, Paketlauf, Linux ohne System-Bus, X11, Wayland und systemd fehlen. Die Messung und die spätere Entscheidung E308 stehen unten. `kern-ohne-fenster` und der Neustart nach hartem Ende brauchen außerdem die getrennte Windows-Korrektur der Übertragssitzung.

### Messung der Leitung vor dem Umbau

Quelle: [Koordination, 915c24ae7e](https://github.com/Luis85/Minimap-Fork/blob/915c24ae7e/messungen/agenten-zugriff-67-linux.md). Die Ergebnisse betreffen die Basis. Der Vorschlag zur Dienstkonfiguration wurde anschließend als E308 entschieden.

2026-12-26 (Messung unter Linux, Stand `c0b767455b` = `pr-369/stand-m3`):

**Kurz**
1. `SYSTEMD_EXEC_PID` == eigene PID der CLI trägt als Zeichen des Dienstes, solange `ExecStart` die CLI direkt oder über `exec` startet.
2. Mit `KillMode=control-group` bekommen auch die Hilfsprozesse von Chromium SIGTERM. Der Kern bricht dann oft binnen 25 bis 140 ms selbst ab (SIGTRAP). Für Schritte, die warten, bleibt keine Zeit, und „Exitcode 0“ ist so nicht erreichbar.
3. Unter `systemctl --user` mit Session-Bus liegt der Kern meist nicht in der cgroup des Dienstes, sondern in einem eigenen `app-electron-<pid>.scope`. Endet der Session-Bus, endet der Kern sofort ohne die Schritte des Beendens.
4. Das erste Abonnement von `powerMonitor` `shutdown` ist in Electron 45.7.0 wirkungslos. Erst ein zweiter Zuhörer an `powerMonitor` schaltet es scharf.

**Umgebung:** Ubuntu 24.04.5, Kernel 6.18.44, systemd 255 (255.4-1ubuntu8.19), Electron 45.7.0, Node 24, Testbau `out-e2e`. Bis auf die Läufe mit uid 1000 lief der Kern als root mit `--no-sandbox`.

**Vorgehen:** systemd lief als echtes PID 1 in eigenen Namensräumen (pid, mount, cgroup, uts, ipc) mit reinem cgroup v2. Die CLI ist `serve-cli-entry.mjs`, per `node -r` um ein Protokoll ihrer Signale und des Kern-Endes ergänzt. „Mit Session“ heißt: `agents.json` meldet `busy`, die Umgebung liegt im Tray, und der Kern hält ein Terminal mit `terminal-fixture.cjs`. Diese Fixture protokollierte im Wegwerf-Worktree zusätzlich ihre Signale. `TimeoutStopSec` war 10 s statt der Vorgabe 90 s. Zeiten zählen ab dem Auslöser.

**1. Zeichen des Dienstes** (je 5 von 5)

| Start | CLI: `SYSTEMD_EXEC_PID` == eigene PID |
| --- | --- |
| `ExecStart` direkt | ja |
| Skript mit `exec` | ja |
| `bash -c "minimap serve"` (bash ersetzt sich selbst) | ja |
| Skript ohne `exec` | nein (PID des Skripts) |
| `dash -c "minimap serve"` | nein |
| Terminal als Dienst (`script` mit bash darin) | nein |
| dasselbe, in der Shell mit `exec` | nein |

- `INVOCATION_ID` war in allen 35 Fällen gesetzt, taugt also nicht.
- Der Kern erbt denselben Wert und sieht darum nie seine eigene PID.
- Unter `systemd --user` war das Zeichen in allen Läufen von `systemctl --user stop` und zum Verwalter ebenfalls gleich.

**2a. `systemctl stop`, Dienst des Systems (ohne Session-Bus)**

| KillMode | Session | SIGTERM an | Ende des Kerns | Tür-Datei | Unit |
| --- | --- | --- | --- | --- | --- |
| control-group | ohne | CLI, Kern, Hilfsprozesse | 27 bis 78 ms; 6 von 15 Code 0, **9 von 15 SIGTRAP** | weg, 15 von 15 | bei SIGTRAP CLI-Code 1, `Result=exit-code` |
| control-group | mit | dazu die Session | 61 bis 87 ms; **10 von 10 SIGTRAP** | weg, 10 von 10 | CLI-Code 1 |
| mixed | ohne | nur CLI | 36 bis 67 ms, 10 von 10 Code 0 | weg, 10 von 10 | Erfolg |
| mixed | mit | nur CLI | lehnt ab („eine Session läuft“), SIGKILL nach der Frist, 5 von 5 | **liegt**, 5 von 5 | `Result=timeout` |

- Die Session endet bei `control-group` durch das SIGTERM von systemd nach etwa 10 ms, also vor dem Kern. Bei `mixed` endet sie erst mit dem SIGKILL.
- Die 15 Läufe ohne Session sind je 5 unter X11, ohne Anzeige (headless) und als uid 1000 mit Sandbox. Der Abbruch kommt in allen drei Umgebungen vor.
- Ursache laut stderr: Zygote, GPU- und Netzwerkprozess sind beendet, dann `FATAL … GPU process isn't usable. Goodbye.`
- Gegenprobe mit einem künstlichen Schritt von 1 s beim Beenden:
  - `control-group`: 0 von 5 fertig, 5 von 5 SIGTRAP. Mit `--disable-gpu` ebenso.
  - `control-group` mit `--in-process-gpu`: 5 von 5 fertig, Code 0. Nur als Probe, Nebenwirkungen nicht geprüft.
  - `mixed`: 5 von 5 fertig, Code 0.

**2b. Dienst des Nutzers (`systemd --user`, uid 1000, mit Session-Bus)**

Der Kern lag in 35 von 40 Läufen, in denen ich nachgesehen habe, in `app-electron-<pid>.scope`, die Session mit ihm. In der Unit blieben CLI und Hilfsprozesse. Der Scope entsteht vermutlich durch Chromium selbst (`StartTransientUnit` und `app-$1-$2.scope` stehen im Programm).

| Auslöser | KillMode | Session | Ergebnis |
| --- | --- | --- | --- |
| `systemctl --user stop` | control-group | ohne | 4 von 10 Code 0, 6 von 10 SIGTRAP; Tür weg |
| | control-group | mit | Kern und Session bekommen **kein** SIGTERM. Der Kern lehnt die eine Bitte der CLI ab und bricht ohne Schritte ab, weil seine Hilfsprozesse fort sind: 10 von 10 SIGTRAP, Tür **liegt** |
| | mixed | ohne | 10 von 10 Code 0, Tür weg |
| | mixed | mit | 10 von 10 bis zur Frist, dann SIGKILL, Tür **liegt** |
| Verwalter des Nutzers angehalten (Ersatz für das Abmelden) | control-group | ohne | 3 von 5 Code 0, 2 von 5 SIGTRAP; Tür liegt in 2 von 5 |
| | mixed | ohne | 5 von 5 Code 0, Tür weg |
| | control-group | mit | 9 von 10 SIGTRAP, 1 von 10 Code 0; ohne Schritte, Tür **liegt** 10 von 10 |
| | mixed | mit | 10 von 10 Code 0, aber ohne Schritte (kein `will-quit`), Tür **liegt** 10 von 10 |
| nur `dbus.service` des Nutzers angehalten | mixed | ohne und mit | Kern endet nach 32 bis 139 ms ohne Schritte (9 von 10 Code 0, 1 von 10 SIGABRT), Tür **liegt** 10 von 10 |

Die Session endet in allen Läufen mit dem Kern oder kurz vor ihm, teils durch SIGHUP.

**3. Verlust der Anzeige** (kein Dienst, kein Bus)

| Anzeige | beendet mit | Kern ohne Session | Kern mit Session | Code | Tür-Datei |
| --- | --- | --- | --- | --- | --- |
| Xvfb | SIGTERM, SIGKILL (je 5) | 5 bis 31 ms | 5 bis 26 ms | 1, 20 von 20 | **liegt**, 20 von 20 |
| weston 13 (headless) | SIGTERM, SIGKILL (je 5) | 5 bis 28 ms | 5 bis 6 ms | 1, 20 von 20 | **liegt**, 20 von 20 |

- Der Kern endet ohne Schritte des Beendens, die Session 14 bis 37 ms nach dem Auslöser, die CLI meldet Code 1.
- Kein Kern blieb übrig.

**4. System-Bus, logind und `shutdown`**
- `minimap serve` wird ohne System-Bus „bereit“, in allen Läufen zu 1 und 3 (75 von 75). Auf stderr steht nur `Failed to connect to the bus`.
- Eine kleine Electron-Probe mit Abonnement von `shutdown` startet und läuft ohne Bus, mit Bus ohne logind und mit logind, je 5 von 5.
- Echtes logind, `systemctl poweroff` auf ein harmloses `poweroff.target` umgeleitet, je 5 Läufe:

| Abonnement | Sperre `shutdown` bei logind | Ergebnis |
| --- | --- | --- |
| `shutdown` als erster Zuhörer an `powerMonitor` | **keine**, nur `sleep` | **Ereignis kommt nie, 0 von 15**; Herunterfahren nach 9 bis 19 ms |
| vorher ein anderer Zuhörer (`suspend`), ohne `preventDefault()` | ja | Ereignis nach 4 bis 9 ms, kein Aufschub |
| ebenso, mit `preventDefault()`, Schritt 1 s | ja | Schritt fertig; Herunterfahren nach 1,02 bis 1,04 s, sobald der Prozess endet |
| ebenso, Schritt 8 s | ja | logind wartet nur rund 5 s |

- `shutdown` zweimal anmelden wirkt genauso wie der andere Zuhörer (15 von 15).
- Ursache, im Programm von Electron gelesen: `PowerMonitor` zählt die Zuhörer im ersten `newListener`, bevor der neue eingetragen ist. Die Beobachtung für `shutdown` hängt er erst danach an.

**Nicht gemessen**
- Echtes Abmelden von GNOME oder KDE und eine echte Sitzung in logind (`closing`, `KillUserProcesses`). Es gab keine Desktop-Sitzung. „Verwalter angehalten“ und „Anzeige beendet“ sind Ersatz.
- Ein Kern ohne Anzeige beim Abmelden. Der Verlust der Anzeige betrifft ihn nicht.
- Das gebaute Paket und die CLI als eigenes Programm; der Name des Scopes ist dort vermutlich anders.
- Echtes `claude --bg` mit eigenem Hintergrundprozess, `KillMode=process`, systemd vor 248, die Frist von 90 s.
- Der Kern selbst mit `shutdown`: Er abonniert es noch nicht, gemessen ist nur die Probe.

**Folgerung für das Zeichen des Dienstes**
- Die CLI vergleicht `SYSTEMD_EXEC_PID` mit `process.pid` und sagt dem Kern, dass er als Dienst läuft. `INVOCATION_ID` und ein Vergleich im Kern mit der eigenen PID taugen nicht.
- Grenzen für ADR und Anleitung: Ein Skript ohne `exec` und `sh -c` mit dash gelten nicht als Dienst. Umgekehrt gälte eine Shell, die selbst `ExecStart` ist und in der jemand `exec minimap serve` tippt, als Dienst (aus „Skript mit exec“ gefolgert, nicht eigens gemessen).
- SIGTERM an der CLI muss reichen. Unter `systemd --user` bekommt der Kern beim Anhalten der Unit meist gar kein Signal. Die CLI sollte darum bei erkanntem Dienst eine eigene, durchsetzende Zeile schicken statt der Bitte `stop`.
- Das Zeichen allein genügt nicht: Mit `control-group` bricht der Kern trotzdem ab, sobald ein Schritt wartet. Vorschlag: eine Unit mit `KillMode=mixed` dokumentieren und das Kriterium „Exitcode 0“ für `control-group` ändern. Das ist eine Entscheidung des Nutzers.
- Beim Abmelden (Bus oder Anzeige fort) ist die liegen gebliebene Tür-Datei der Regelfall. Das Kriterium „nächster Start sauber“ trägt dort die Last.
- Für `shutdown` muss vorher ein weiterer Zuhörer an `powerMonitor` hängen. Der Fake der Hülle sollte das nachbilden, sonst bleibt der Test grün, obwohl das Ereignis nie kommt.

### Umsetzung nach der Messung

- 26.12.2026 · `a1b2f561a2` und `378bc94dab`. [Unit und Anleitung](../../../docs/howto/minimap-als-dienst.md) für E308. Die CLI sendet `service-stop`. Der Kern führt bei Signal und Zeile die Schritte nur einmal über `sessionEnd` aus. Tests für die drei Zustellwege, ruhenden Kern, laufende Session und ungespeicherte Änderung sowie den Aufschub beim zweiten Monitor-Abonnement grün. Die Linux-Messung oben war vor der Korrektur. Die Nachmessung folgt unten. Die echte Abmeldung am Desktop ist offen. Unter Windows scheitert der E2E-Neustartfall bereits vor dem harten Ende an der fehlenden Bereitschaft des Kerns.

## Nachmessung agenten-zugriff/67 (2026-12-26, Stand `378bc94dab`)

[Bericht der Leitung](https://github.com/Luis85/Minimap-Fork/blob/9fcab8fee0/messungen/agenten-zugriff-67-linux-nachmessung.md). Den Hinweis zum Start vor der Anmeldung enthält die Anleitung inzwischen.

**Umgebung:** Ubuntu 24.04.5, systemd 255 als PID 1 in eigenen Namensräumen, Electron 45.7.0. Alles lief als uid 1000 mit Sandbox. „Mit Session“ heißt wie zuvor: Fake-CLI meldet `busy`, dazu ein Terminal des Kerns, Fenster im Tray. Der Dienst des Nutzers lief mit der Unit wörtlich aus `docs/howto/minimap-als-dienst.md`. Im Testbau war `~/Minimap/resources/bin/minimap` dabei ein Skript mit `exec`.

„Geordnet“ heißt: Code 0, Tür-Datei weg, `Result=success`, Ausgabe genau einmal, etwa „Dienst wird beendet (eine Session läuft)“.

#### 1. Dienst mit `KillMode=mixed`

| Auslöser | Dienst des Nutzers | Dienst des Systems (`User=1000`) |
| --- | --- | --- |
| `stop`, ohne Arbeit | geordnet 10 von 10 (5 davon ohne Anzeige) | geordnet 5 von 5 |
| `stop`, mit Session | geordnet 4 von 5, Wiederholung 20 von 20; ein Lauf kam nicht bis „bereit“ (Abweichung 1) | geordnet 5 von 5 |
| `stop`, ungespeicherte Änderung im Tray | geordnet 5 von 5 | geordnet 5 von 5 |
| SIGTERM nur an die CLI | ohne und mit Session je 5 von 5 | mit Session 5 von 5 |
| SIGTERM nur an den Kern | ohne und mit Session je 5 von 5 | mit Session 5 von 5 |
| SIGTERM an beide | ohne und mit Session je 5 von 5, Ausgabe einmal | mit Session 5 von 5, Ausgabe einmal |
| künstlicher Schritt von 1 s beim Beenden, mit Session | `stop`: Schritt fertig, 5 von 5 | an beide: Schritt fertig, 5 von 5 |

- Der Kern endete meist nach 50 bis 270 ms, unter Last einmal nach 752 ms.
- Das klappt auch, wenn der Kern im eigenen Scope liegt.

**Gebautes Linux-Paket** (`electron-builder --linux dir`) mit derselben Unit; ein Drop-in leitete nur die Ausgabe in eine Datei:
- `stop` nach „bereit“: 15 von 15 geordnet, davon 5 ohne Anzeige. In den drei Läufen, in denen ich die Prozesse benannt habe, blieb keiner von Minimap übrig.
- `stop` mitten im Start (200 bis 1600 ms): 14 von 14 geordnet.
- `stop` nach 50 ms: 2 von 2 endet die CLI am Signal, vor dem Kern. Keine Tür-Datei, `Result=success`.

#### 2. Gegenprobe Terminal, mit laufender Session

Ein einzelnes SIGTERM, danach 8 s beobachtet:

| Start | an die CLI | an den Kern |
| --- | --- | --- |
| gewöhnlich, kein Dienst | läuft weiter, 5 von 5 | läuft weiter, 5 von 5 |
| Terminal, das selbst ein Dienst ist | läuft weiter, 5 von 5 | läuft weiter, 5 von 5 |

Die Ausgabe ist jeweils „Kern läuft weiter: eine Session läuft …“. Keiner dieser Kerne galt als Dienst.

#### 3. `shutdown` am echten Kern

logind und polkit waren echt, `poweroff.target` war harmlos ersetzt.

| Start | Arbeit | Ergebnis |
| --- | --- | --- |
| Terminal | ohne, Session, ungespeichert | 5, 15 und 5 Läufe, alle mit Sperre `shutdown`, Schritte gelaufen, Tür weg, Code 0 |
| Dienst des Nutzers | ohne, Session, ungespeichert | 5, 10 und 5 Läufe, ebenso |
| Dienst des Systems | Session | 5 von 5, ebenso |
| Terminal und Nutzerdienst | Session, Schritt 1 s | 10 von 10: logind wartet, bis der Schritt fertig ist |
| Terminal | Session, Schritt 8 s | logind wartet 5,02 bis 5,04 s (5 von 5), wie im ADR genannt |

Ohne System-Bus startete der Kern in allen Läufen zu 1, 2 und 4, bis auf den einen aus Abweichung 1.

#### 4. `control-group` (Unit aus der Anleitung, nur `KillMode` geändert)

| Dienst | ohne Session | mit Session |
| --- | --- | --- |
| Nutzer | 4 von 5 Code 0, 1 SIGTRAP; Tür weg | 5 von 5 SIGTRAP, CLI-Code 1; Tür liegt in 3 von 5 |
| System | 3 von 5 Code 0, 2 SIGTRAP; Tür weg | 5 von 5 SIGTRAP, CLI-Code 1; Tür weg |

Das entspricht ADR und Anleitung.

#### Zusätzlich: Verwalter des Nutzers angehalten (Ersatz für das Abmelden, `mixed`)

- Ohne Arbeit: 5 von 5 Code 0, Tür weg.
- Mit Session: 18 von 20 Code 0 und Tür weg. In 2 von 20 bleibt die Tür liegen, einmal davon mit SIGABRT und CLI-Code 1.
- Vorher blieb sie mit Session 10 von 10 liegen. ADR und Anleitung nennen diese Grenze.

### Abweichungen nach Schwere

**Schwer:** keine.

**Mittel**
1. **Ein Start als Nutzerdienst kam 30 s lang nicht bis „bereit“** und schrieb nichts auf die Ausgabe. Das war einmal, bei Last um 13 durch andere Arbeit auf dem Rechner. In 20 gezielten Wiederholungen trat es nicht wieder auf. Die Ursache ist offen, weil ich damals keine Ereignisse mitgeschrieben habe. Es kann auch am Messaufbau liegen.

**Niedrig**
2. **Beim Abmelden fehlt manchmal der Grund.** In 2 von 20 Läufen stand nur „Dienst wird beendet“, obwohl eine Session lief. Vermutlich hat systemd sie schon vorher beendet. Beim bloßen Anhalten fehlte der Grund nie.
3. **Beim Herunterfahren nennt die CLI nichts**, auch nicht als Dienst. `sessionEnd` läuft an der Meldung `service-ending` vorbei. Weder ADR noch Kriterium verlangen dort eine Ausgabe.
4. **Die Sperre bei logind endet kurz vor dem Prozess.** Der letzte Schritt `dispose` meldet `shutdown` ab, danach läuft noch Electrons eigenes Ende (etwa 20 bis 60 ms). Die Schritte davor sind geschützt, und die Tür war in allen Läufen weg. Käme später Arbeit nach `dispose` dazu, wäre sie ungeschützt.
5. **Lücke in der Anleitung (aus dem Code gelesen, nicht gemessen):** Startet der Dienst über `default.target`, bevor die Anzeige bekannt ist, läuft der Kern mit `--ozone-platform=headless`. Er kann dann kein Fenster öffnen, obwohl Dienst und Fenster laut Anleitung dasselbe Profil teilen. Ein Satz dazu würde helfen.
6. **`shutdown` wird erst nach dem Aufbau angemeldet** (`served` in `phases/surface.ts`, nur gelesen). Fährt das System während des Starts herunter, gibt es keinen Aufschub. Dann läuft noch keine Arbeit.

Am übrigen Diff unter `src/main` sind mir in diesen Wegen keine Fehler aufgefallen. `finishService` ist gegen Fehler und stumme Seiten abgesichert (250 ms).

### Nicht gemessen

- Echtes Abmelden von GNOME oder KDE und der Zustand `closing` bei logind. Das Kriterium dazu bleibt offen.
- Verlust der Anzeige unter X11 und Wayland auf diesem Stand. Die früheren Werte stammen von `c0b767455b`.
- Ein echtes Herunterfahren bis zum Ende, mit dem SIGTERM von systemd danach.
- Das gebaute Paket mit laufender Session und mit `shutdown`.
- Echtes `claude --bg`, AppImage, systemd vor 248.
- Die Windows- und macOS-Teile des Diffs. Die Abweisung von root (`linux-root`) habe ich nur gelesen.
