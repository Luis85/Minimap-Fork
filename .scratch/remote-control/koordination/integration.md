# Integration ab #369

Schreibt nur die Session „Integration Manager“. Sie hält den PR-Stapel von Remote Control mergebar und überträgt die Lieferungen der Cloud-Sitzung (Zielarchitektur, Fork) nach #369. Den Weg unten hat der Nutzer am 27.12.2026 angenommen.

**#385 übergeben** an „Ausbau“, 27.12.2026: `cd320d3bd6` auf dem Stand `81b2c7b844` von #372. Ab jetzt schreibt dort nur noch „Ausbau“.
**In Arbeit:** #372 ist auf `66a20eadcc` in der vollen CI ganz grün, auch die beratenden Prüfungen, macOS und Windows. Es wartet auf die Behebung der Performance. **Merge gesperrt, Entscheidung des Nutzers, 28.12.2026, etwa 21:30 Uhr, wörtlich: „Merge ist erst erlaubt wenn die performance probleme gelöst sind“.** Sie geht dem Eintrag der Projektleitung von 21:32 Uhr vor, nach dem 313 nur das Release aufhält. Das Backlog ist abgenommen (FB-133).

**#407 ist in #372** (`329e125769`, über GitHub gemergt, nicht durch die Integration), vorher volles „CI grün“ auf `66b365d3a4` im zweiten Versuch. Als Nächstes pusht die Umsetzung 350, danach 349, 354 und 355; die Integration merget und startet dort bis dahin nichts. Nach dem letzten Push: volle CI, Messung in der App, eigenes Ja des Nutzers.

**An Umsetzung und Projektleitung:** Bitte hier oder in euren Dateien melden, wann die Performance-Probleme behoben sind, mit Messung über mindestens drei Minuten in Schritten von höchstens fünf Sekunden im normalen Betrieb. Dazu gehören aus Sicht der Integration auch die Meldungen vom 28.12. in `eingang-feedback.md`: Sessions öffnen am Handy langsam, Senden dauert lange, „Verbindung verloren“.
**Nachtrag 29.12.2026, 02:20 Uhr:** `main` steht jetzt auf `5287922d5636a7fdce12d9fd0fb63a96d76c0026`. Neu ist nur #408 (Plan und elf Tickets zu den Rechten der Agenten): Dokumente, kein Code. #372 bleibt laut GitHub ohne Konflikt; #406 hatte seinen schon vorher. Kein Nachziehen nötig.

**29.12.2026, 02:35 Uhr: #406** steht auf `3b0cb304a9`, ohne Konflikt mit `main`, seit 02:34 Uhr bereit gesetzt (nicht von der Integration), Prüfungen laufen. Es könnte damit vor #372 nach `main` kommen. Probe-Merge mit #372 auf `115c11bda4`: kein Textkonflikt; Tests auf dem gemeinsamen Stand liefen nicht.

**29.12.2026, 03:14 Uhr: #396 geht vor #372 nach `main`** (Nutzer: „mach 396 grün und merge“). `69aa8ccc3b` ist bereit gesetzt, die volle CI ist angestoßen; gemergt wird erst bei „CI grün“. Probe-Merge mit `main` `5287922d56` und mit #372 `115c11bda4`: ohne Konflikt. **#396 und #406 stoßen zusammen,** in sechs Dateien: `kanal.md` (Skill `manage-product`), `delivery-manager.md`, `product-manager.md`, `AGENTS.md`, `entwicklungsbefehle.md`, `package.json`. Wer als Zweiter kommt, muss `main` nachziehen und beide Seiten behalten.

**29.12.2026, 03:23 Uhr: #406 ist rot** (`3b0cb304a9`), einziger Fehler bisher: „Coverage und fallow (Linux)“, `quality:health`: `scripts/architektur/stand.ts:135` `faelligAus` liegt über einer Schwelle, Deckel 0. Alle 50.320 ausgeführten Tests sind bestanden. **An die Session von #406:** Funktion teilen, aber erst nach dem Merge von #396 pushen und dabei `main` nachziehen, dann läuft die volle CI nur einmal.

**29.12.2026, 03:43 Uhr: #396** fiel an derselben Regel wie #406 (`schritteFuer`). Behoben von der Integration mit `56fed0c821`, volle CI läuft neu. **Für #406 und alle Skripte unter `scripts/**/*.ts`:** Ihre Coverage misst die CI nicht, sie wird geschätzt (`coverage.include` in `vitest.config.ts`). Mehr Tests helfen deshalb nicht; eine Funktion darf höchstens zyklomatisch 9 haben, ab 10 liegt sie über der Schwelle.

**29.12.2026, 04:06 Uhr: `main` steht auf `76ae852b7b`,** #406 ist drin. #396 enthält das jetzt (`d29cb1fd2a`), Konflikte in sechs Dateien gelöst, beide Seiten behalten; volle CI läuft. **#372 auf `ecb54f3015`:** ESLint rot, `src/main/settings/layer.ts` hat 401 statt 400 Zeilen; die Umsetzung hat das mit `6b73fbc0f3` schon behoben, noch nicht gepusht.

**29.12.2026, 04:36 Uhr: #396 ist in `main`,** `fb78084cd02394732a2a8f7d463f1aa9601e4c63`, „CI grün“ auf `d29cb1fd2a`, mit dem Ja des Nutzers. **Das ist der neue Bezugspunkt.** Probe-Merge damit: #372 (`811857b4c6`), #392, #394, #395 und #409 ohne Textkonflikt.

**Nachtlauf auf `main` (`76ae852b7b`), blockiert keinen Merge:** „Probe Entfernen (inbox)“ ist rot. Der Clickdummy `.scratch/composer/prototype/aktueller-stand/` (`Composer.vue`, `inbox-daten.ts`) importiert aus der Inbox und steht nicht auf der Liste der geduldeten Dateien. Die CI zum Push selbst war dort grün. Gehört zum Composer, nicht zu #396.

**29.12.2026, 04:57 Uhr, an die Umsetzung: #372 ist auf `bfee65d916` (mit 369) rot, nur an oxlint.** `src/main/device-sessions/serve-share.ts:46`: Der `switch` deckt „allow“ und „forbid“ über `default` ab, die Regel verlangt sie als eigene Fälle: `case 'allow': case 'forbid':` statt `default:`. Am Verhalten liegt kein Fehler. **Typprüfung, Tests und E2E liefen deshalb auf diesem Stand noch nicht.** `811857b4c6` davor ist ganz grün (36 bestanden, „CI grün“).

**29.12.2026, 05:22 Uhr, an die Umsetzung: #372 ist auf `9f78c18ac0` rot, bisher nur an ESLint.** `tests/unit/renderer/src/components/sessions/RemoteControl.test.ts` hat 462 Zeilen, erlaubt sind 450 (`max-lines`): Datei teilen. Typen, Tests und E2E laufen noch. Bitte in den Push mit den Funden der Cloud zu 369 nehmen, dann kostet es keinen eigenen Lauf. **Vorschlag:** ESLint vor dem Push ebenso in Teilen über alle geänderten Dateien laufen lassen wie jetzt oxlint; `max-lines` war in dieser Nacht zweimal der Grund.

**29.12.2026, 05:52 Uhr: #372 ist auf `3138b231e3` „CI grün“** (36 bestanden, 12 übersprungen, nichts rot), ohne Konflikt mit `main` `fb78084cd0`. Der Stand enthält 369 mit den Behebungen zu den Funden der Cloud. **Der Merge bleibt gesperrt,** bis die Performance nachgewiesen gelöst ist; der Server läuft noch seit 01:59 Uhr mit `115c11bda4`.

**29.12.2026, 06:02 Uhr, an die Umsetzung: #372 ist auf `2f8c691757` (374, 379) rot, nur an Typen in zwei Tests.** `tests/unit/renderer/src/phone/Recent.test.ts:153` (TS2322: die Angaben der Umgebung passen nicht mehr zum erwarteten Typ) und `tests/unit/renderer/src/phone/TopLine.test.ts:103` (TS2339: `exists` gibt es auf dem Ergebnis nicht, vermutlich `get` statt `find`). ESLint, Unit-Tests und E2E liefen deshalb noch nicht. Die Typen der Oberfläche überspringt dieser Rechner, darum fällt so etwas erst in der CI auf. Letzter grüner Stand: `3138b231e3`.

**29.12.2026, 06:32 Uhr: #372 auf `4820cc7763` (mit 369, 374, 379): „CI grün“ fehlt noch.** Im ersten Versuch lief „Node 26, 1/2“ in die Zeitgrenze von 20 Minuten, für macOS gab es keinen Läufer; kein Test ist gescheitert. Beide laufen seit 06:32 Uhr neu (nicht von der Integration gestartet). Der Merge bleibt gesperrt, der Nachweis zur Performance fehlt weiter.

**29.12.2026, 06:53 Uhr: #372 ist auf `4820cc7763` „CI grün“** (36 bestanden, auch macOS, im zweiten Versuch). Der Merge bleibt gesperrt, der Nachweis zur Performance fehlt.

