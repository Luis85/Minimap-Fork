# Messung zu agenten-zugriff/67: Kern aus `minimap serve` unter Linux

Gehört als Kommentar in das Ticket.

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
