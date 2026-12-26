# Paket 01: Alle Systeme grün

**Branch:** `paket/01-alle-systeme` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Was der Umbau bisher gebaut hat, läuft auf Windows, macOS und Linux gleich gut. Der erste Testlauf auf allen Systemen war unter Windows rot.

## Voraussetzungen

Keine, das Paket kann sofort beginnen.

## Umfang

5 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [agenten-zugriff/64](../../agenten-zugriff/issues/64-hinweis-wenn-der-kern-das-abmelden-am-mac-aufhaelt.md) | Hinweis, wenn der Kern das Abmelden am Mac aufhält | nichts |
| [agenten-zugriff/66](../../agenten-zugriff/issues/66-minimap-serve-sagt-warum-es-nicht-als-root-startet.md) | `minimap serve` sagt, warum es unter Linux nicht als root startet | nichts |
| [agenten-zugriff/67](../../agenten-zugriff/issues/67-der-kern-ohne-fenster-endet-mit-der-sitzung-des-systems.md) | Der Kern ohne Fenster endet mit der Sitzung des Systems | nichts |
| [agenten-zugriff/70](../../agenten-zugriff/issues/70-minimap-serve-nennt-erweiterungen-die-auf-vertrauen-warten.md) | `minimap serve` nennt Erweiterungen, die auf Vertrauen warten | nichts |
| [agenten-zugriff/71](../../agenten-zugriff/issues/71-datenordner-unter-macos-und-windows-mit-nativem-aufruf-festhalten.md) | Datenordner unter macOS und Windows mit einem nativen Aufruf festhalten | nichts |

Einige dieser Tickets tragen noch `needs-triage`. Startet der Nutzer das Paket, sind sie damit freigegeben.

## Schon da

