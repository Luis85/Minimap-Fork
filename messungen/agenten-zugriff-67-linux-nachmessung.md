# Nachmessung agenten-zugriff/67 (2026-12-26, Stand `378bc94dab`)

**Umgebung:** Ubuntu 24.04.5, systemd 255 als PID 1 in eigenen Namensräumen, Electron 45.7.0. Alles lief als uid 1000 mit Sandbox. „Mit Session“ heißt wie zuvor: Fake-CLI meldet `busy`, dazu ein Terminal des Kerns, Fenster im Tray. Der Dienst des Nutzers lief mit der Unit wörtlich aus `docs/howto/minimap-als-dienst.md`. Im Testbau war `~/Minimap/resources/bin/minimap` dabei ein Skript mit `exec`.

„Geordnet“ heißt: Code 0, Tür-Datei weg, `Result=success`, Ausgabe genau einmal, etwa „Dienst wird beendet (eine Session läuft)“.

### 1. Dienst mit `KillMode=mixed`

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

### 2. Gegenprobe Terminal, mit laufender Session

Ein einzelnes SIGTERM, danach 8 s beobachtet:

| Start | an die CLI | an den Kern |
| --- | --- | --- |
| gewöhnlich, kein Dienst | läuft weiter, 5 von 5 | läuft weiter, 5 von 5 |
| Terminal, das selbst ein Dienst ist | läuft weiter, 5 von 5 | läuft weiter, 5 von 5 |

Die Ausgabe ist jeweils „Kern läuft weiter: eine Session läuft …“. Keiner dieser Kerne galt als Dienst.

### 3. `shutdown` am echten Kern

logind und polkit waren echt, `poweroff.target` war harmlos ersetzt.

| Start | Arbeit | Ergebnis |
| --- | --- | --- |
| Terminal | ohne, Session, ungespeichert | 5, 15 und 5 Läufe, alle mit Sperre `shutdown`, Schritte gelaufen, Tür weg, Code 0 |
| Dienst des Nutzers | ohne, Session, ungespeichert | 5, 10 und 5 Läufe, ebenso |
| Dienst des Systems | Session | 5 von 5, ebenso |
| Terminal und Nutzerdienst | Session, Schritt 1 s | 10 von 10: logind wartet, bis der Schritt fertig ist |
| Terminal | Session, Schritt 8 s | logind wartet 5,02 bis 5,04 s (5 von 5), wie im ADR genannt |

Ohne System-Bus startete der Kern in allen Läufen zu 1, 2 und 4, bis auf den einen aus Abweichung 1.

### 4. `control-group` (Unit aus der Anleitung, nur `KillMode` geändert)

| Dienst | ohne Session | mit Session |
| --- | --- | --- |
| Nutzer | 4 von 5 Code 0, 1 SIGTRAP; Tür weg | 5 von 5 SIGTRAP, CLI-Code 1; Tür liegt in 3 von 5 |
| System | 3 von 5 Code 0, 2 SIGTRAP; Tür weg | 5 von 5 SIGTRAP, CLI-Code 1; Tür weg |

Das entspricht ADR und Anleitung.

### Zusätzlich: Verwalter des Nutzers angehalten (Ersatz für das Abmelden, `mixed`)

- Ohne Arbeit: 5 von 5 Code 0, Tür weg.
- Mit Session: 18 von 20 Code 0 und Tür weg. In 2 von 20 bleibt die Tür liegen, einmal davon mit SIGABRT und CLI-Code 1.
- Vorher blieb sie mit Session 10 von 10 liegen. ADR und Anleitung nennen diese Grenze.

## Abweichungen nach Schwere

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

## Nicht gemessen

- Echtes Abmelden von GNOME oder KDE und der Zustand `closing` bei logind. Das Kriterium dazu bleibt offen.
- Verlust der Anzeige unter X11 und Wayland auf diesem Stand. Die früheren Werte stammen von `c0b767455b`.
- Ein echtes Herunterfahren bis zum Ende, mit dem SIGTERM von systemd danach.
- Das gebaute Paket mit laufender Session und mit `shutdown`.
- Echtes `claude --bg`, AppImage, systemd vor 248.
- Die Windows- und macOS-Teile des Diffs. Die Abweisung von root (`linux-root`) habe ich nur gelesen.