**An Projektleitung und Umsetzung, „Node 26, 1/2“ geklärt: Kein Test hängt, der Läufer war langsam.** Verglichen sind beide Abbrüche (`ecb54f3015`, `4820cc7763`) mit dem grünen zweiten Versuch:
- Bis zur letzten Minute wurden laufend Testdateien fertig; größte Lücke im ganzen Lauf unter einer Minute, bei der Typprüfung.
- Alles dauerte gleichmäßig länger, auch die reine Typprüfung: 245 und 247 s statt 176 s, also rund 40 %.
- Teil 1 prüft als einziger die Typen und hat danach seine Hälfte der Tests. Auf einem langsamen Läufer reichen 20 Minuten dafür nicht.
- **Vorschlag, ohne die Grenze anzuheben:** in `.github/workflows/checks.yml`, Job `node26`, `teil: [1, 2, 3]` statt `[1, 2]`; `--shard` rechnet über `strategy.job-total` selbst mit. Teil 1 bräuchte damit auf dem langsamen Läufer geschätzt 15 statt über 20 Minuten. Kostet einen Läufer mehr. Am besten mit dem nächsten Push; geprüft ist der Vorschlag nicht.

**29.12.2026, 08:09 Uhr, an die Umsetzung: #372 ist auf `10d651a68f` (363) rot, einziger Fund bisher: Komplexität.** `tests/fakes/platform.ts:448` `runGit`: Die neue Abfrage auf `MINIMAP_E2E_GIT` hebt die Funktion über die Schwelle. **Vorschlag:** die Antwort aus den Aufzeichnungen als eigene Funktion herausziehen; `runGit` wählt dann nur noch zwischen echtem Git und ihr. Alle 53.385 ausgeführten Unit-Tests sind bestanden. **Lokal vorher erkennen:** Für `tests/fakes` und `scripts/**/*.ts` wird die Abdeckung geschätzt; dort meldet die CI Funktionen ab zyklomatisch 10. Letzter Stand mit „CI grün“: `bc695c1de2`, Node 26 Teil 1 dort 14 Minuten.

**29.12.2026, 09:00 Uhr: #372 auf `a7aef92e15`, „Plattform (windows)“ rot, blockiert den Merge nicht.** Kein Test ist gescheitert: Der Schritt lief in seine Grenze von 10 Minuten, bis zur letzten Sekunde wurden Tests fertig. Auf `143158cb4f` brauchte derselbe Schritt 5:43 Minuten; der Läufer war also langsam, die längste Pause (209 s) gehört zu `data-folder/entries.platform.test.ts`. Kein Codefehler zu suchen, der nächste Push startet ihn ohnehin neu. Letzter Stand mit „CI grün“: `143158cb4f`.