- Lauf auf allen Systemen vom 26. Dezember auf Commit `91b2c11fb0`: [Lauf 51924653359](https://github.com/Luis85/Minimap-Fork/actions/runs/51924653359).
- Windows, Plattformtests: 41 rot. `entries`, `services` in `tests/unit/main/app/data-folder/`, `rule`, `shown` in `tests/unit/main/data-folder/` (jeweils `.platform.test.ts`) und `tests/unit/main/app/minimap-cli-process.platform.test.ts` („Strg+C beendet ihn mit 0, auch wenn niemand die volle Pipe liest“). In `shown` kommt meist `outside-scope`, wo der Test etwas anderes erwartet; das sieht nach einer gemeinsamen Ursache aus, ist aber nicht untersucht.
- Windows, E2E: `erweiterungen-der-nutzerdaten-vertrauen.e2e.mjs:256` rot. Ein weiterer Teil wurde abgebrochen, das Ergebnis ist also unvollständig.
- Probe „Entfernen“ (`npm run probe:remove -- design-studio` und `-- interactions`) rot: Tests unter `tests/files/data-folder-studio.ts` und `tests/unit/main/app/data-folder/` importieren die entfernte Erweiterung.
- macOS: Die Jobs wurden abgebrochen, dort ist noch nichts belegt.
- Diese roten Prüfungen gehören zum Umfang, auch ohne eigenes Ticket. Sind sie nur auf einem anderen System zu belegen als auf deinem, behebe sie und schreibe unter „Ergebnis“, was dort noch laufen muss.

## Auftrag

Setze das ganze Paket um. Wie du vorgehst, womit du arbeitest und in welchen Schritten, entscheidest du. Der Skill `factory` wird dafür nicht verwendet.

1. Hole `pr-369/stand-m3` und merge ihn in diesen Branch.
2. Lies `AGENTS.md`, `docs/architecture.md`, den Plan ([Zielarchitektur](../../architecture/specs/zielarchitektur.md)) und die Tickets. Für Codex gilt zusätzlich `docs/agents/codex.md`.
3. Baue die Tickets mit Tests und Dokumentation.
4. Lass das Ergebnis unabhängig gegenprüfen, etwa in einem frischen Kontext, und behebe, was dabei auffällt, auch Kleineres.
5. Hake belegte Kriterien ab und stelle fertige Tickets in die Prüfspalte (siehe `docs/agents/issue-tracker.md`).

## Grenzen

- Gearbeitet wird nur im Fork `Luis85/Minimap-Fork` und nur auf diesem Branch. Den Übertrag ins Hauptprojekt macht eine andere Sitzung.
- Keinen Pull Request öffnen, bereit setzen oder mergen, nichts nach `main` pushen, kein Ticket schließen, keine Geschichte umschreiben. Verlangt eine Projektregel oder ein Skill einen Pull Request, gilt diese Datei.
- Keine Regel lockern, keine Erlaubnisliste verlängern und keinen Test abschalten, um grün zu werden.
- Eine Entscheidung, die Plan und Ticket nicht tragen, triffst du nicht. Schreibe die Frage mit deiner Empfehlung ins Ticket, lass es offen und arbeite am Rest weiter.
- Alle Operationen des Katalogs laufen über denselben Weg. Bräuchte eine Operation eigenen Code nur für CLI oder MCP, halte bei diesem Ticket an und frage.

## Fertig

- Jedes Ticket steht mit belegten Kriterien in der Prüfspalte oder ist mit einer genannten Frage offen.
- `npm run check`, `npm run quality:change -- --base origin/pr-369/stand-m3` (oder wie dein Remote für den Fork heißt) und die betroffenen E2E-Tests (`node tests/e2e/run.mjs --affected`) sind grün. Was du nicht prüfen konntest, etwa ein anderes System, steht dabei.
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/01-alle-systeme` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

### Stand vom 26. Dezember 2026

Basis `c0b767455b` in `ba735f4f79` gemergt. Geändert nur im Fork. Die Sitzung „Übertrag“ bearbeitet den Windows-Kanal zwischen CLI und Kern und den Strg+C-Fall. Beide bleiben hier unangetastet.

- **64 und 67.** Der Kern fragt am Mac bei laufender Arbeit zweisprachig nach. Windows empfängt das Sitzungsende ohne Seite, Linux bittet beim Herunterfahren sofort um Aufschub. Tests mit Ersatzteilen und Windows-Funktionsprobe des unsichtbaren Empfängers unter Electron 45.7.0 bestanden. Die [Linux-Messung](../../agenten-zugriff/issues/67-der-kern-ohne-fenster-endet-mit-der-sitzung-des-systems.md) der Leitung belegt die Erkennung des Dienstes und den harten Abbruch bei Anzeigeverlust auf der Basis. Nach E308 sendet die CLI beim Anhalten des Dienstes eine eigene Zeile. Die [Anleitung](../../../docs/howto/minimap-als-dienst.md) enthält die Unit mit `KillMode=mixed`. Die Leitung hat `378bc94dab` unter Linux mit systemd und logind nachgemessen. Im Paket endeten 15 von 15 Starts nach „bereit“ geordnet. Unter hoher Last fehlte bei einem Nutzerdienst im Testbau 30 s lang „bereit“, bei 20 Wiederholungen trat das nicht mehr auf. Die Ursache ist offen. Echte Abmeldung von GNOME und KDE und Abmeldung unter Windows und macOS fehlen. Bei `serve --folder` kann die asynchrone Prüfung am Mac die Abmeldung auch ohne Arbeit abbrechen. Die Frage nach einem synchronen Arbeitsstand steht in 64.
- **66 und 70.** `serve` lehnt root auf Linux vor dem Start ab. Eine Zeile auf stderr meldet wartende Erweiterungen ohne Namen. 70 steht in der Prüfspalte. Für 66 fehlt der Linux-Paketlauf als root.
- **71.** Windows-Messung und ADR-Entwurf im Ticket. Die isolierte Sperrprobe ersetzt keine Messung beim gleichzeitigen Tausch. macOS und die Entscheidung des Nutzers zum nativen Adapter fehlen. Kein Einbau.
- **Windows.** Die Tests mit echten Pfaden verwenden die Pfadregeln des Rechners. Windows unterscheidet die beiden Unicode-Schreibweisen im Gegensatz zum Mac. Die Erweiterungstests liegen bei ihren Modulen. Ein erneutes Lesen derselben Erweiterung überschreibt einen Ladefehler im Fenster nicht mehr. Die reservierten Dateien der anderen Sitzung sind unverändert.

### Nachweise und Grenzen

- `npm run check:push` und `npm run quality:change -- --base origin/pr-369/stand-m3` grün, Coverage geschätzt. `npm run probe:remove -- design-studio` und `-- interactions` auf `b598d314a6` grün, ohne neue Ausnahme. Unabhängige Prüfung im frischen Kontext und durch die Leitung. Diese meldete für `7e698d6d4b` 1.900 Tests und 45 E2E unter Linux grün.
- Windows, gezielte Läufe: 312 Unit-Tests, 159 Plattformtests und 141 Board- und Akten-Tests grün, letztere mit einem Worker. Nach dem Review 266 Tests für Dienststopp und Korrekturen sowie 151 für Pfade, Rechte und Sessions grün. Die Pflichtprüfung eines Workflows behält Fehler der Erweiterungsliste.
- `npm run check` und `check:fast` blieben rot. Nach Typfehlern (TS2339, TS2345, danach TS5097 und TS2307) wurden die verbliebenen Testprozesse der überholten Läufe abgebrochen. Die separate Typprüfung ist nach Korrektur grün. Weitere Ausfälle betrafen Zeitgrenzen, Tests mit Git und fehlende Rechte für Dateiverweise (`EPERM: operation not permitted, symlink`). Kein vollständiger grüner Wiederholungslauf.
- `node tests/e2e/run.mjs --affected=origin/pr-369/stand-m3` unter Windows, Testbau von `7e698d6d4b`: 265 von 302 bestanden. 30 Fehler in `*-ohne-fenster` beim separat bearbeiteten Windows-Start, fünf leere Zwischenablagen ([testing/104](../../testing/issues/104-zwischenablage-windows.md), Windows-Fehler 5) und zwei Fälle, die einzeln bestanden.
- `raster-zwanzig-kacheln.e2e.mjs:147` meldete `Expected: < 500, Received: 613` ms. Auf demselben Rechner einzeln mit `c0b767455b` 656 ms, im neu gebauten `378bc94dab` 31 ms. `profil-beim-start.e2e.mjs:62` wartete 15 s auf die Vertrauensfrage, einzeln grün. Beide Fälle von `session-am-ticket-starten` und beide von `erweiterungen-der-nutzerdaten-vertrauen` bestanden im breiten Lauf und erneut auf `378bc94dab`. Der frühere Ausfall auf #357 ist in [testing/106](../../testing/issues/106-backlog-bleibt-beim-sessionstart-leer.md) erfasst.

### Windows-Vergleich je rotem E2E-Fall

Windows 11 Pro, Node 24.20.0 und Electron 45.7.0. Nummer und Zeile beziehen sich auf den breiten Lauf. Die Basis `c0b767455b` lief im eigenen Testbau auf demselben Rechner. Jeder Fall aus den Jobs und der Rasterfall lief dort einzeln. Die sechs Dateien ohne Fenster liefen zusammen. Die frühere Frage zu macOS steht [in Ticket 64, letzter Kommentar](../../agenten-zugriff/issues/64-hinweis-wenn-der-kern-das-abmelden-am-mac-aufhaelt.md#comments).

| Nr. | Datei und Zeile | Fall | Vergleich mit der Basis |
| --- | --- | --- | --- |
| 20 | `raster-zwanzig-kacheln.e2e.mjs:147` | Zwanzig Sessions: der Hauptprozess hängt nicht, und 1244 × 800 zeigt zwei Spalten mit 80 Zeichen | Auch die Basis überschritt die Grenze mit 656 ms. |
| 30 | `claude-code-nachinstallieren.e2e.mjs:20` | Die Fehlerbehebung kopiert den Befehl zum Installieren, danach verschwindet die Warnung | Auch die Basis lieferte einen leeren Text aus der Zwischenablage. |
| 40 | `beendete-nachlesen.e2e.mjs:20` | Der Verlauf der beendeten Session steht als Markdown da, ihr Link geht an den Browser | Auch die Basis lieferte einen leeren Text aus der Zwischenablage. |
| 60 | `ausgabe-lesen-und-kopieren.e2e.mjs:32` | Lange Ausgabe bleibt beim Lesen stehen, die umgebrochene Zeile kommt ganz in die Zwischenablage | Auch die Basis lieferte einen leeren Text aus der Zwischenablage. |
| 81 | `datei-ansehen.e2e.mjs:62` | README und Code stehen in der Vorschau, neue Dateien erscheinen von selbst, kopiert wird ohne Zeilennummern | Auch die Basis lieferte einen leeren Text aus der Zwischenablage. |
| 192 | `ausgabe-der-shell-nutzen.e2e.mjs:76` | Lange Ausgabe bleibt in der Shell beim Lesen stehen, die umgebrochene Zeile kommt ganz in die Zwischenablage | Auch die Basis lieferte einen leeren Text aus der Zwischenablage. |
| 251 | `profil-beim-start.e2e.mjs:62` | Die Abweichung eines Profils aus „Aufruf“ steht im Aufruf der gestarteten Session | Auf der Basis und im Paket bestand der Fall einzeln. |
| 272 | `kern-ohne-fenster.e2e.mjs:70` | Kern bereit ohne Fenster, antwortet der CLI und endet mit Strg+C | Der Fall scheiterte auch auf der Basis (Zeile 63). |
| 273 | `kern-ohne-fenster.e2e.mjs:111` | core.status nennt einem fremden Programm auf allen drei Wegen dasselbe, erst kein Fenster, dann eins | Der Fall scheiterte auch auf der Basis (Zeile 104). |
| 274 | `kern-ohne-fenster.e2e.mjs:155` | Stirbt die CLI, bleibt kein Kern zurück | Der Fall scheiterte auch auf der Basis (Zeile 148). |
| 275 | `kern-ohne-fenster.e2e.mjs:163` | Eine nicht abgefangene Ausnahme öffnet ohne Fenster keinen Dialog: Der Kern antwortet weiter | Der Fall scheiterte auch auf der Basis (Zeile 156). |
| 276 | `kern-ohne-fenster.e2e.mjs:234` | Stirbt die CLI, läuft sie weiter, und erst danach endet der Kern | Der Fall scheiterte auch auf der Basis (Zeile 227). |
| 277 | `kern-ohne-fenster.e2e.mjs:234` | Schließt das Terminal, läuft sie weiter, und erst danach endet der Kern | Der Fall scheiterte auch auf der Basis (Zeile 227). |
| 278 | `kern-ohne-fenster.e2e.mjs:261` | Kein einzelnes Signal und kein Beenden von anderer Seite beendet sie | Der Fall scheiterte auch auf der Basis (Zeile 254). |
| 279 | `kern-ohne-fenster.e2e.mjs:297` | minimap stop beendet sie nicht; ein zweites Strg+C binnen fünf Sekunden beendet den Kern geordnet | Der Fall scheiterte auch auf der Basis (Zeile 290). |
| 280 | `kern-ohne-fenster.e2e.mjs:323` | Ungespeicherte Änderungen im Tray halten den Kern, bis es keine mehr sind | Der Fall scheiterte auch auf der Basis (Zeile 316). |
| 281 | `kern-ohne-fenster.e2e.mjs:343` | Auch neben einem Rahmen, der nie fertig lädt, gehen ungespeicherte Änderungen nicht verloren | Der Fall scheiterte auch auf der Basis (Zeile 336). |
| 282 | `kern-ohne-fenster.e2e.mjs:360` | Ein Fenster im Tray ohne Arbeit hält nichts: stop beendet den Kern (E261) | Der Fall scheiterte auch auf der Basis (Zeile 353). |
| 283 | `kern-ohne-fenster.e2e.mjs:381` | serve, dann die App: Derselbe Prozess öffnet das Fenster, und ohne es läuft er weiter | Der Fall scheiterte auch auf der Basis (Zeile 374). |
| 285 | `kern-ohne-fenster.e2e.mjs:416` | Schließt das Terminal bei offenem Fenster, läuft der Kern weiter und endet mit dem Fenster | Der Fall scheiterte auch auf der Basis (Zeile 409). |
| 286 | `kern-ohne-fenster.e2e.mjs:431` | minimap stop aus einem zweiten Terminal beendet den Kern; ohne Terminal nie | Der Fall scheiterte auch auf der Basis (Zeile 424). |
| 287 | `kern-ohne-fenster.e2e.mjs:448` | Direkt nach stop startet serve wieder, auch wenn der alte Kern noch endet | Der Fall scheiterte auch auf der Basis (Zeile 441). |
| 288 | `kern-ohne-fenster.e2e.mjs:458` | Schließt das Terminal ohne laufende Arbeit, endet der Kern | Der Fall scheiterte auch auf der Basis (Zeile 451). |
| 289 | `kern-ohne-fenster.e2e.mjs:467` | Zwei gleichzeitige Starts von serve ergeben einen Kern, und keiner öffnet ein Fenster | Der Fall scheiterte auch auf der Basis (Zeile 460). |
| 290 | `kern-ohne-fenster.e2e.mjs:493` | serve und App zugleich ergeben einen Kern mit einer Tür und immer ein Fenster | Der Fall scheiterte auch auf der Basis (Zeile 486). |
| 291 | `rueckfrage-ohne-fenster.e2e.mjs:41` | Zustimmen im Terminal: Der nächste Aufruf legt das Ticket an; leer, vorher Getipptes und Strg+D erteilen nie | Der Fall scheiterte auch auf der Basis (Zeile 40). |
| 292 | `rueckfrage-ohne-fenster.e2e.mjs:87` | Ablehnen im Terminal: Der nächste Aufruf bekommt no-access; Strg+C an einer offenen Frage beendet den Kern | Der Fall scheiterte auch auf der Basis (Zeile 86). |
| 293 | `rueckfrage-ohne-fenster.e2e.mjs:104` | Schließt das Terminal an einer offenen Frage, endet der Kern wie ohne sie | Der Fall scheiterte auch auf der Basis (Zeile 103). |
| 294 | `rueckfrage-ohne-fenster.e2e.mjs:114` | Ohne Terminal keine Rückfrage: Die Anfrage bleibt offen, gleich was in der Eingabe steht | Der Fall scheiterte auch auf der Basis (Zeile 113). |
| 295 | `sessions-ohne-fenster.e2e.mjs:22` | Nach hartem Ende mit laufender Session ersetzt der nächste Kern die Tür und öffnet nichts von selbst | Diesen neuen Fall gibt es auf der Basis nicht. Er scheiterte vor dem Neustart beim Warten auf die Bereitschaft. |
| 296 | `sessions-ohne-fenster.e2e.mjs:45` | Eine laufende Session hält den Kern, eine ruhende nicht | Der Fall scheiterte auch auf der Basis (Zeile 21). |
| 297 | `sessions-ohne-fenster.e2e.mjs:68` | Geht der Stand einer laufenden Session ohne Transkript verloren, hält sie den Kern trotzdem | Der Fall scheiterte auch auf der Basis (Zeile 44). |
| 298 | `sessions-ohne-fenster.e2e.mjs:88` | Eine frühere Session hält den Kern, solange Claude Code nicht antwortet, und nicht, wenn es fehlt | Der Fall scheiterte auch auf der Basis (Zeile 64). |
| 299 | `sessions-ohne-fenster.e2e.mjs:108` | Fehlt Claude Code, endet der Kern mit dem Terminal, auch neben einer früheren Session | Der Fall scheiterte auch auf der Basis (Zeile 84). |
| 300 | `ticketfolge-ohne-fenster.e2e.mjs:49` | Ticket anlegen, verschieben und das Board lesen, nur über die CLI | Der Fall scheiterte auch auf der Basis (Zeile 48). |
| 301 | `tokens-ohne-fenster.e2e.mjs:23` | minimap token: Ein fremdes Programm bekommt ok: true, ohne dass je ein Fenster offen war | Der Fall scheiterte auch auf der Basis (Zeile 22). |
| 302 | `umgebungen-ohne-fenster.e2e.mjs:36` | serve --folder und Client-Tokens öffnen Umgebungen ohne Fenster | Der Fall scheiterte auch auf der Basis (Zeile 35). |