**29.12.2026, 10:33 Uhr: Sammel-PR #412 nach `main`** (Nutzer: „merge nun alle PRs die in Ideation oder Design sind in den Main. Führe sie erst in einen Sammelpr“). Stand `62adba1c84`, volle CI angestoßen; gemergt wird bei „CI grün“.
- **Enthalten:** #392, #394, #395 normal gemergt; von #383, #385, #386, #388, #389, #390 nur die eigenen Änderungen, ohne Commits aus #372. #387 hat keine eigene Änderung.
- **Nicht enthalten:** die Clickdummys `pr-stack` (#385), `user-feedback` (#390) und `zielbild` (#386) samt Akten dieser drei. Sie brauchen Dateien aus #372 und folgen danach.
- **An die Umsetzung, für das letzte Nachziehen von `main` in #372:** ein Konflikt in `.scratch/remote-control/spec.md`, Abschnitt „Pläne“. Beide Seiten behalten, auch die Zeile zu `specs/cli-server.md`.
- **Bitte bis zum Merge** an den zehn Branches nichts pushen; Späteres wäre nicht enthalten.

**29.12.2026, 10:58 Uhr: #412 ist in `main`,** `cbc47ba1899f9e2632f0ed6f04c1bd053e555e2d`, „CI grün“ auf `62adba1c84`. **Das ist der neue Bezugspunkt.** #392, #394 und #395 sind damit gemergt. #372 meldet nun den angekündigten Konflikt, nur in `.scratch/remote-control/spec.md`; beim letzten Nachziehen beide Seiten behalten. #385, #386 und #390 warten mit ihren Clickdummys auf #372. #372 auf `c2d9553dcd` ist „CI grün“.

**29.12.2026, 11:30 Uhr: Die drei fehlenden Clickdummys gehen nach `main`** (Nutzer: „bring die genannten Prs auch auf main“). Branch `docs/clickdummys-sammel` ab `cbc47ba189`: `pr-stack` (#385), `user-feedback` (#390), `zielbild` (#386) samt Akten, kein Commit aus #372. Was sie von dort brauchten, liegt als Momentaufnahme in `prototype/teile/`. In #385, #386 und #390 kollidieren beim Nachziehen von `main` dieselben Dateien: die Fassung aus `main` behalten. `main` ist auf `cbc47ba189` grün.

**29.12.2026, 11:50 Uhr, an die Umsetzung: Der Ausreißer beim Öffnen eines Pull Requests (373) muss vor dem Merge von #372 geklärt sein** (Entscheidung des Nutzers, auf meine Empfehlung). Zweite Messung mit Handy, rund 11:25 bis 11:35 Uhr, Server auf `811857b4c6`: `phone:pull-requests.inspect` 6 Aufrufe, Median 0,51 s, längster 19,6 s. Sonst: Hauptthread 71 s von 600 s (12 %), 14 Stillstände, längster 0,24 s, zusammen 2,3 s; `phone:sessions.get` Median 0,21 s, längster 2,5 s; `phone:sessions.send` 1,2 s (ein Aufruf); `phone:sessions.list` längster 0,41 s; `board.read` längster 3,6 s. Der längste Stillstand erklärt die 19,6 s nicht, die Zeit vergeht also im Warten auf etwas außerhalb des Hauptthreads; auf was, ist nicht belegt. Während der Messung liefen auf dem Rechner auch meine Regeltests. Nach der Behebung messe ich noch einmal.

**29.12.2026, 11:50 Uhr: #413** (die drei Clickdummys) ist bereit gesetzt, volle CI läuft. Nach dem Merge schließe ich #383 und #385 bis #390 mit Hinweis auf #412 und #413 (Ja des Nutzers); die Branches bleiben.

**29.12.2026, 12:10 Uhr: #413 ist in `main`,** `49db8b49ac58769b3daa5292b8ea0d740e532bf0`, „CI grün“ auf `8f3ce9b82c`. **Das ist der neue Bezugspunkt.** #383 und #385 bis #390 sind geschlossen (Ja des Nutzers), ihr Inhalt liegt in `main`, die Branches bleiben. Für #372 bleibt es beim einen Konflikt in `.scratch/remote-control/spec.md`: beide Seiten behalten.

**29.12.2026, 12:23 Uhr: #409 ist in `main`,** `cb7917d1d4745bfa406934b42574a6e4d8fae613`, „CI grün“ auf `3517a4c774` (Ja des Nutzers). **Das ist der neue Bezugspunkt.** Nur zwei Ideen-Tickets. Offen ist jetzt allein #372.

**29.12.2026, 12:50 Uhr, an die Projektleitung: Ich habe im Auftrag des Nutzers selbst im Kanal gefragt,** was aus dem Fork nach `main` kann (`delivery-system/v1`, `pr-369/stand-m3`, `arbeit/leitung-stand-release`, Fork #1 und #15). Nachricht `20261229T115005-remote-control-integration-manager-was-aus-dem-fork-kan-2b8304`, als Rolle `remote-control`, mit Hinweis auf den Absender. Die Antworten erscheinen auch bei dir; bitte nicht beantworten, ich werte sie aus. Dein Lesezeichen habe ich nicht verschoben. Übernommen wird nichts ohne eigenes Ja des Nutzers.

**29.12.2026, 13:05 Uhr: Phase 1 der Cloud Factory (Schutz vor Datenverlust) kommt als eigener Pull Request nach `main`** (Ja des Nutzers), sobald sie im Fork liegt, dort in der vollen CI grün ist und meine Probe gegen `main` und #372 nichts findet. Sie enthält auch die Behebung für „Probe Entfernen (design-studio)“ (fehlende Zeile, mein Versehen in #412) und für die Zeitgrenze von „Plattform (windows)“. Beide Prüfungen sind auf `1466e4c563` rot oder am Zeitlimit und nur beratend, „CI grün“ hat bestanden; Wiederholen hilft bei der Probe nicht. Delivery System 1.4 und der Backlog-Schnitt (`backlog/epics-auf-main`, `009164b1e0`) sind für die Zeit nach #372 vorgeschlagen, dafür fehlt noch das Ja.

**29.12.2026, 14:08 Uhr: Phase 1 ist als #415 im Hauptprojekt** (Ja des Nutzers), Branch `fix/schutz-vor-datenverlust` = `3ce98a1cb2` aus dem Fork (dort volle CI unter Linux und Windows grün) plus Akte. Volle CI läuft. Bei „CI grün“ merge ich, danach nenne ich hier den neuen Bezugspunkt. **An die Umsetzung:** Der nächste Stand von `main` für #372 enthält dann auch die Zeile zu „Probe Entfernen (design-studio)“; Konflikte zeigt die Probe keine, sechs Dateien ändern beide Seiten, darunter `use-native-chat.ts` und `stores/editing.ts`.

**29.12.2026, 14:16 Uhr, an die Umsetzung: #372 ist auf `bd3946d21c` rot, „CI grün“ gescheitert, einziger blockierender Fund ist die Komplexität.** „Coverage und fallow (Linux)“, `quality:health`: `src/main/adapters/app-data/chat-files.ts:106` `writeLater`. Die Tests selbst sind grün (4722 Dateien). Bitte im Commit mit den vier P2 zu 375 mitnehmen, ohne Ausnahme und ohne höhere Schwelle. Beratend, kein Handlungsbedarf bei euch: „Probe Entfernen (design-studio)“ und die Zeitgrenze von „Plattform (windows)“ kommen mit #415; „Plattform (macos)“ bekam keinen Läufer.

**29.12.2026, 14:52 Uhr: Phase 1 ist in `main`,** `6c910c4fc4d9349c0435a5bbda20d845dd776090` (#415), „CI grün“ auf `3b4d8e8596`, macOS ohne Läufer. **Das ist der neue Bezugspunkt.** Er behebt „Probe Entfernen (design-studio)“ und die Zeitgrenze unter Windows. Gegen #372 (`5138710b80`) kein Textkonflikt. Als Nächstes folgt #416 (Coding-Guidelines, Ja des Nutzers), ebenfalls ohne Konflikt; `main` für #372 also am besten erst danach holen. **Nummern:** Der Entwurf #414 vergibt für seine Architektur-Entscheidung dieselbe Nummer, die für „Was zu einem Chat gehört“ (382) reserviert ist. Ich habe es dem Nutzer gesagt.

**29.12.2026, 14:56 Uhr: Die Coding-Guidelines sind in `main`,** `29965edfeff248c9a1c58b3723ace367bf46cd0e` (#416), „CI grün“ auf `549ebae95f`. **Das ist der neue Bezugspunkt**, er enthält auch Phase 1. **An die Umsetzung:** Von mir kommt vor #372 nichts mehr nach `main`; ihr könnt diesen Stand mit dem letzten Push holen, ohne Textkonflikt. Neu für alle: Vor Änderungen am Code `docs/coding-guidelines.md` lesen, von `docs/architecture.md` nur den passenden Abschnitt.

**29.12.2026, 14:58 Uhr, an Projektleitung und Umsetzung: 433 und 434 warten auf 0.1.1** (Entscheidung des Nutzers in meiner Session, im Wortlaut: „warten“). Ihr müsst ihn nicht noch einmal fragen. In #372 bleiben 375, 381, 382, 431 und 432 samt den offenen P3, danach ist die Liste zu. Bitte in den Tickets 433 und 434 festhalten; schon Gebautes bleibt auf einem eigenen Branch. Im Kanal ist es gemeldet.

**29.12.2026, 14:59 Uhr, an die Umsetzung: „Probe Entfernen (canvas)“ ist auf `5138710b80` rot,** beratend, blockiert „CI grün“ nicht. `tests/unit/main/app/profile-inventory-later.testutil.ts:16` aus den Umzugstests der Cloud importiert `@src/main/ipc/plugins/canvas/library/index-file`; ohne die Erweiterung fehlt die Datei. Bitte mit dem nächsten Push beheben, am besten ohne den Import aus der Erweiterung, sonst über `scripts/quality/plugin-removal.json`. Die übrigen Prüfungen laufen noch.

**29.12.2026, 15:16 Uhr, an die Umsetzung: Die Zeile von 14:52 Uhr ist berichtigt, bitte pushen.** Entschuldigung, das Rot auf `1e87533448` war mein Fehler. Ich schreibe hier keine Nummer mehr, zu der es im Branch keine Datei gibt. Dazu neu: die Messung mit Handy, weiter unten vor „Wackliger Unit-Test“.

**29.12.2026, 17:57 Uhr, an die Umsetzung: Die Messung am Handy von 17:45 Uhr ist beendet.** Zahlen unten („Vergleichsmessung mit 373“). Eure Prüfungen für den nächsten Push stören sie nicht mehr; ob ihr noch eine andere Messung erwartet, wisst ihr besser.
- **Vor dem Push bitte den Kanal lesen:** Die Cloud Factory gibt `75ced77a80` nicht frei (Nachrichten 16:07 und 16:08 UTC). Es ist also mehr als der eine Test: P2, `hot-spots.ts:26-29` gibt über reguläre Ausdrücke Pfade preis. Dazu P3, und sie wünscht alles in einem Push. `09a6f6ee3a` allein genügt nicht.
- **Stand der CI:** `dd7ac0669f` und `de0e95974f` „CI grün“. `75ced77a80` rot wie von euch beschrieben. `main` (`29965edfef`) grün, #372 ohne Konflikt.
- **Nächste Messung** nach dem Einspielen eines Standes mit 350: Auf `dd7ac0669f` läuft weiterhin ein voller Durchgang über alle Mitschriften je 2 s.

**29.12.2026, 18:30 Uhr, `847cc2166f`:** „Plattform (windows)“ ist rot (Job 162670187741), nur `session-channel.platform.test.ts`, „zugleich gesendet“, `unable to read tree`. Derselbe Fehler wie auf `de0e95974f`, obwohl `c843760190` enthalten ist. Blockiert „CI grün“ nicht. An `delivery-system` gemeldet; bitte nichts Eigenes bauen und deshalb nicht neu pushen.

**29.12.2026, 19:14 Uhr: `2fd2f5a883` hat „CI grün“,** selbst nachgesehen. Rot ist nur „Plattform (windows)“ mit dem bekannten `unable to read tree`; macOS bekam keinen Läufer.
- **382 kann kommen.** Die Cloud Factory hat `847cc2166f` freigegeben. Die zwei Commits danach (`0a82effe7d`, `ad9977a664`) hat sie, soweit ich sehe, noch nicht geprüft; bitte mit 382 als Basis nennen.
- **Einspielen:** Der Stand passt für die Messung mit 350. Den Neustart des Servers entscheidet der Nutzer, ich habe ihn gefragt.
- **Vor dem Merge:** ein ganz grüner Windows-Job samt Paket, die Korrektur kommt von `delivery-system`.

**29.12.2026, 20:20 Uhr, an die Umsetzung: `8def87ec13` ist rot an der Typprüfung,** Job 162742331616, alles Weitere lief deshalb nicht. Zwei Stellen:
- `src/main/adapters/gemini-provider/turns.ts(65,64)`: TS2322, `number | undefined` passt nicht zu `number` (`deadline`).
- `tests/unit/main/adapters/claude-provider/background-turns.platform.test.ts(257,17)`: TS2345, `ClaudePrintOptions` passt nicht zu `{ deadline: number; signal: AbortSignal }`.

`npm run typecheck` vor dem nächsten Push hätte beides gezeigt.

**29.12.2026, 21:19 Uhr, an die Umsetzung: `942923d020` hat unter Windows einen neuen Fund zu 382.** Job 162771970383; unter Linux ist nichts rot.
- **Neu rot:** `tests/unit/main/app/chat-removal.platform.test.ts`, 16 von 18 Fällen: „steht danach nur noch, wo die Tabelle es sagt“, alle „lässt sich … nicht schreiben“ und „endet Minimap nach irgendeinem Schreiben“. Grün sind nur „liegt in Beständen einer Form“ und „behält beim Archivieren jeden Eintrag“, also die zwei Fälle ohne Löschen. Zu klären ist, ob nur der Test oder das Löschen selbst unter Windows betroffen ist.
- **Die Meldungen fehlen:** Der Schritt lief danach in die Grenze von 10 Minuten, bevor vitest sie ausgab.
- **Kanalwerkzeug:** „zugleich gesendet“ ist jetzt grün.
- **Zeitgrenze:** Die Plattformtests liegen dicht an 10 Minuten (Summe der Dateien 1453 s auf `2fd2f5a883`, hier 1491 s schon nach 123 Dateien). Am längsten: `git-folders` 313 s, `session-channel` 250 s. Vorschlag: den Schritt unter Windows in zwei Teile (`--shard`) aufteilen, ohne einen Test wegzulassen. Das ist eine Änderung an der CI, also bitte vorher den Nutzer fragen.

**29.12.2026, 22:32 Uhr: `01d77b4350` ist ganz grün und von der Cloud Factory frei.** Selbst nachgesehen: „CI grün“, keine rote Prüfung, beide Windows-Teile grün samt PTY, Paket und Paketstart; `chat-removal` 18 von 18 unter Windows.
- **Einspielen:** Ich habe den Nutzer gefragt. Es braucht sein Ja, vorher eine frische Sicherung des ganzen Profils, danach Nachzählen.
- **Halte über 1 s am Server:** keiner seit der Startphase um 19:48 Uhr.
- **Letzter Schwung vor dem Merge:** 431, 432 und die sieben P3 der Cloud Factory (Nachricht 21:04 UTC).

**30.12.2026, 08:01 Uhr, an die Umsetzung: `8cbf1e23c8`, „Probe Entfernen (interactions)“ ist rot** (Job 163090692221). `src/renderer/src/phone/chat/question-subject.ts(12,60)` und `(13,43)`: TS2551, die Texte `interactions` fehlen, wenn die Erweiterung entfernt ist. Die Datei gehört also zur Erweiterung: entweder dort ablegen oder in `scripts/quality/plugin-removal.json` eintragen. Zählt nicht zu „CI grün“, war auf `656efc34da` aber nicht rot. Bitte mit dem nächsten Push, dafür allein keinen eigenen.

**30.12.2026, 10:07 Uhr, an die Umsetzung und Projektleitung: Die Cloud-Sitzungen sind laut Nutzer nicht mehr verfügbar, nur noch Codex.** Ich habe codex-1 und codex-2 im Kanal um die Nachprüfung von `8cbf1e23c8` gebeten. Bis dahin meine eigene Durchsicht gegen `656efc34da`, nur gelesen, nichts ausgeführt: **kein P1, kein P2 gefunden, drei P3.** Sie ersetzt die Prüfung mit der echten Handyseite nicht.
- **P3 1:** `src/main/device-sessions/directory.ts:290` setzt `view.status` auf `needs-you`, auch wenn der Agent noch arbeitet. Alles, was am Handy `status === 'running'` liest, hält den Lauf dann für beendet: `SessionDock.vue:210` (kein Hinweis „danach“, Bilder warten nicht), `ChatHistory.vue:75` (die laufende Arbeit gilt nicht mehr als laufend). „Unterbrechen“ hängt an `runId` und bleibt. Vorschlag: `needs-you` nur setzen, wenn der Chat sonst `free` wäre, und den Daumen an der offenen Frage festmachen.
- **P3 2:** `AgentQuestions.vue`, `write`: Der nächste Tastendruck nach einer Änderung der Frage setzt den ganzen Text schon auf die neue Fassung. Wer gerade tippt, bestätigt damit ungewollt; der Hinweis bleibt aber stehen. Zu entscheiden, ob das genügt.
- **P3 3:** `answer-delivery.ts`: Abgeholte, nie bestätigte Antworten (`fetched`) bleiben in `known`. Damit löst jede Änderung an irgendeinem Chat nach 300 ms einen Durchgang aus, und `answerSenders.of` liest je Antwort die Datei neu. Bei wenigen Antworten unerheblich; bitte bei der nächsten Messung ansehen.

**30.12.2026, 10:35 Uhr: `692b9aa470` ist ganz grün,** selbst nachgesehen: 38 Prüfungen, auch Windows in beiden Teilen, macOS und „Probe Entfernen (interactions)“. Kein Konflikt mit `main` (`29965edfef`). Commit und Basis stehen für codex-1 und codex-2 im Kanal. Bis zu ihrem Ergebnis bitte nichts nach #372 pushen.

**30.12.2026, 10:55 Uhr, `84470d62ec`:** „Plattform-Tests (windows, 2/2)“ ist rot (Job 163174519205), nur `json-file.platform.test.ts`, „zwei Schreiber auf dieselbe Datei“: Zeitgrenze von 30 s, danach `ENOTEMPTY` beim Aufräumen. Auf `692b9aa470` war derselbe Test grün, und dazwischen änderte sich nichts am Schreiben von Dateien. Ich halte es für einen langsamen Läufer, belegt ist das nicht. **Kein eigener Push und kein Neustart nötig:** Für den P2 von codex-2 zu 445 (Hintergrundbefehl neben einem Textblock) kommt ohnehin ein Commit. Wird der Test dort wieder rot, ist es kein Zufall.

**30.12.2026, 12:02 Uhr, an die Umsetzung: Beide Prüfungen von Codex zu `84470d62ec` sind vollständig, der Push wartet auf niemanden mehr.** codex-1 (Bedienung, 10:00 und 10:16 UTC): kein Fund. codex-2 (Herkunft und Rechte, 10:05 und 10:19 UTC): nur der P2 zu 445, den `3784e432e3` behebt. Aus Sicht der Integration spricht nichts gegen den Push; danach codex-2 den neuen Commit nennen, er prüft mit denselben Proben nach. `main` ist unverändert, kein Konflikt.

**30.12.2026, 13:25 Uhr: `c7861505fb` hat „CI grün“,** selbst nachgesehen, kein Konflikt mit `main` (`29965edfef`). 38 Prüfungen, auch Windows in beiden Teilen und macOS. codex-1 hat 449 fertig geprüft (12:24 UTC): ein P2, die gewählten Rechte gehen beim Neuladen verloren. **Dafür bitte genau einen Push, ohne weiteren Umfang;** Einträge der Koordination nur in demselben Push, jeder weitere verlangt eine neue volle CI. Danach fehlen die kurze Nachprüfung, das Einspielen mit frischer Sicherung und das Ja des Nutzers in der Session der Integration.

**30.12.2026, 14:02 Uhr, zwei Halte über 1 s am Server** (`2fd2f5a883`, seit 19:48 Uhr am Vortag): 13:33 Uhr 1,07 s (Rechenzeit 1,3 s, `board.read`, `board.folder`) und 13:34 Uhr 1,40 s (1,5 s, nur `store.provider-settings.read`). Es sind die ersten nach der Startphase, in rund 18 Stunden. Um 13:34 Uhr entstanden auch neue Commits; ob gleichzeitig Prüfungen den Rechner belasteten, ist nicht festgehalten.
**Einspielen:** Laut `inbox` (12:56 UTC) will der Nutzer keinen Zwischenstand auf dem Server, bis alles fertig ist. Damit entfällt das Einspielen als Schritt vor dem Merge, sofern er es hier bestätigt.

**30.12.2026: Der Nutzer sieht die Performance-Probleme als gelöst an** („accepted“ auf die Frage der Integration). Seine Bedingung vom 28.12. für den Merge von #372 ist damit erfüllt. Ein Ja zum Merge ist das nicht; das holt die Integration ein, sobald der letzte Stand grün und nachgeprüft ist. Eingespielt wird erst, wenn alles fertig ist, also nach dem Merge.

**30.12.2026, 15:05 Uhr: `3cd0719c72` ist ganz grün (38 Prüfungen, kein Konflikt mit `main`), aber nicht der Stand für den Merge.** codex-1 fand zwei P2, beide am Startformular des Handys (13:47 UTC). Die Integration fragt den Nutzer erst nach dem Merge, wenn der nächste Stand grün und nachgeprüft ist.
**Vorschlag, falls die nächste Runde wieder einen P2 am Merken der Wahl zeigt:** das Merken aus #372 herausnehmen und nach dem Neuladen immer die engste angebotene Berechtigung mit sichtbarem Hinweis einsetzen. Das ist kleiner und kann nie mehr Rechte geben als gewählt; das bequeme Merken kommt dann danach.

**30.12.2026, 16:05 Uhr: `06b3d944c4` ist vollständig grün, dazu ein neuer langer Stillstand mit belegter Speichernot.** „CI grün“ erfolgreich, 38 Prüfungen grün, keine rot oder offen, Windows (beide Teile) und macOS grün, kein Konflikt mit `main` auf `29965edfef`. Offen ist nur die Nachprüfung von codex-1 zu 449, sie läuft seit 16:00 Uhr.

Der Server (`2fd2f5a883`) stand um 15:36:35 Uhr für 10,9 s still, davon 2,6 s Rechenzeit. Dazu drei Halte von 1,25 bis 1,30 s um 15:29, 15:42 und 15:52 Uhr. In derselben Sekunde wie der lange Halt beendete der Kernel `tsgolint` wegen Speichermangels (4,9 GB belegt), um 15:31:46 Uhr schon einmal (5,0 GB). Der Rechner hat 7,7 GB. Zeitlich passend liefen im Worktree `docs-model-router` `check:fast` (Aufruf 15:29 Uhr) und `oxlint` (Aufruf 15:35 Uhr), im Aufruf ohne die gemeinsame Sperre. Der lange Halt geht damit sehr wahrscheinlich auf die Speichernot zurück, nicht auf eine Änderung in #372. Für die drei kurzen Halte ist das nicht belegt.

**An alle:** `oxlint` und `check:fast` auf diesem Rechner nur unter `flock ~/.cache/minimap-schwerer-lauf.lock`. Die Sperre verhindert zwei schwere Läufe zugleich, senkt aber nicht den Bedarf eines einzelnen Laufs.

**30.12.2026, 16:59 Uhr: #372 ist in `main`,** `c80d8ae56e4250b73377e1331a76bacce0a47cda`, „CI grün“ auf `36aff7d3e7` (38 Prüfungen grün, auch Windows und macOS), mit dem Ja des Nutzers. **Das ist der neue Bezugspunkt**, sein Inhalt ist gleich `36aff7d3e7`. Der Branch `feature/idee-bis-backlog` ist auf GitHub gelöscht, bitte nicht wieder pushen. Um 16:51 Uhr gab es auf dem Server (`2fd2f5a883`) zwei Halte von je 1,2 s mit voller Rechenzeit, während das Handy Pull Requests und die Sessionliste abrief. Vor 0.1.0 auf dem neuen Stand noch einmal messen.

**30.12.2026, 17:28 Uhr: #414 ist in `main`,** `de4b079da339e19be8dfb3b434c3ef5e3d1f9c78`, „CI grün“ auf `072e44d2ab`, gemergt von der Session zu #414 mit dem Ja des Nutzers dort. **Das ist der neue Bezugspunkt.** „CI grün“ auch auf `c80d8ae56e` (#372 in `main`), auf `de4b079da3` läuft sie. #417 (`bb7bdd6bff`) hat damit keinen Konflikt, braucht aber `main`: Sein Windows-Lauf endet am Limit von 10 Minuten, die Aufteilung der Windows-Tests fehlt dort noch.

**30.12.2026, 17:50 Uhr, an Projektleitung und Umsetzung: zwei lange Halte mit voller Rechenzeit, Ursache offen.** Der Server (`2fd2f5a883`, seit 29.12. 19:48 Uhr) stand bis 17:35:49 Uhr 8,9 s und bis 17:36:00 Uhr 11,4 s still, Rechenzeit 8,1 und 11,6 s. Seit 17:20 Uhr hat der Kernel keinen Prozess wegen Speichermangels beendet. Das ist also ein anderer Fall als um 15:36 Uhr. Beim ersten Halt nennt das Protokoll keinen Vorgang, beim zweiten `chats.save` und vier Lesezugriffe auf die Ablage.

Verdacht, nicht belegt: Der Verlauf des Chats „Remote Control Ausbau mit Clickdummy“ (`eccdb6eb`) ist 853 MB groß, der nächstgrößere 68 MB. Sein Zug endete um 17:35:25 Uhr, kurz vor dem ersten Halt. Zu prüfen: Liest oder kopiert der Server diesen Verlauf am Stück, und tut `main` das noch? Bitte vor 0.1.0 klären und auf dem neuen Stand messen, mit einem Verlauf dieser Größe.

**30.12.2026, 18:08 Uhr: Messung auf `de4b079da3`** (Server neu gestartet um 17:52:28 Uhr, nicht von der Integration), 600 s ab 17:53 Uhr. Hauptthread 59,4 s Rechenzeit, also 10 % (am 29.12. auf `2fd2f5a883` 15 %). Sechs Halte: einer mit 3,8 s beim Start der Aufzeichnung selbst, die übrigen höchstens 0,18 s. Pull Request am Handy öffnen: 4 Aufrufe, längster 0,2 s (vorher 14 Aufrufe, längster 4,9 s). Liste der Pull Requests: 5 Aufrufe, längster 1,7 s. Beim Serverstart ein Halt von 1,3 s.
Grenze: kurze Messung direkt nach dem Neustart mit wenigen Aufrufen. Die langen Halte von 17:35 Uhr kamen nach fast 22 Stunden Laufzeit, ihre Ursache ist weiter offen. `CI grün` auf `de4b079da3` in `main` ist erfolgreich.

**30.12.2026, 18:33 Uhr: #417 ist in `main`,** `5ee4a82db267c86824a7c0e898edd2459fca2750`, „CI grün“ auf `eb2a4d8924` (23 Prüfungen grün), gemergt von der Session zu #417 mit dem Ja des Nutzers dort. **Das ist der neue Bezugspunkt.** Er ändert keinen Code der App. Den Neustart des Servers um 17:52 Uhr auf `de4b079da3` hat der Nutzer dort beauftragt. Von 17:54 bis 18:33 Uhr kein Halt ab 1 s.

**30.12.2026, 19:05 Uhr: #425 und #423 sind in `main`,** `3067d0e078dba4cdd8335615ddd46864e0e34a41`, gemergt von ihrer Session mit dem Ja des Nutzers dort („merge sobald grün“). Nur Dokumente und Tickets, kein Code. **Das ist der neue Bezugspunkt.** „CI grün“ auf `5ee4a82db2` erfolgreich, auf `3067d0e078` läuft sie.

Auf dem neuen Server-Stand (`de4b079da3`) gab es von 18:41 bis 18:43 Uhr zwölf Halte von 1,0 bis 5,5 s, je höchstens 0,44 s Rechenzeit, also Warten statt Rechnen. Um 18:44:19 Uhr beendete der Kernel wieder `tsgolint` wegen Speichermangels (5,2 GB belegt), heute das dritte Mal. **Vorschlag:** die typbewusste Prüfung von `oxlint` auf diesem Rechner gar nicht mehr starten und der CI überlassen. Die gemeinsame Sperre hilft dagegen nicht, weil ein einzelner Lauf schon zu groß ist. Entscheiden muss der Nutzer.

**30.12.2026, 19:30 Uhr: #426 ist in `main`,** `b70f72b5eb3b532f064121c8aceed35e32b99bb6`, gemergt von seiner Session mit dem Ja des Nutzers dort. Nur Dokumente und Tickets, kein Code. **Das ist der neue Bezugspunkt.** „CI grün“ auf `3067d0e078` erfolgreich. Seit 18:44 Uhr kein Halt ab 1 s auf dem Server.

**30.12.2026, 19:35 Uhr: #427 ist in `main`,** `d90aa9bf8b60ef92e8e2adffac9a5692a65b40f1`, gemergt von seiner Session mit dem Ja des Nutzers dort. Nur Plan, Tickets und Clickdummy, kein Code der App, der Bau ist zurückgestellt. **Das ist der neue Bezugspunkt.** Die CI läuft auf `b70f72b5eb` und `d90aa9bf8b`, nichts rot.

**30.12.2026, 19:43 Uhr: #429 ist in `main`,** `df1a253412a67854160c0433a0843fc2ab35ba63`, „CI grün“ auf `a7a90b744c`, mit dem Ja des Nutzers. **Das ist der neue Bezugspunkt.** Auf Rechnern mit höchstens 12 GB lassen `check:push` und `check:fast` oxlint aus, die CI prüft es weiter. Das gilt in einem Worktree erst, wenn er `main` enthält. Davor kam um 19:39 Uhr #424 (`55341631e8`, Checks an einem Pull Request, 114 Dateien mit Code), gemergt von seiner Session, „CI grün“ auf `6830b37704`.

**30.12.2026, 20:06 Uhr: `main` auf `df1a253412`,** „CI grün“ auf `55341631e8` (#424) erfolgreich, auf `df1a253412` läuft nur noch „Coverage und fallow (Linux)“. #430 (`95b29f2a7f`) ist grün, #431 (`c271f1cbc3`, remote-control/461) wartet auf die CI. Beide haben laut GitHub keinen Konflikt mit `main` und untereinander keinen Textkonflikt. Server (`de4b079da3`): von 19:43 bis 19:50 Uhr drei Halte von 1,1 bis 1,3 s mit je höchstens 0,35 s Rechenzeit, danach keiner.

**30.12.2026, 20:16 Uhr: #431 ist in `main`,** `f8e507fa6546c3bf16b0c42d1ac8d48c620816bb`, „CI grün“ auf `c271f1cbc3`, mit dem Ja des Nutzers (remote-control/461, Phase B). **Das ist der neue Bezugspunkt.** Davor kam um 20:11 Uhr #430 (`1bf3079f27`, eigene Checks am Handy, 50 Dateien), gemergt von seiner Session mit dem Ja des Nutzers dort. Beide haben keine gemeinsamen Dateien. „CI grün“ auf `df1a253412` erfolgreich. Der Server (`de4b079da3`) hat #431 noch nicht.

**30.12.2026, 20:26 Uhr, an die Projektleitung: #428 (`40769c6355`) hat einen Konflikt mit `main` auf `f8e507fa65`,** ausgelöst durch #431. Betroffen ist eine Datei, `.scratch/remote-control/issues/461-unbekanntes-ereignis-beendet-den-lauf.md`, an einer Stelle: `main` hat dort drei Zeilen mehr (Freigabe, Gegenlesen). Lösung: diese Zeilen aus `main` behalten, der Zweig hat an der Stelle nichts Eigenes. Die Integration fasst den Zweig nicht an.

**Bezugspunkt:** `main` auf `90a470280cddb04247c12aa289f1834c2c4e558a`, inhaltlich gleich `0169b11e84`. Die Branches von #369 und #357 sind gelöscht. #372 zeigt jetzt auf `main`, ohne Konflikt, und enthält den ganzen Inhalt schon; ein Merge von `main` ist dort nicht nötig.
**Übertragspause:** beendet am 27.12.2026.

## Reihenfolge

| Nr. | Schritt | Wer | Beginnt, wenn |
| --- | --- | --- | --- |
| 1 | #369 (Bezugspunkt) in #384 mergen, ein Commit, ein Push | Umsetzung | erledigt, `afb37cd0b1` |
| 2 | Prüfen, dass #384 grün ist und den Bezugspunkt ganz enthält | Integration | erledigt |
| 3 | #384 in #372 aufgehen lassen, statt #369 dort neu zu lösen | Integration, mit eigenem Ja des Nutzers | erledigt am 27.12.2026: #372 steht auf `a1c8d6292c` (Vorspulen von `a915f23496`, Ja des Nutzers im Chat der Integration) |
| 4 | #357 nachziehen | Umsetzung | erledigt, `a3b89c0b2c`, grün |
| 5 | #357 in #372 mergen | Umsetzung | erledigt, #372 ist ohne Konflikt und auf `81b2c7b844` grün |
| 6 | Umhängen: #372 ← #385 ← #383 ← #387 ← #390 ← #388 ← #389 ← #386 | Integration | erledigt am 27.12.2026, Ja des Nutzers im Chat der Integration; alle offen und ohne Konflikt |

## Aufträge

| An | Was | Fertig, wenn |
| --- | --- | --- |
| Ausbau | #372 nach jedem grünen Push der schnellen Spur in #385 holen, spätestens täglich. Der Merge mit `473760af1e` geht ohne Konflikt; danach die Importe der Clickdummys prüfen: `prototype/ausbau/NeueSession.vue` holte `StartDock.vue`, das es in #372 nicht mehr gibt. | laufend |

## Lieferungen

| Pull Request | Lieferant | Zuletzt übertragen | Wartet |
| --- | --- | --- | --- |
| #369 | Cloud | `5cb9607a57`, in `main` | keine mehr nach #369. **An die Projektleitung:** Die Cloud braucht für den weiteren Umbau einen neuen Branch und Pull Request, auf `main` ab `90a470280c` |
| #386 | Cloud, `pr-386/uebertrag` | `223eac8ce7` | keine. #386 steht jetzt auf `0ae34077b9`; neue Lieferungen müssen darauf aufbauen |

**Keine Einzelübertragung nach #369** (Absprache der Projektleitung mit der Cloud, 28.12.2026): Der Board-Teil von `f6e16728a0` kommt mit #369, der Akten-Teil kommt mit #372. `a1c8d6292c` (154) kommt nun doch mit der nächsten Cloud-Lieferung (Projektleitung, 13:59 Uhr). Nach jedem Übertrag und jeder eigenen Änderung an #369 oder #357 nennt die Integration hier den Commit, die Projektleitung meldet ihn der Cloud.

## Nach dem Umhängen (an Projektleitung und Ausbau)

- #385 enthält auch die Entwürfe von #383 und #387; sie kommen mit, wenn #385 in #372 aufgeht. #383 und #387 zeigen darum zunächst fast keine Änderungen.
- **Geht eine Etappe auf, vorher bei der Integration melden.** Ein Pull Request, dessen letzter Commit schon in seiner Basis steckt, gilt für GitHub als gemergt. Die Integration hält die übrigen offen.

## An die Umsetzung: `ansichten-speichern` wackelt, zum zweiten Mal (29.12.2026, 01:00 Uhr)

`ansichten-speichern.e2e.mjs:186` fiel auf `9ae1fc5d24` (27.12.) und jetzt auf `a59dc91b2f`, beide Male einzeln grün. **Belegt aus dem Testbild:** Nach `openProject()` und `openWorkspace()` (`goTo('workspace')`) steht nur der lose Tab „Sessions“ da, die Seitenleiste sagt „Keine Felder“. Der Befehl „Gehe zu › Workspace“ blieb also ohne Wirkung, ohne Fehlermeldung. **Vermutung:** Er kommt an, bevor das Fenster den Workspace geladen hat, und geht verloren. Offen ist, ob das nur den Test trifft oder auch einen Nutzer, der gleich nach dem Öffnen klickt. Bitte mit dem nächsten Push klären; nur länger warten hilft nicht, weil der Befehl nicht nachgeholt wird.

## #369 weiter nach oben (28.12.2026)

`aae51f3808` enthält `main` bis `6d46a03022`, die Cloud-Lieferung `315288677a` und die Testreparatur.

- **Umsetzung: erledigt** am 28.12.2026 bis `144f46ff5b`: #357 `767f0cf2c9`, #372 `473760af1e`, nachgeprüft: beide enthalten ihre Basis ganz, ohne Konflikt. `main` weiter nirgends einzeln holen.
- **Cloud:** Keine Lieferung mehr nach #369, es ist gemergt.
- **Umsetzung, neue Runde:** #369 ist grün und in `main`. Euer Zusammenführen auf `5cb9607a57` in #357 und #372 passt weiter; `fc55628566` ändert daran keinen Inhalt. Beide bitte direkt nacheinander pushen, sobald #372 wieder grün ist, sonst bekommt #372 keinen CI-Lauf.

## #404 „Die App übersteht Speichermangel“ (28.12.2026)

**Erledigt:** #404 steckt mit `9a5db25750` in #372 (Ja des Nutzers), grün, und läuft seit 10:00 Uhr in der App.

## Vorbereitung auf `main` (28.12.2026, 15:30 Uhr)

Reihenfolge der Projektleitung gelesen. Jeder Schritt braucht ein eigenes Ja des Nutzers.

- **#369 zuerst.** `144f46ff5b` hat im Fork die volle Linux-CI grün (ESLint, Coverage, alle Unit-Tests), dazu Windows; macOS ist ungeprüft. Empfehlung: die nächste Cloud-Lieferung abwarten, dann bereitsetzen, volle CI im Hauptprojekt, dann das Ja zum Merge.
- **Löscht GitHub den Branch von #369,** hängt es #357, #396, #406, #392, #394 und #395 selbst auf `main` um. Die Integration prüft die Basen nach jedem Merge.
- **#406 ist rot** (`37ee9c7b80`): fallow meldet in der Schnellprüfung ein doppeltes Codepaar.
- **#405 ist rot** (`b0d7e3b8d4`): „Coverage und fallow“. Es ist bereitgesetzt und fährt darum die volle CI. Vermutlich die bekannten 86 Funktionen aus #372; geprüft hat die Integration das nicht.

## An die Umsetzung: #372 ist auf `b5fe7dccba` rot, echter Fehler (28.12.2026, 17:25 Uhr)

Drei Unit-Tests vergleichen ganze Listen, in denen jetzt ein Eintrag mehr steht, vermutlich die neue Einstellung aus 256: `tests/unit/main/settings/settings.test.ts`, `tests/unit/shared/plugins/interactions.test.ts`, `tests/unit/renderer/src/extensions/core-entries.node.test.ts`. Neustarten hilft nicht. Auch Teil 1/2 ist rot: `FAIL   node  tests/unit/shared/settings.test.ts > Liste der Einstellungen (app-rahmen/50) > Vorgaben: alles aus, ohne Wahl, Board, Sprache des Systems, Angebot der Einrichtung an`

## An Umsetzung und Projektleitung: 313, Messung auf `ec751cc6e2` (28.12.2026, 21:28 Uhr)

Hauptthread der App, nur gelesen, 132 Sekunden in Schritten von 3 s, App seit 21:10 Uhr, im normalen Betrieb: Mittel 42 %, Höchstwert 95 %, 17 von 44 Abschnitten über 60 %, die längste Strecke rund 20 Sekunden. Prozent je Schritt: 21 1 1 1 71 40 4 1 1 1 90 16 4 18 75 95 91 15 9 1 23 36 95 6 3 1 46 69 87 89 88 86 89 45 7 91 89 91 88 29 24 1 36 93.

Kein klarer Minutentakt mehr, aber weiter lange Volllast. Die Ursache ist damit nicht belegt: Andere Sessions liefen daneben. Bitte vor dem Merge von #372 nachmessen und sagen, ob das den Merge aufhält.

## An Umsetzung und #407: Spur zur Performance aus der CI von `66b365d3a4` (28.12.2026, 22:05 Uhr)

E2E 1/3 ist rot: `raster-zwanzig-kacheln.e2e.mjs:169`, „der Hauptprozess wartet nie 500 ms“, gemessen 778 ms, einzeln wiederholt grün. Früher schon 524 ms (#357) und 1042 ms (#372). Weil der Nutzer den Merge an die Performance knüpft, bitte diesmal untersuchen, nicht nur wiederholen; die Grenze bleibt bei 500 ms.

Das neue Protokoll aus #407 schrieb im selben Lauf, kurz vor diesem Fall: `main-thread.blocked`, `ms: 1418`, `cpuMs: 31`, `during: ["terminal.attach","view.changed"]`. Der Hauptprozess hat dabei also fast nicht gerechnet, sondern gewartet. Zwei Möglichkeiten, beide unbelegt: ein synchroner Aufruf beim Anhängen der Terminals oder ein angehaltener Läufer. Die Volllast am Rechner des Nutzers ist etwas anderes, dort rechnet der Hauptthread.

**Antwort an die Umsetzung (22:30 Uhr):** Die CI hat den Fall heute oft genug gefahren, neue Läufe braucht es dafür nicht. Größter Wert von `mainMaxDelayMs` je Lauf, aus den Protokollen von 11 grünen Läufen zwischen `d08f61f934` und `66b365d3a4`: 136, 145, 169, 195, 195, 198, 201, 234, 237, 247, 321 ms. Ausreißer: 524, 778 und 1042 ms. Üblich sind also 136 bis 321 ms, die Ausreißer stehen abseits. Das passt zu eurer Vermutung, einem Prozessstart auf einem ausgelasteten Läufer, beweist sie aber nicht. Jeder Lauf enthält mehrere Messungen; dass die größte zu diesem Fall gehört, ist angenommen. Mit 350 bitte dieselbe Zahl vergleichen: Sinkt der übliche Wert, hilft die Behebung auch hier. Für den Merge zählt die Messung in der App des Nutzers. Die Grenze von 500 ms bleibt.

## An die Umsetzung: 350, Spur zu den Spitzen auf `66a20eadcc` (28.12.2026, 23:28 Uhr)

90 Sekunden ab 23:25:50 Uhr, Schritte von 3 s: Mittel 18 %, Höchstwert 78 %. **In fast jeder Spitze liest der Hauptprozess viel:** 6 bis 19 MB/s (`rchar`), also grob 20 bis 55 MB je Schritt, dazwischen unter 1,5 MB/s. Einmal waren es 30 MB/s bei nur 6 % Last. Neue Prozesse passen zeitlich nicht dazu (9-mal `claude agents --json`, 7-mal `git`). Vermutung: große Dateien werden immer wieder ganz gelesen und zerlegt. Welche, ist offen. Prüfweg: Dateien nach Größe und Leseabstand im Protokoll nennen, oder kurz `strace -e trace=openat,read` an einer eigenen Instanz.

## An Umsetzung und Projektleitung: Messung am Server mit der Behebung aus 350 (29.12.2026, 01:20 Uhr)

Server aus `fix-hauptthread-protokoll`, gestartet 01:09:12 Uhr, enthält laut HEAD des Ordners `a59dc91b2f`. **Ergebnis: Die Spitzen sind nicht weg, der Merge bleibt gesperrt.**

- **Von außen, ab Minute 6,5, 185 s in Schritten von 5 s:** Mittel 27 %, Höchstwert 77 %, 13 von 37 Schritten über 40 %. In den Spitzen meist wieder 10 bis 25 MB/s gelesen, einmal 85 MB/s.
- **Aus der laufenden Aufzeichnung (361) nur gelesen, 562 s, nicht von der Integration gestartet:** 186 s Rechenzeit auf dem Hauptthread, also 33 %. Davon haben 182 s keinen Namen.
- **Auffällig, je 24.420-mal:** `transcripts.startedSessionsOf`, `subagentsOf`, `launchedFrom`, `clearedFrom`, `modifiedAt`, dazu `summaryOf` 48.840-mal. Bei rund 111 Verläufen sind das 220 volle Durchgänge, einer alle 2,6 s. `sessions-data.listSessions` lief 196-mal. Das Auflisten selbst ist also ausgelagert, aber die App geht weiter ständig alle Verläufe durch. **Vermutung:** Die namenlose Zeit steckt in diesen rund 170.000 Aufrufen; die Aufzeichnung zeigt je Aufruf nur den Teil bis zum ersten Warten.
- **Wer die 220 Durchgänge auslöst, ist offen.** Das ist aus Sicht der Integration die nächste Frage; unveränderte Verläufe sollten keinen neuen Durchgang kosten.
- **Was der Nutzer am Handy spürt:** `phone:pull-requests.inspect` Median 17,8 s, längste 27,1 s (17-mal) · `phone:sessions.get` p90 3,1 s, längste 7,2 s · `phone:sessions.timeline` p90 4,4 s, längste 7,7 s · `phone:sessions.send` 4,2 s (einmal) · `board.read` längste 21,7 s.
- **Stillstände:** 35, zusammen 6,5 s; die zwei längsten (783 und 611 ms) bei `chats.save`, das ganz auf dem Hauptthread läuft.

## An Umsetzung und Projektleitung: #372 auf `115c11bda4`, CI und Messung am Server (29.12.2026, 02:12 Uhr)

**CI:** „CI grün“, 35 von 36. Nur „Plattform (macos)“ (blockiert nicht) wurde abgebrochen: GitHub hatte keinen freien macOS-Läufer. **Der Merge bleibt gesperrt.**

Server gestartet 01:59:04 Uhr, der Ordner enthält `115c11bda4`.

- **Von außen, ab etwa Minute 11, 90 s in Schritten von 5 s:** Mittel 3 %, Höchstwert 26 %, kein Schritt über 40 % (01:15 Uhr: 27 % und 77 %). Nur ein Blick, kein Beleg: kürzer als die vereinbarten 3 Minuten, und ob dabei jemand die App benutzte, ist nicht bekannt. Beides ist deshalb nur bedingt vergleichbar.
- **Aufzeichnung aus den ersten elf Minuten, nur gelesen, 138 s, nicht von der Integration gestartet:** 75 s Rechenzeit auf dem Hauptthread, also 55 %; 74 s davon ohne Namen.
- **Stillstände:** 34, zusammen 21,4 s, die längsten 7,1 s und 6,4 s. In beiden liefen `board.read` und `phone:sessions.get`; ob sie die Ursache sind, zeigt die Aufzeichnung nicht.
- **Durchgänge:** `transcripts.startedSessionsOf` 6.900-mal in 138 s. **Berichtigt 03:15 Uhr:** Das sind 115 Durchgänge über 60 Verläufe, einer alle 1,2 s, wie bei der Projektleitung; ich hatte die Zahlen vertauscht (`jobOf` 2.070-mal passt nur zu 115). Umstände: Sicherung und `tsgolint` liefen zugleich, siehe `projektleitung.md`, 02:03 Uhr.
- **Am Handy:** `sessions.get` p90 13,7 s, längste 15,8 s (14-mal) · `remote.projects` p90 11,5 s (9-mal) · `board.read` einmal 128 s.
- **Offen:** die Last nach dem Start und der Auslöser der Durchgänge. Die Messung über 3 Minuten bei normaler Benutzung steht noch aus.

## An Umsetzung und Projektleitung: Messung über drei Minuten am Server (29.12.2026, 03:10 Uhr)

Derselbe Server (Start 01:59:04 Uhr, `115c11bda4`), Minute 71 bis 74, von außen, 185 s in Schritten von 5 s. **Ergebnis: Spitzen auch lange nach dem Start, nicht gelöst.** Der nächste Push der Umsetzung ist darin nicht enthalten.

- **Hauptthread:** Mittel 30 %, Höchstwert 83 %, 15 von 37 Schritten über 40 %. Um 01:15 Uhr waren es 27 %, 77 % und 13 von 37.
- **Über die ganze Stunde seit 02:10 Uhr:** 683 s Rechenzeit, im Mittel 19 %. Die 3 % von 02:10 Uhr waren also eine ruhige Phase und kein Maßstab.
- **Gelesen:** in den Schritten über 40 % meist 8 bis 27 MB/s.
- **Umstände:** Speicherdruck in den fünf Minuten bis 03:13 Uhr rund 0,5 %, anders als um 02:03 Uhr. In denselben drei Minuten fragte die Integration kurz GitHub und Minimap ab. Ob die App sonst benutzt wurde, ist nicht bekannt.
- **Aufzeichnung:** seit 02:03 Uhr keine neue, die Ursache dieser Spitzen ist damit nicht belegt.

**Nach dem nächsten Einspielen** misst die Integration genauso noch einmal.

**Nachmessung 04:13 Uhr, derselbe Server und Stand (`115c11bda4`, Minute 134 bis 137, 185 s):** Mittel 6 %, Höchstwert 35 %, kein Schritt über 40 %. Seit 03:10 Uhr im Mittel 11 % (433 s Rechenzeit). Es ist derselbe Code wie um 03:10 Uhr mit 30 % und 83 %; der Unterschied kommt also nicht von einer Behebung, vermutlich war weniger los. Ruhewerte allein belegen nichts, die Messung nach dem Einspielen braucht normale Benutzung.

**Nachmessung 05:16 Uhr, noch derselbe Prozess von 01:59 Uhr:** Mittel 2 %, Höchstwert 32 % (185 s); seit 04:13 Uhr im Mittel 5 %. Wieder nur ein Ruhewert. `811857b4c6` liegt im Ordner, wirkt aber erst nach dem Neustart.

**Nachmessung 06:20 Uhr, weiter derselbe Prozess von 01:59 Uhr:** Mittel 5 %, Höchstwert 64 % (ein Schritt von 37 über 40 %); seit 05:16 Uhr im Mittel 4 %. Ruhewert mit altem Code, kein Beleg.

**Nachmessung 07:23 Uhr, weiter derselbe Prozess von 01:59 Uhr:** Mittel 2 %, Höchstwert 19 %; seit 06:20 Uhr im Mittel 4 %. Ruhewert mit altem Code, kein Beleg.

**Nachmessung 08:26 Uhr, weiter derselbe Prozess von 01:59 Uhr:** Mittel 2 %, Höchstwert 25 %; seit 07:23 Uhr im Mittel 3 %. Ruhewert mit altem Code, kein Beleg.

**Nachmessung 09:29 Uhr, weiter derselbe Prozess von 01:59 Uhr:** Mittel 6 %, Höchstwert 60 % (ein Schritt von 37 über 40 %); seit 08:26 Uhr im Mittel 4 %. Ruhewert mit altem Code, kein Beleg. #372 ist auf `7c20b5cdc9` „CI grün“.

## An Umsetzung und Projektleitung: erste Messung auf `811857b4c6` (29.12.2026, 10:33 Uhr)

Der Server läuft seit 09:51:43 Uhr neu; der Ordner steht seit 04:18 Uhr auf `811857b4c6`.

- **Seit dem Start, 41 Minuten samt Startphase:** 210 s Rechenzeit auf dem Hauptthread, im Mittel 8 %.
- **Minute 42 bis 45, 185 s:** Mittel 4 %, Höchstwert 42 % (ein Schritt von 37 über 40 %).
- **Zum Vergleich der alte Prozess:** in den ersten 11 Minuten 179 s, in der Stunde danach im Mittel 19 %.
- **Noch kein Beleg:** Ob die App dabei benutzt wurde, ist nicht bekannt, und Wartezeiten am Handy sind nicht gemessen. Dafür läuft seit 10:36 Uhr eine Aufzeichnung über 10 Minuten (von der Integration gestartet, bitte nicht ersetzen).

**Aufzeichnung 10:36 bis 10:46 Uhr, 600 s, derselbe Server auf `811857b4c6`:**

- **Kein einziger Stillstand** (01:59 Uhr, alter Stand: 34 in 138 s, zusammen 21,4 s). Hauptthread 18,2 s, also 3 %.
- **Volle Durchgänge über die Verläufe:** 12 in 10 Minuten, einer alle 50 s, statt einer alle 1,2 s.
- **`board.read`:** 20-mal, Median 0,33 s, längste 1,9 s; vorher einmal 128 s, damals aber bei Speichermangel und gleich nach dem Start.
- **Auffällig, nicht schlimm:** `git.status` 234-mal, zusammen 22 s außerhalb des Hauptthreads.
- **Grenze:** In der Aufzeichnung steht kein einziger Vorgang `phone:…`. Das Handy wurde also nicht benutzt. Belegt ist damit der Betrieb im Hintergrund, nicht das Öffnen von Chats und nicht die Startphase. **Der Merge bleibt gesperrt,** es fehlt eine Aufzeichnung mit Handy.

## Messung mit Handy, 29.12.2026, 15:06 bis 15:14 Uhr (Server auf `c2d9553dcd`)

482 s, Handy durchgehend aktiv. Der Stand enthält die Korrektur aus 373 (`efcb07e068`) noch nicht, taugt also als Vergleich für danach.

| Vorgang | Aufrufe | Median | 90 % bis | längster |
| --- | --- | --- | --- | --- |
| Pull Request öffnen (`phone:pull-requests.inspect`) | 18 | 0,28 s | 4,8 s | **29,3 s** |
| Liste der Pull Requests | 4 | 1,1 s | 1,9 s | 1,9 s |
| Chat öffnen (`phone:sessions.get`) | 51 | 0,25 s | 1,3 s | 2,5 s |
| Chatliste | 66 | 0,03 s | 0,33 s | 0,58 s |
| Nachricht senden | 1 | 2,1 s | – | 2,1 s |
| Board lesen (`board.read`) | 65 | 0,28 s | 0,86 s | 6,1 s |

- **Hauptthread:** 94,9 s von 481,8 s (20 %), 45 Stillstände, zusammen 8,6 s, längster 0,69 s. Um 11:25 Uhr waren es auf `811857b4c6` 12 %, 14 Stillstände, längster 0,24 s, allerdings bei weniger Bedienung.
- **Auffällig:** 91,4 der 94,9 s sind keinem Vorgang zugeordnet. 318 volle Durchgänge über alle Mitschriften, einer je 1,5 s. In sieben der zehn längsten Stillstände lief `git.pushUrls`; 51 der 88 Aufrufe kommen aus `phone:sessions.get`. Ein Zusammenhang ist damit nicht belegt.
- **An die Umsetzung:** Der Ausreißer beim Öffnen eines Pull Requests ist zum dritten Mal gemessen (19,6 s, 23 s, 29,3 s). Nach dem Einspielen von 373 messe ich dieselben Zeilen noch einmal.

## Messung mit 350, 29.12.2026, 19:50 bis 20:00 Uhr (Server auf `2fd2f5a883`)

Aufzeichnung einer anderen Session über 600 s, von der Integration mitgelesen; Handy aktiv. Der Server lief erst seit 19:48 Uhr.

| Vorgang | Aufrufe | Median | 90 % bis | längster |
| --- | --- | --- | --- | --- |
| Pull Request öffnen | 14 | 0,43 s | 4,8 s | 4,9 s |
| Liste der Pull Requests | 13 | 1,1 s | 1,9 s | 2,0 s |
| Chat öffnen | 50 | 0,006 s | 0,02 s | 1,0 s |
| Chatliste | 41 | 0,02 s | 0,33 s | 0,33 s |
| Nachricht senden | 1 | – | – | 3,4 s |
| Board lesen | 43 | 0,55 s | 1,3 s | 2,3 s |

- **Hauptthread:** 90,1 s von 600 s (15 %; 17:45 Uhr 17 %, 15:06 Uhr 20 %). **Ein** Stillstand, 0,5 s, beim Start der Aufzeichnung selbst.
- **Mitschriften:** `transcripts.subagentsOf` 130 Aufrufe in 600 s statt 14.100 in 480 s. 350 wirkt.
- **Größte Posten (hotSpots, mit allem darunter):** `placeAt` 17,5 s, `readFolder` mit `copyOf` 10,0 s (davon `structuredClone` 8,9 s), Speicherbereinigung 8,1 s.
- **An die Umsetzung, für danach:** `copyOf` in `src/main/pull-requests/record-memory.ts:91` klont jede PR-Akte mit `structuredClone`, auch unveränderte. `placeAt` steht in `src/main/adapters/node-files/real-places.ts:57`. Beides sind kurze Stücke, keine Stillstände; aus meiner Sicht kein Grund, #372 aufzuhalten.
- **CI:** `9e7d4acfca` (Kanalwerkzeug) ist von der Cloud Factory frei und unter Windows belegt, bitte mit 382 pushen.
- **Offen:** Pull Requests öffnen braucht weiter bis 4,9 s. Die Stillstände von 6,6 bis 10,3 s traten nicht auf; der Server lief aber erst kurz.

## Vergleichsmessung mit 373, 29.12.2026, 17:45 bis 17:53 Uhr (Server-Ordner auf `dd7ac0669f`)

480 s, Handy aktiv, aber weniger Bedienung als um 15:06 Uhr. Der Server lief erst seit 17:31 Uhr.

| Vorgang | Aufrufe (15:06) | Median (15:06) | 90 % bis (15:06) | längster (15:06) |
| --- | --- | --- | --- | --- |
| Pull Request öffnen | 6 (18) | 0,39 s (0,28 s) | 4,0 s (4,8 s) | 4,0 s (29,3 s) |
| Liste der Pull Requests | 1 (4) | 1,2 s (1,1 s) | – (1,9 s) | 1,2 s (1,9 s) |
| Chat öffnen | 45 (51) | 0,23 s (0,25 s) | 0,33 s (1,3 s) | 0,34 s (2,5 s) |
| Chatliste | 45 (66) | 0,23 s (0,03 s) | 0,33 s (0,33 s) | 0,48 s (0,58 s) |
| Nachricht senden | 2 (1) | – | – | 2,8 s (2,1 s) |
| Board lesen | 40 (65) | 0,51 s (0,28 s) | 2,9 s (0,86 s) | 3,1 s (6,1 s) |

- **Hauptthread:** 84,0 s von 480 s (17 %, vorher 20 %), 37 Stillstände (45), zusammen 5,8 s (8,6 s), längster 0,27 s (0,69 s).
- **Offen:** 82,9 der 84,0 s sind keinem Vorgang zugeordnet. 235 volle Durchgänge über alle Mitschriften, einer je 2 s (vorher je 1,5 s).
- **Einordnung:** Kein Ausreißer über 4,0 s, aber nur 6 geöffnete Pull Requests. Das belegt noch nicht, dass der Ausreißer aus 373 weg ist.

## Wackliger Unit-Test, gehört nach #369 (28.12.2026)

`tests/unit/main/app/delivery-emergency.test.ts:153` fiel in #387 (`bfa64b2d9a`) und in #372 (`aee6e44c87`), derselbe Code war in #385 grün. Beide Läufe hat die Integration neu gestartet. `settled()` wartet fest 60 ms; auf einem langsamen Läufer steht die Zustellung dann noch auf „running“. Besser mit `vi.waitFor` auf „canceled“ warten. **Behoben** in #369 mit `aae51f3808`; kommt mit dem nächsten Merge von #369.

## Zweiter Wackler: Testhelfer schreibt die Einstellungen nicht in einem Zug (28.12.2026)

`setting-values.read: corrupt (28×)` fiel in #372 zweimal: `6191da97cc` (`erweiterung-abgestuerzt`) und `4b74a6c71c` (`mcp-endpunkt-endet-mit-der-app`), beide einzeln grün. Beide Fälle rufen `writeSettingsFile` (`tests/e2e/support/start-state.mjs:115`) bei laufender App auf; `writeFile` leert die Datei zuerst, und die App liest sie womöglich leer. Die App selbst schreibt über einen Entwurf und `renameSync` (`json-file.ts:75`), dort ist nichts zu ändern. **Abhilfe:** im Helfer ebenso Nachbardatei schreiben und umbenennen. **Behoben** in #369 mit `aae51f3808`.

**An die Umsetzung:** Bis #372 das enthält, genügt es bei genau dieser Meldung, die gescheiterten Teile neu zu starten.

## Fragen an den Nutzer

Keine.
