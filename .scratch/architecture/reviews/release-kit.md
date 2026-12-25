# Freigabe: Projekt ohne Minimap abfragen

Geprüfter Commit: `683a70344` (25. Dezember 2026). Drei eigene, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. IDs mit `REL-` sind neu, die übrigen stehen in den Befunden der Review-Sitzung.

**Urteil:** Produkt nicht frei · UX nicht frei · Architektur nicht frei. Das Paket ist **nicht frei**.

## Produkt: nicht frei

Das Kit läuft unter Node 22 und 24 ohne Installation, liest nur und beantwortet an der Fixture und an diesem Repository alle Befehle. Am Commit 683a70344 sind aber KIT-1 bis KIT-4 (P1), SPUR-1 und die drei P1 der Leser offen: `prs` und `blocker` geben bei Konfliktmarkern in einer Akte mit Exit 0 falsche Antworten, und eine kurze Zeile in einem fremden Ticket lässt `spur` abstürzen. Nutzer erreichen das Kit bis geteilte-domaene/11 (M2) nur durch Kopieren von Hand, und der Baubericht führt weder geteilte-domaene/17 noch die offenen Fehler auf.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Paket das Problem aus dem Plan (Zeile 21: kein Werkzeug, das Board, Blocker und Stufen liest) | nein | Im Normalfall ja: Alle zwölf lesenden Befehle samt `spur` und `umgebung` antworten an fixtures/project-kit und an einer Kopie dieses Repositorys (74 Bereiche, 62 Akten, 18 Workflows, Exit 0, `stand` in 2,2 s). Bei einer Akte mit Konfliktmarkern stimmen Blocker und Stufe nicht: `blocker` meldet 0 statt 1 blockierten Pull Request, `prs` sagt „ohne Stufe“, beide mit Exit 0 und `problems: []` (KIT-1). `spur … --json` stürzt bei `A1-A9999999999` in einem fremden Ticket ohne JSON ab (KIT-3). |
| 2. Für sich nutzbar, auch ohne die späteren Meilensteine | ja | Mit Einschränkung: packages/project-kit/kit.mjs.txt nach .minimap/kit.mjs kopiert läuft ohne node_modules unter Node 22 und 24 (Exit 0). Es hängt an keinem anderen Schritt. Der Weg über das Fenster fehlt bis geteilte-domaene/11; das sagen der Plan (Tabelle „Ziel“) und docs/architecture.md:205. Den Weg von Hand nennt nur docs/howto/entwicklungsbefehle.md:6, siehe Befund. |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen | ja | Die Merges ändern keine Hooks und keine fremde Konfiguration (git diff --stat je Merge). Das Bündel importiert von Node nur fs lesend, path, url, util, module und crypto (kit.mjs.txt:71-76). docs/adr/0055 hält fest: kein Eintrag in package.json, .mcp.json, AGENTS.md oder .claude/. |
| 4. Vorsichtig mit laufender Arbeit | ja | Prüfsummen aller Dateien der Fixture-Kopie sind nach 18 Aufrufen gleich. Der Test „lässt das Projekt nach jedem Befehl unverändert“ in tests/unit/scripts/project-kit.test.ts ist grün. In kit.mjs.txt gibt es kein writeFile und kein child_process. Kein Modul unter src/ oder scripts/ startet kit.mjs. |
| 5. Ruhig: nichts drängt sich auf, keine unerwarteten Kosten oder Starts | ja | Keine neue Oberfläche, kein Start und keine Verbindung (kein node:http, node:net oder fetch in der Vorlage). Das Kit läuft nur auf Aufruf, und die App schreibt es noch nicht. Kleine Unruhe: Der Block „Minimap nötig für“ steht unter jeder Antwort (P2). |
| 6. Status auch als Wort | ja | Die Ausgaben nennen Wörter: „Entwicklung · offen, Entwurf · claimed“, „wartet auf lager/09 (fehlt)“, „veröffentlicht/Entwurf/archiviert“, „Inhalt: unverändert“. Problemgründe stehen als Wort in scripts/project-kit/files.ts (problemWords). |
| 7. Brechende Änderungen in docs/breaking-changes.md | ja | Die Merges ändern kein Dateiformat, keinen Einstellungsschlüssel und keine Befehls-ID, darum fehlt kein Eintrag zu einem Bruch. Geändert hat sich nur der Exit-Code des Entwicklungsbefehls `wertstrom:spur` (SPUR-3, P2). Die neuen Namen nach außen gehören spätestens mit geteilte-domaene/11 dort hinein (P2). |
| 8. Grenzen und offene Kriterien ehrlich dokumentiert | nein | Gut: Kein Kriterium ist abgehakt, und der Plan nennt die Grenze zu Ticket 11. Aber .scratch/architecture/specs/baubericht.md hat in der Pakettabelle keine Zeile zu geteilte-domaene/17 und nennt KIT-1 bis KIT-4 nicht. Der Kommentar in Ticket 17 nennt weder den Umgang mit kaputtem YAML noch die Abstürze. docs/wertstrom/artefakte.md:28-34 beschreibt Exit 1 nur für Lücken (SPUR-3). |
| 9. Daten bestehender Nutzer vorwärts und rückwärts verträglich | ja | Die Parser sind verschoben, die Formate bleiben gleich (Diff von 118e194cd: Schema und parseRecord unverändert bis auf zusätzliche Ausgabefelder). 72 Tests in 10 Dateien grün, darunter agent-profiles, workflows/library, pull-requests/records, workflow/read und pr-record-app. Es kommt kein neues Dateiformat hinzu. |

### KIT-1 · P1 · hält auf: Akte mit Konfliktmarkern oder kaputtem YAML gibt falsche Antworten mit Exit 0

- **Stelle:** scripts/project-kit/pull-requests.ts (readPullRequests), src/shared/pull-request-record.ts (parseRecord, logLevel 'silent')
- **Grund:** Selbst nachgestellt: Mit Konfliktmarkern um `stage` sagt `prs` „ohne Stufe · nur im Projekt, nicht bei GitHub“, `blocker` meldet 0 statt 1, `pr 12` endet mit 2 und „gibt es nicht“; `problems` ist leer. Der Nutzer bekommt eine falsche Auskunft zu Blockern und Stufen, dem Kern des Problems. Kriterium 1 von geteilte-domaene/17 ist verfehlt.
- **Vorschlag:** Der Parser gibt YAML-Fehler mit zurück; das Kit meldet die Akte als `invalid-frontmatter` mit Exit 1. Test für prs, pr, stand und blocker, danach Kit neu bauen.

### KIT-2, projekt-kit-leser 1 und 2 · P1 · hält auf: Rund 800 Byte YAML halten umgebung, stand, blocker und prs viele Sekunden auf

- **Stelle:** src/shared/environment-file/read.ts (headData), src/shared/pull-request-record.ts (parseRecord), src/shared/agent-profiles/read.ts (readFrontmatter)
- **Grund:** Selbst gemessen mit 400 verschachtelten Klammern: `umgebung` 10,1 s, `stand` 14,1 s (ausgelastete Maschine), beide Exit 0 ohne Problem. Das Kit ist für fremde Klone gedacht. Den Weg über die Agentenprofile habe ich nicht selbst gemessen, die Stelle ist unverändert.
- **Vorschlag:** Gemeinsamer Helfer, der Sammlungen als Schlüssel vor toJS ablehnt, dazu eine Größengrenze für den Kopf der Akte. Tests mit Zeitgrenze, Kit neu bauen.

### KIT-3, SPUR-1 · P1 · hält auf: Eine kurze Zeile in einem fremden Ticket lässt spur für jeden Plan abstürzen

- **Stelle:** src/shared/workflow/plan-trace.ts (idsOf), scripts/project-kit/commands/trace.ts
- **Grund:** Selbst nachgestellt: `**Anforderungen:** A1-A9999999999` in lager/05 ohne Bezug zum Plan gibt „RangeError: Invalid array length“ mit Stacktrace, Exit 1, kein JSON und nicht den Namen der Datei. Ein Tippfehler genügt.
- **Vorschlag:** Spannen wie bei `Blocked by` begrenzen (MAX_RANGE) und zuerst nach dem Plan-Link filtern. Test mit diesem Wert.

### KIT-4, SPUR-1 · P1 · hält auf: spur wird bei Links ohne schließende Klammer und offenen Kommentaren überproportional langsam

- **Stelle:** src/shared/workflow/plan-trace.ts (linkedPlans, prose)
- **Grund:** Selbst gemessen: Eine Plan-Zeile mit 1000-mal `](a` (3 KB) braucht 2,8 s statt rund 0,2 s; laut Review wächst es etwa kubisch. Exit 0 ohne Hinweis. Die Funktion läuft auch in der App.
- **Vorschlag:** Linkziel mit eindeutigem Ausdruck und Längengrenze lesen, Kommentare mit indexOf in einem Durchgang entfernen. Test mit wachsender Eingabe.

### projekt-kit-leser 3 · P1 · hält auf: Kaputtes XML in einer Workflow-Datei hält workflows lange auf

- **Stelle:** src/shared/workflows/file.ts (readWorkflowFile) über src/shared/workflows/bpmn/xml.ts
- **Grund:** Selbst gemessen: `<a>` und 20.000-mal `<b` (40 KB) braucht 10,2 s. Der Aufwand wächst laut Review quadratisch bis zur Grenze von 1 Mio. Zeichen. Es trifft auch die Bibliothek der App.
- **Vorschlag:** Beim ersten XML-Fehler abbrechen und offene Formen vor dem Parser billig ablehnen. Test mit Zeitgrenze.

### REL-14 · P2 · hält auf: Der Baubericht verschweigt geteilte-domaene/17 und die offenen Fehler des Kits

- **Stelle:** .scratch/architecture/specs/baubericht.md, Tabelle „Gebaut und gemergt“ und Punkt „Alle 17 Tickets“; Kommentare in .scratch/geteilte-domaene/issues/17-*.md
- **Grund:** Die Tabelle hat keine Zeile zu den Befehlen (17), und KIT-1 bis KIT-4 stehen nirgends im Stand. Der Nutzer entscheidet anhand dieses Berichts über Push und Merge. Ohne Angabe hielte er das Kit für fertig bis auf „die Leser“. Punkt 8 des Gebiets ist damit nicht erfüllt.
- **Vorschlag:** Zeile für 17 mit Reviewstand ergänzen, die vier P1 nennen und nach der Behebung auf erledigt setzen.

### KIT-5 · P2 · hält nicht auf: Zeilenumbruch in einem Dateinamen fälscht Abschnitte unter „Nicht lesbar“

- **Stelle:** scripts/project-kit/run.ts (unread)
- **Grund:** Selbst nachgestellt: Eine Datei mit Umbruch im Namen erzeugt eine eigene Überschrift „## Falsch.md …“. Konstruierter Fall, nur Linux und macOS.
- **Vorschlag:** Die Problemliste durch listLine führen und den Fall testen.

### KIT-6 · P2 · hält nicht auf: stand nennt den jüngsten Abgleich als Stand aller Pull Requests

- **Stelle:** scripts/project-kit/pull-requests.ts (lastSync), scripts/project-kit/commands/status.ts
- **Grund:** An diesem Repository sagt `stand` „vom 2026-12-25 09:53 UTC“, während `prs` viele Akten mit Abgleich vom 21.12. zeigt. `prs` nennt das Datum je Zeile, darum hinnehmbar.
- **Vorschlag:** In `stand` die Spanne vom ältesten bis zum jüngsten Abgleich der offenen Akten nennen, auch in --json.

### KIT-7 · P2 · hält nicht auf: Im Windows-Klon mit autocrlf gelten veröffentlichte Workflow-Fassungen als verändert

- **Stelle:** scripts/project-kit/commands/workflows.ts, src/main/workflows/library.ts
- **Grund:** Selbst nachgestellt mit CRLF: Exit 1, „passt nicht zur veröffentlichten Fassung im Namen“, die Fassung fehlt in der Liste. Die App verhält sich laut Review genauso, das Kit nennt den Grund; betroffen sind nur Projekte ohne eol=lf.
- **Vorschlag:** Bei abweichender Prüfsumme mit LF erneut vergleichen, in Kit und App gleich.

### SPUR-3 · P2 · hält nicht auf: Exit 1 von wertstrom:spur bei unlesbarer Board-Datei ist nicht dokumentiert

- **Stelle:** docs/wertstrom/artefakte.md:28-34, .claude/skills/trace-value/SKILL.md, scripts/dev/wertstrom.mjs
- **Grund:** artefakte.md nennt am Commit weiter nur Lücken und fehlende Belege als Grund für Exit 1. Betrifft einen Entwicklungsbefehl; laut Review nennt stderr die Datei.
- **Vorschlag:** Je einen Halbsatz zu unlesbaren Dateien und zum Platzhalter im Beleg ergänzen.

### REL-15 · P2 · hält nicht auf: Der Weg, das Kit heute zu benutzen, steht nur in einer englischen Entwicklerzeile, der Hinweis auf fremden Code nur im ADR

- **Stelle:** docs/howto/entwicklungsbefehle.md:6, docs/adr/0055-projekt-kit-als-datei-im-projekt.md:14
- **Grund:** Bis geteilte-domaene/11 bekommt niemand das Kit über die App. Der Nutzwert von M1 hängt am Kopieren der Vorlage, und das findet ein Kollege ohne Minimap nicht. Hält nicht auf, weil Plan und docs/architecture.md:205 die Grenze nennen und Ticket 11 ein Kriterium für die Dokumentation hat.
- **Vorschlag:** Kurzer Abschnitt unter docs/ mit Kopierweg, einem Beispielaufruf und dem Satz zum fremden Code; Ticket 11 ergänzt ihn später um den Klick.

### REL-16 · P2 · hält nicht auf: Dateiname, Befehle, JSON-Schlüssel und Exit-Codes des Kits stehen nicht unter „Was nicht still brechen darf“

- **Stelle:** docs/breaking-changes.md (kein Eintrag zu .minimap/kit.mjs), src/shared/project-kit/head.ts
- **Grund:** Skripte und Agenten werden sich auf `--json` und die Befehlsnamen stützen. Solange die App die Datei nicht schreibt, bricht nichts, darum kein Halt.
- **Vorschlag:** Mit geteilte-domaene/11 einen Eintrag anlegen: Datei, Marker der ersten Zeile, Befehle, JSON-Schlüssel, Exit-Codes und die Regel zu KIT_VERSION.

### REL-17 · P2 · hält nicht auf: Vier gleiche Zeilen „Minimap nötig für“ unter jeder Antwort

- **Stelle:** scripts/project-kit/run.ts (ALWAYS_NEEDS)
- **Grund:** Auch `version`, `umgebung` oder `agenten` enden mit Sessions, Terminals, Autopilot und Harness, obwohl niemand danach fragte. Das Ticket verlangt die Nennung, nicht den Ort im Text.
- **Vorschlag:** Im Text nur zeigen, was die Antwort betrifft; die volle Liste in `hilfe`, `stand` und unter `needsMinimap` lassen.
- **Frage an den Nutzer:** Soll der Block im Text unter jeder Antwort stehen oder nur dort, wo er die Frage betrifft? Empfehlung: nur dort sowie in `hilfe` und `stand`; `--json` bleibt vollständig.

**Nicht geprüft:**

- Lauf der CI zu diesem Commit
- Verhalten unter Windows und macOS sowie bei Ordnern ohne Leserechte
- Node 20, obwohl der Kopf der Datei Node ab Version 20 zusagt (geprüft sind 22 und 24)
- Ob die Vorlage in der gepackten App liegt: nur die Einträge in electron-builder.yml gelesen, kein Paket gebaut
- SPUR-2 und die P2 4 und 5 aus projekt-kit-leser.md (Schärfe der Tests): nicht erneut nachgestellt
- Die Aufhänger aus KIT-2 und KIT-4 in der laufenden App: nur am Kit gemessen

## UX: nicht frei

Alle 13 Befehle laufen mit Node allein, an der Fixture und an einer Kopie dieses Repositorys; Hilfe, Exitcodes und deutsche Texte sind weitgehend verständlich. Offen und nachgestellt sind aber KIT-1 (falsche Antwort mit Exit 0 bei Konfliktmarkern), KIT-3 (Absturz mit englischem Stacktrace, kein JSON) sowie KIT-2, KIT-4 und zwei Leser-Befunde (Befehle hängen bei kleinen kaputten Dateien ohne Hinweis). Neu sind nur P2: `--help` gilt als Fehler, Optionsfehler kommen auf Englisch, ein Projekt ohne Tickets endet als „Nicht lesbar“, und die Hilfe bricht bei 80 Spalten hässlich um.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf: Jeder Befehl lässt sich allein mit Node im geklonten Projekt nutzen | ja | Bild kit/01-a.txt und 02-b.txt: alle 13 Befehle an der Fixture mit sinnvoller Antwort. repo-*.txt und repo-*.json: Kopie dieses Repositorys, jeder Befehl in 0,2 bis 3 s, jedes --json gültig. 05-rand.txt: Aufruf aus anderem Ordner und mit `\| head` geht. Vitest project-kit und project-kit-abfragen: 42 von 42 grün (06-vitest.txt). |
| 2. Zustände leer, lädt, Fehler, gesperrt | nein | Bild kit/03-kaputt.txt. Leer: Zahlen 0 und Sätze, aber Exit 1 ohne .scratch. Fehler: Latin-1, kaputtes XML, fehlender Kopf und kaputte workflow.json werden mit Grund genannt (Exit 1). Nicht erfüllt bei Konfliktmarkern in einer Akte (Exit 0, falsche Antwort), A1-A9999999999 (Stacktrace) und kleinen kaputten Dateien (8 bis 20 s ohne Hinweis). Gesperrt: Verweise nach draußen nennt der Test „nennt einen Bereich, der aus dem Projekt führt“. |
| 3. Tastatur und Fokus | entfällt | grep nach process.stdin, readline, isTTY in packages/project-kit/kit.mjs.txt ohne Treffer (04-breite.txt, Kopf); scripts/package/project-kit-entry.ts liest nur process.argv. Es gibt keine Eingabe während des Laufs. |
| 4. Schmale Breite | ja | Bild kit/04-breite.txt: Hilfe im Pseudoterminal mit 80 und 40 Spalten. Nichts geht verloren, das Terminal bricht um; die Hilfe liest sich ab 80 Spalten abwärts schlecht (neuer P2). An diesem Repository werden Zeilen mit vielen Blockern 1122 Zeichen lang, Tabellenzeilen von `spur` 8845. |
| 5. Hell und dunkel | entfällt | Keine Farben: 04-breite.txt zählt in der Pseudoterminal-Ausgabe 0 Escape-Zeichen, die Vorlage nutzt weder styleText noch Escape-Folgen. Es gelten die Farben des Terminals. |
| 6. Texte Deutsch und Englisch nach DESIGN.md, nur aus dem Katalog | nein | Sprache nach E246 (zielarchitektur.md:356) nur Deutsch, auch mit LANG=en und MINIMAP_LANGUAGE=en; JSON-Schlüssel englisch (05-rand.txt, Liste der Schlüssel). Der Katalog ist laut Kriterium 3 von Ticket 10 ausgeschlossen, Tests vergleichen Spalten und Stufen mit ihm (project-kit.test.ts:292, project-kit-abfragen.test.ts:282). Verfehlt: run.ts:51 hängt den englischen Node-Text an („Unknown option '--quatsch'. To specify a positional argument …“, 02-b.txt), dazu der englische Stacktrace aus KIT-3. |
| 7. Status auch als Wort | ja | 01-a.txt und 02-b.txt: Status, Spalte, Stufe, „fehlt“, „nicht lesbar“, „veröffentlicht/Entwurf/archiviert“, „unverändert/geändert“ stehen als Wort. „Minimap nötig“ steht in jeder Textantwort. |
| 8. Befehle: Hilfe, Fehlertexte, Exitcodes, Verständlichkeit | nein | Gut: unbekannter Befehl, Bereich, Spalte, Stufe und Ticket enden mit 2 und nennen den Satz samt gültiger Werte (01-a.txt, 02-b.txt). Verfehlt: 03-kaputt.txt, KIT-1 `prs` Exit 0 und `pr 12` „gibt es … nicht“ mit Exit 2, KIT-3 Stacktrace statt Fehlertext und kein JSON mit --json. Dazu `--help` und `-h`: „Der Befehl fehlt.“ mit Exit 2. |

### KIT-1 · P1 · hält auf: Akte mit Konfliktmarkern ergibt eine falsche Antwort mit Exit 0

- **Stelle:** scripts/project-kit/pull-requests.ts (parseRecord), src/shared/pull-request-record.ts
- **Grund:** Am Commit nachgestellt (03-kaputt.txt): `prs` sagt „Kasse am Tisch · ohne Stufe · nur im Projekt, nicht bei GitHub“ mit Exit 0, `stand` zählt die Stufe falsch und nennt ein älteres Abgleichsdatum, `blocker` meldet 0 statt 1 Pull Request, `pr 12` sagt „gibt es nicht“ mit Exit 2. Der Nutzer bekommt keinen Hinweis; Kriterium 1 von geteilte-domaene/17 ist verfehlt.
- **Vorschlag:** YAML-Fehler aus dem Parser mitgeben, die Akte im Kit als `invalid-frontmatter` unter „Nicht lesbar“ nennen und mit 1 enden. Test für prs, pr, stand und blocker, danach das Bündel neu bauen.

### KIT-3 (auch SPUR-1) · P1 · hält auf: Eine Zeile in einem fremden Ticket bringt `spur` mit Stacktrace zum Absturz

- **Stelle:** src/shared/workflow/plan-trace.ts (idsOf), scripts/project-kit/commands/trace.ts
- **Grund:** Nachgestellt mit `**Anforderungen:** A1-A9999999999` in einem Ticket ohne Bezug zum Plan: „RangeError: Invalid array length“ auf Englisch mit Quelltextauszug, Exit 1, auch mit --json kein JSON und kein Name der schuldigen Datei (03-kaputt.txt).
- **Vorschlag:** Spannen wie MAX_RANGE begrenzen, erst nach dem Plan-Link filtern, Test mit und ohne --json. Zusätzlich im Einstieg unerwartete Fehler als deutschen Satz ausgeben, mit --json als `error`.

### KIT-2; projekt-kit-leser 1 und 2 · P1 · hält auf: umgebung, stand, blocker und agenten hängen an rund 800 Byte kaputtem YAML

- **Stelle:** src/shared/environment-file/read.ts, src/shared/pull-request-record.ts, src/shared/agent-profiles/read.ts
- **Grund:** Nachgemessen mit 400 Klammerpaaren auf der geteilten Maschine: `umgebung` 9,3 s und Exit 0 ohne Problem, `stand` 13,4 s, `blocker` 15,8 s, `agenten` 7,9 s (03-kaputt.txt, 07-leser.txt). Kein Lebenszeichen dazwischen; bei `agenten` steht zudem eine englische Node-Warnung („Keys with collection values will be stringified“) vor der Antwort.
- **Vorschlag:** Gemeinsamer Helfer, der Sammlungen als Schlüssel vor toJS ablehnt, für alle drei Leser. Tests mit Zeitgrenze, Bündel neu bauen.

### KIT-4 (auch SPUR-1) · P1 · hält auf: `spur` braucht bei kleinen präparierten Tickets viele Sekunden

- **Stelle:** src/shared/workflow/plan-trace.ts (linkedPlans, prose)
- **Grund:** Nachgemessen: `Plan:` mit 2000-mal `](a` (6 KB) 20,4 s, 80 000-mal `<!--` 9,7 s, beides Exit 0 ohne Hinweis (03-kaputt.txt).
- **Vorschlag:** Link-Ziel eindeutig und begrenzt lesen, Kommentare in einem Durchgang entfernen, Zeittest.

### projekt-kit-leser 3 · P1 · hält auf: `workflows` hängt an kaputtem XML

- **Stelle:** src/shared/workflows/file.ts, src/shared/workflows/bpmn/xml.ts
- **Grund:** 60 KB `<a ` ohne Ende: 8,3 s, dann richtig „ist kein lesbares XML“ (07-leser.txt). Nach dem Leser-Befund wächst das quadratisch bis zur Grenze von 1 MB.
- **Vorschlag:** Beim ersten Fehler abbrechen oder nicht geschlossene Tags vor dem Parser ablehnen, dazu ein Zeittest.

### REL-18 · P2 · hält nicht auf: `--help` und `-h` gelten als falscher Aufruf

- **Stelle:** scripts/project-kit/run.ts (answerOf)
- **Grund:** `--help` und `-h` antworten „Der Befehl fehlt.“ mit Exit 2, `help` und `hilfe board` ebenso als Fehler (01-a.txt). Die Übersicht erscheint trotzdem auf stderr, darum hält es nicht auf. Es ist aber der erste Griff eines Kollegen oder Agenten ohne Minimap.
- **Vorschlag:** `--help`, `-h` und `help` wie `hilfe` behandeln (stdout, Exit 0); ein Aufruf ohne Befehl kann bei 2 bleiben.

### REL-19 · P2 · hält nicht auf: Falsche Optionen werden halb auf Englisch erklärt

- **Stelle:** scripts/project-kit/run.ts:51
- **Grund:** „Falsche Option: Unknown option '--quatsch'. To specify a positional argument starting with a '-' …“ und „Option '--spalte <value>' argument missing“ (02-b.txt, 05-rand.txt), auch in `error` bei --json. Das widerspricht E246. Kein Aufhalter: Der Name der Option steht darin und die deutsche Übersicht folgt.
- **Vorschlag:** Die Fehlercodes von parseArgs auf eigene Sätze abbilden, etwa „Die Option --quatsch gibt es bei board nicht. Aufruf: board …“ und „--spalte braucht einen Wert“.

### REL-20 · P2 · hält nicht auf: Ein Projekt ohne Tickets endet mit Exit 1 und „Nicht lesbar: .scratch fehlt“

- **Stelle:** scripts/project-kit/board.ts (readBoard)
- **Grund:** Ohne .scratch und ohne workflow.json enden stand, board, tickets und blocker mit 1; `ticket a/01` sagt „ist offen: Nicht alles ließ sich lesen“ (03-kaputt.txt). Fehlende Ordner für Akten, Agenten und Workflows gelten dagegen als leer mit Exit 0. Ein Skript hält ein leeres Projekt so für kaputt. Kein Aufhalter: Die Zahlen stimmen und der Grund steht da.
- **Vorschlag:** Fehlt der vorgegebene Basisordner ohne workflow.json, als leer mit einem Satz melden („Tickets gibt es noch nicht“, Exit 0). Nur ein ausdrücklich konfigurierter fehlender Ordner ist ein Problem.

### REL-21 · P2 · hält nicht auf: Die Hilfe bricht bei 80 Spalten mitten im Wort um

- **Stelle:** scripts/project-kit/commands/about.ts (helpText)
- **Grund:** Die Beschreibung beginnt erst in Spalte 56, in 80 Spalten laufen 10 von 13 Zeilen über, bei 40 ist die Zuordnung kaum erkennbar (04-breite.txt). Die Übersicht mit 19 Zeilen folgt zudem auf jeden falschen Aufruf, auch bei --json auf stderr. Es geht nichts verloren, darum kein Aufhalter.
- **Vorschlag:** Beschreibung unter den Aufruf setzen (zwei Zeilen, höchstens 80 Zeichen). Bei falschem Aufruf nur den Aufruf des Befehls und den Hinweis auf `hilfe` nennen.

### REL-22 · P2 · hält nicht auf: Angezeigte Wörter taugen nicht als Filter, unbekannter Status ergibt still 0 Tickets

- **Stelle:** scripts/project-kit/commands/board.ts, pull-requests.ts, tickets.ts
- **Grund:** Die Ausgabe zeigt „Im Bau“ und „Entwicklung“, die Filter nehmen nur `bau` und `in-development` (05-rand.txt). `tickets --status quatsch` endet mit „Tickets (0)“ und Exit 0 (repo-tickets_--status_quatsch.txt). Bei Spalte und Stufe nennt die Fehlermeldung die gültigen Werte, darum kein Aufhalter.
- **Vorschlag:** Bei Spalte und Stufe auch den angezeigten Namen annehmen. Bei --status ohne Treffer die vorkommenden Status nennen.

### REL-23 · P2 · hält nicht auf: Kleine Textfehler: „1 Lücken“ und rohe Zeitstempel

- **Stelle:** scripts/project-kit/commands/trace.ts über den Bericht der Spur; commands/blockers.ts und pull-requests.ts
- **Grund:** `spur` titelt „## 1 Lücken“. Blocker stehen mit „seit 2026-12-21T08:00:00.000Z“, der Abgleich daneben mit „2026-12-22 09:30 UTC“ (02-b.txt).
- **Vorschlag:** Einzahl beachten (zugleich in wertstrom:spur) und den Zeitpunkt der Blocker in dasselbe Format bringen.

### KIT-5 · P2 · hält nicht auf: Zeilenumbruch im Dateinamen täuscht eine Überschrift vor

- **Stelle:** scripts/project-kit/run.ts (Liste „Nicht lesbar“)
- **Grund:** Nachgestellt mit `agenten`: „## Falsch.md heißt nicht wie die Kennung darin“ steht als eigene Überschrift (03-kaputt.txt).
- **Vorschlag:** Die Problemzeilen durch listLine führen und im Test ergänzen.

### KIT-6 · P2 · hält nicht auf: `stand` nennt nur den jüngsten Abgleich

- **Stelle:** scripts/project-kit/pull-requests.ts (lastSync), commands/status.ts
- **Grund:** An diesem Repository steht „vom 2026-12-25 09:53 UTC“, während `prs` viele Akten vom 21.12. zeigt (repo-stand.txt, repo-prs.txt). Die Zahlen je Stufe wirken jünger, als sie sind.
- **Vorschlag:** Die Spanne vom ältesten bis zum jüngsten Abgleich der offenen Akten nennen.

### KIT-7 · P2 · hält nicht auf: Veröffentlichte Workflow-Fassung gilt mit Windows-Zeilenenden als verändert

- **Stelle:** scripts/project-kit/commands/workflows.ts
- **Grund:** Nachgestellt mit CRLF: Die Fassung fehlt in der Liste, Exit 1, „passt nicht zur veröffentlichten Fassung im Namen“ (03-kaputt.txt). Trifft nur Klone mit autocrlf ohne eol=lf, der Grund wird genannt.
- **Vorschlag:** Bei Abweichung mit LF noch einmal vergleichen, im Kit und in der App gleich.

**Nicht geprüft:**

- Windows und macOS (PowerShell, cmd, Umlaute in der Konsole): nur Linux mit Node 24 geprüft
- Ordner ohne Leserechte: Der Container läuft als root
- Vorlesen mit einem Screenreader im Terminal
- Schreiben des Kits durch Minimap auf Klick (geteilte-domaene/11, kommt in M2)
- Gleichheit von `spur` und `npm run wertstrom:spur`: nur über den grünen Test, nicht selbst verglichen
- Änderungen der Leser an den Fenstern der App (geteilte-domaene/12 bis 16) nicht im Fenster angesehen

## Architektur: nicht frei

Der Zuschnitt des Projekt-Kits entspricht der Zielarchitektur: reine Leser in src/shared, ein Bündel, kein neues Sonderrecht, alle 20 gefahrenen Regeltests grün. Es hält trotzdem auf: Die bestätigten P1 aus den Reviews sind an 683a70344 noch da (falsche Antwort mit Exit 0, Absturz ohne JSON, Hänger durch kleine fremde Dateien), und quality:static ist rot, mit einem Befund aus diesem Paket. Außerdem kollidiert der Stand mit dem heutigen origin/main in 23 Dateien, darunter ein Leser, der im Kit steckt.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. L1 bis L4 (Kern ohne Fenster, API, Agent, ein Katalog und ein Tor) | ja | Das Kit liest nur und geht laut Plan ausdrücklich nicht durch Katalog und Tor (.scratch/architecture/specs/zielarchitektur.md:217, E107 Punkt 6). Die neun Merges ändern keine Datei der Gesichter und keinen Katalogeintrag (git diff --name-only <merge>^1 <merge>). |
| 1. L5 bis L7 (Plugin-API, Weg zum Modell, Terminal) | entfällt | Kein Paket-Merge berührt Plugins, Harness oder Terminals (Dateilisten der neun Merges). |
| 1. L8 (Zurückhaltung, ein Schreiber) | ja | Der Test 'lässt das Projekt nach jedem Befehl unverändert' ist grün (tests/unit/scripts/project-kit.test.ts). Unter src/ kommt kit.mjs nur in src/shared/project-kit vor; Minimap führt es nirgends aus (grep). |
| 2. A13: ohne Minimap abfragbar, nur lesend, ohne Kern, Tor und Abhängigkeiten | nein | Mit der Vorlage und der Fixture antworten stand, prs, workflows, agenten, umgebung, blocker und spur mit Exit 0, ohne node_modules. Die Abfrage von Pull Requests, Blockern und Spur ist aber bei beschädigten oder präparierten Dateien falsch, stürzt ab oder hängt (KIT-1 bis KIT-4 nachgestellt). 'Es bringt ein Skript mit' erfüllt erst geteilte-domaene/11 in M2. |
| 3.1 Neuer Eintrag im Fenstervertrag ohne Operation | ja | Kein Paket-Merge ändert src/shared/contract oder src/main/ipc (git diff --name-only je Merge). |
| 3.2 Gesicht ruft Handler am Tor vorbei | ja | Keine Datei der Gesichter berührt. Das Kit ist kein Gesicht des Kerns (zielarchitektur.md:894, 'geht nicht durch Katalog und Tor'). |
| 3.3 Schreibende Operation unter control oder Vertrauen ohne 'nur der Mensch' | ja | Keine Operation hinzugefügt; das Kit hat nur lesende Befehle (scripts/project-kit/commands/). |
| 3.4 Zweiter Schreiber in eine Session | ja | Keine Datei unter src/main/sessions oder src/main/terminal in den Merges; tests/lint/ein-weg-in-die-terminals.test.ts: 13 von 13 grün. |
| 3.5 Lauf zum Modell am Harness vorbei | ja | Kein Prozessstart und keine Verbindung im Kit; es importiert nur fs, path, crypto, util und url (scripts/project-kit/*.ts, scripts/package/project-kit-entry.ts). |
| 3.6 Neues core-Sonderrecht | ja | Kein Paket-Merge ändert tests/lint/core-glieder-erlaubt.ts; core-glieder.test.ts: 37 von 37 grün. |
| 3.7 Einstellung an der Schicht vorbei, Rechte aus .minimap/ | ja | Das Kit liest .minimap/workflow.json mit parseRepoConfig der App (scripts/project-kit/board.ts:59) und schreibt keine Einstellung. Rechte nennt es nur unter 'Minimap nötig' (commands/agents.ts). |
| 3.8 electron außerhalb des Adapters, Fenster statt Umgebung, no-window | ja | Kein Import von electron im Paket; tests/lint/grenzen.test.ts: 61 von 61 grün. |
| 3.9 Neuer Import des Rahmens in einen Fachbereich | ja | Einzige Renderer-Datei ist src/renderer/src/workflows/library.ts; ihr Import zieht nur von write-plan nach board-folders um. |
| 3.10 Neuer Wert in einer festen Liste des Rahmens | ja | Keine Datei unter frame/ oder components/frame berührt (Dateilisten der neun Merges). |
| 3.11 Still geändertes Verhalten oder geänderte expect-Zeile | ja | Entfernte expect-Zeilen gibt es nur in 0d2b0438e; dort zogen die Tests der Lesehelfer nach tests/unit/shared/workflow/board-folders.test.ts. Die fünf Abweichungen der Spur stehen im Kommentar von geteilte-domaene/16. |
| 4. Schichten und Tor | ja | Regeltest richtungen: 46 von 46 grün. fallow architecture --cycles und --boundaries mit beiden Konfigurationen je Exit 0. scripts/project-kit importiert nichts aus src/main. |
| 4b. Statisches Tor quality:static | nein | npm run quality:static endet mit 1: 2 ungenutzte Exporte, 6 Typen, 2 nicht auflösbare Importe, 1 doppelter Export. Aus diesem Paket stammt der doppelte Export parseRecord (scripts/lib/pr-record.mjs und src/shared/pull-request-record.ts). Zyklen, Grenzen und Duplikate sind grün, einzeln gefahren. .github/workflows/schnellpruefung.yml:36 ruft das Tor auf. |
| 5. Ausnahmelisten nicht gewachsen, kein Regeltest abgeschwächt | ja | Das Paket ändert keine Datei unter tests/lint und keine Ausnahme. .fallowrc.jsonc:18 bekommt nur den Programmeinstieg project-kit-entry.ts. Im ganzen Baum wächst core-glieder-erlaubt.ts um die neun Ports, die erweiterungen/63 ausdrücklich verlangt, und verliert zwei Einträge der Kern-Erweiterung Worktrees; der Deckel der Unterdrückungen sinkt von 6 Dateien und 7 Stellen auf 4 und 5. |
| 6. Keine Doppelwege | nein | Board, Überblick, Spur, Workflow-Dateien und Profile haben je einen Leser in src/shared (board-folders.ts, plan-gaps.ts, workflows/file.ts, agent-profiles/read.ts). Akten lesen weiter zwei Parser mit bekannten Abweichungen: scripts/lib/pr-record.mjs und src/shared/pull-request-record.ts. Das ist älter und im Ticket 12 offen genannt; es löst den Befund in Punkt 4b aus. |
| 7. Zusammenspiel mit dem App-Rahmen (#357) | ja | git merge-tree --write-tree HEAD fork/pr-357/stand (931bd6965): Konflikte nur in docs/architecture.md und docs/howto/entwicklungsbefehle.md, beide Textabsätze (Zahl der Regeltests, Zeile kit:build). Beide gehören zur Regel 'je Ticket nur der eigene Absatz' des Bauauftrags. Kein Codekonflikt. |
| 7b. Zusammenspiel mit origin/main (443633fac, #333 gemergt) | nein | git merge-tree --write-tree HEAD origin/main: 23 Dateien im Konflikt, darunter src/shared/workflow/markdown.ts, write-plan.ts, src/main/workflows/library.ts und src/main/workflow/assignment.ts. |
| 8. docs/architecture.md und ADRs sagen, was gebaut ist | nein | Richtig: docs/architecture.md:205 und :340, ADR 0055. Nicht nachgeführt: docs/architecture.md, Ebene 1 ('bringt seine Werkzeuge mit … prüft: niemand'), obwohl Tests es prüfen; docs/wertstrom/artefakte.md:29 und :34 zu Exit 1 und Platzhaltern (SPUR-2, SPUR-3). |
| Regeltests einzeln | ja | npx vitest run --project lint, je Datei grün: richtungen, core-glieder, pfade-im-buendel, feste-texte, ordner-des-hauptprozesses, fixtures-ort, kein-zustand-auf-modulebene, workflow-ohne-inbox, grenzen, luecken-der-regeln, unterdrueckungen, marken-an-raendern, ergebnisformen, konfigurationsordner, adr-nummern, doc-kommentare, entscheidungen, interaktionen-eigenstaendig, ein-weg-in-die-terminals, plugin-removal-list. Dazu 107 Unit-Tests des Pakets in 9 Dateien und ESLint über die Paketordner, Exit 0. |

### KIT-1 · P1 · hält auf: Akte mit kaputtem YAML ergibt eine falsche Antwort mit Exit 0

- **Stelle:** scripts/project-kit/pull-requests.ts (readPullRequests), src/shared/pull-request-record.ts (parseRecord, logLevel silent)
- **Grund:** An 683a70344 nachgestellt: Mit Konfliktmarkern um stage endet prs mit Exit 0 und leeren problems, zeigt die Akte 'ohne Stufe … nicht bei GitHub'; blocker meldet 0 statt 1 Pull Request; pr 12 endet mit 2. Das verfehlt Kriterium 1 von geteilte-domaene/17 und A13 (Blocker, Stufe).
- **Vorschlag:** parseRecord gibt zurück, dass das YAML Fehler hatte; das Kit meldet die Akte als invalid-frontmatter. Test mit Konfliktmarkern für prs, pr, stand und blocker, danach das Bündel neu bauen.

### KIT-3 / SPUR-1 · P1 · hält auf: Eine kurze Ticketzeile bringt spur für jeden Plan zum Absturz

- **Stelle:** src/shared/workflow/plan-trace.ts (idsOf); scripts/project-kit/commands/trace.ts
- **Grund:** Nachgestellt: '**Anforderungen:** A1-A9999999999' in einem Ticket ohne Bezug zum Plan führt zu RangeError mit Exit 1 und ohne JSON. Das verfehlt Kriterium 1 und die Regel 'Ergebnis statt Ausnahme'. Dieselbe Funktion ruft src/main/workflow/feature-plans.ts im Hauptprozess auf.
- **Vorschlag:** Spanne begrenzen wie MAX_RANGE in src/shared/workflow/markdown.ts:105; in trace.ts zuerst nach dem Plan-Link filtern. Test mit dieser Zeile.

### KIT-2; projekt-kit-leser Befunde 1 und 2 · P1 · hält auf: Leser für YAML-Köpfe hängen an einer kleinen Datei

- **Stelle:** src/shared/environment-file/read.ts, src/shared/pull-request-record.ts, src/shared/agent-profiles/read.ts
- **Grund:** Nachgestellt mit rund 800 Byte auf der ausgelasteten Maschine: umgebung 11,9 s, stand 13,8 s, blocker 11,0 s, je Exit 0. Das Kit ist der Weg, fremde Klone zu lesen; dieselben Leser laufen im Hauptprozess der App.
- **Vorschlag:** Ein gemeinsamer Helfer lehnt Sammlungen als Schlüssel vor toJS ab und begrenzt den Kopf, für alle drei Leser. Tests mit Zeitgrenze.

### KIT-4 / SPUR-1 · P1 · hält auf: spur läuft bei präparierten Tickets überlinear

- **Stelle:** src/shared/workflow/plan-trace.ts (linkedPlans, prose)
- **Grund:** Nachgestellt: eine Plan-Zeile mit 2.000-mal '](a' (6 KB) in einem fremden Ticket: spur braucht 17,1 s, stand 0,1 s.
- **Vorschlag:** Ziel mit eindeutigem Ausdruck lesen, Kommentare in einem Durchgang mit indexOf entfernen, Test mit wachsender Eingabe.

### projekt-kit-leser Befund 3 (geteilte-domaene/14; Datei aus Commit 2405f6f03) · P1 · hält auf: Kaputtes XML blockiert workflows und die Bibliothek der App

- **Stelle:** src/shared/workflows/file.ts über readBpmn in src/shared/workflows/bpmn/xml.ts
- **Grund:** Nachgestellt: '<a>' und 20.000-mal '<b' (40 KB) brauchen 8,7 s; erlaubt ist 1 MB bei quadratischem Aufwand.
- **Vorschlag:** Beim ersten Fehler abbrechen (werfender errorHandler) und unbekannte '<!…'- und offene '<?…'-Formen vor dem Parser ablehnen.

### STATIK-1 · P1 · hält auf: quality:static ist rot, ein Befund stammt aus diesem Paket

- **Stelle:** src/shared/pull-request-record.ts und scripts/lib/pr-record.mjs (parseRecord); dazu src/main/agents, src/shared/agents, src/shared/contract/minimap-agents.ts, src/main/ports/agent-chats.ts, tests/node-core/register.mjs:10-11
- **Grund:** Selbst gefahren, Exit 1 mit 11 Befunden. Zwei davon (nicht auflösbare Importe in register.mjs) stehen nicht in STATIK-1 und kommen aus der Nacharbeit zu agenten-zugriff/37. Das Tor läuft in der CI in schnellpruefung.yml:36; so wird der Commit nicht grün.
- **Vorschlag:** parseRecord auf einer Seite umbenennen oder das Skript auf den Parser der App umstellen; die Exporte der Agenten entfernen; in register.mjs Adressen verwenden, die fallow nicht als Dateien liest. Keine Ausnahme in .fallowrc.jsonc.

### REL-24 · P1 · hält auf: Der Stand kollidiert mit dem heutigen main, auch in einem Leser des Kits

- **Stelle:** src/shared/workflow/markdown.ts, src/shared/workflow/write-plan.ts, src/main/workflows/library.ts, src/main/workflow/assignment.ts und 19 weitere; packages/project-kit/kit.mjs.txt
- **Grund:** #333 liegt inzwischen in main (443633fac); der Baubericht führt es noch als offen. merge-tree zeigt 23 Dateien im Konflikt. Bei einem Konflikt startet GitHub laut Bauauftrag (Schritt 7) keinen Lauf. Main bringt drei Fallen: hasMark in markdown.ts enthält wieder das quadratische Ersetzen, das KIT-N1 behoben hat; write-plan.ts trägt wieder eigene Kopien von ticketTarget und isFolderName, also einen Doppelweg zu board-folders.ts; library.ts bekommt in summary das Feld trigger, das in workflowSummary fehlt. Diese Freigabe trägt darum nicht für den Commit nach dem Merge.
- **Vorschlag:** main mergen: hasMark mit verankertem Ausdruck, die Helfer nur in board-folders.ts, trigger in workflowSummary aufnehmen. Danach npm run kit:build, Tests des Kits und der Regeln wiederholen und den neuen Commit nachprüfen.

### KIT-7 · P2 · hält nicht auf: Im Windows-Klon mit autocrlf gilt jede veröffentlichte Fassung als verändert

- **Stelle:** scripts/project-kit/commands/workflows.ts (createHash über file.text)
- **Grund:** Mit einer CRLF-Kopie nachgestellt: 'passt nicht zur veröffentlichten Fassung im Namen'. Die App rechnet genauso, und das Kit nennt einen Grund; darum kein Halt.
- **Vorschlag:** Bei falscher Prüfsumme mit LF erneut vergleichen, an einer Stelle in src/shared/workflows/file.ts für Kit und App.

### KIT-5 · P2 · hält nicht auf: Zeilenumbruch im Dateinamen fälscht Abschnitte unter 'Nicht lesbar'

- **Stelle:** scripts/project-kit/run.ts (unread)
- **Grund:** Am Code offen: Die Problemliste läuft nicht durch listLine. Nur Linux und macOS, konstruierter Name.
- **Vorschlag:** listLine verwenden und einen Testfall ergänzen.

### KIT-6 · P2 · hält nicht auf: stand nennt den jüngsten Abgleich als letzten für alle Akten

- **Stelle:** scripts/project-kit/pull-requests.ts (lastSync)
- **Grund:** Am Code offen: Es nimmt das Maximum. Kein Kriterium verlangt mehr; prs nennt das Datum je Zeile.
- **Vorschlag:** Die Spanne nennen und in --json den ältesten Zeitpunkt mitgeben.

### projekt-kit-leser Befunde 4 und 5 · P2 · hält nicht auf: Der Vergleich der Akten-Parser lässt claim und blockers aus, fehlende Pflichtfelder sind nicht genannt

- **Stelle:** tests/unit/scripts/pr-record-app.test.ts (differences)
- **Grund:** Am Code offen: claim ist ausgefiltert. Das Kit nutzt gerade diese Felder; an den vorhandenen Akten fehlt aber keine Abweichung.
- **Vorschlag:** claim und blockers vergleichen, je eine Fixture ergänzen.

### SPUR-2 · P2 · hält nicht auf: Der Test 'wie das Board' vergleicht den Parser mit sich selbst

- **Stelle:** tests/unit/scripts/wertstrom-command.test.ts:31-54; docs/wertstrom/artefakte.md:34
- **Grund:** Offen: Beide Seiten rufen denselben Leser, der Befehl selbst läuft in diesem Test nicht. Das Kriterium ist über den Kommentar im Ticket gedeckt.
- **Vorschlag:** Über das Ergebnis des Befehls vergleichen; die Ausnahme für Platzhalter in artefakte.md nennen.
- **Frage an den Nutzer:** Soll das Board einen Beleg mit stehen gebliebenem Platzhalter auch nicht zählen? Empfehlung: ja, damit überall eine Regel gilt.

### SPUR-3 · P2 · hält nicht auf: Exit 1 bei unlesbaren Dateien steht nicht in Doku und Skill

- **Stelle:** docs/wertstrom/artefakte.md:29; .claude/skills/trace-value/SKILL.md; scripts/dev/wertstrom.mjs:2
- **Grund:** Offen: Beschrieben ist Exit 1 nur bei einer Lücke. stderr nennt die Datei, darum kein Halt.
- **Vorschlag:** Einen Satz je Stelle ergänzen.

### REL-25 · P2 · hält nicht auf: Zielarchitektur sagt zum Projekt-Kit weiter 'prüft: niemand'

- **Stelle:** docs/architecture.md, Ebene 1, letzter Punkt der Liste
- **Grund:** Inzwischen prüfen tests/unit/scripts/project-kit.test.ts und project-kit-abfragen.test.ts die Vorlage. Der Tabelleneintrag in Zeile 205 stimmt, darum irreführt es nicht.
- **Vorschlag:** 'prüft: Tests des Kits; ins Projekt kommt es mit geteilte-domaene/11' eintragen.

**Nicht geprüft:**

- Typprüfung (tsc) an 683a70344 nicht selbst gefahren; die Review-Sitzung meldet sie auf 1780e4b0a grün.
- quality:change und fallow health (Komplexität, CRAP) nicht gefahren.
- Windows und macOS sowie das Kit in der gepackten App: nur electron-builder.yml gelesen.
- Der gemergte Stand mit origin/main und mit #357 wurde nur mit merge-tree berechnet, nicht gebaut oder getestet.
- Die übrigen Regeltests unter tests/lint und die ganze Testsuite.
- Andere M1-Pakete nur auf Berührung mit diesem Paket, nicht inhaltlich.
- Hinweis: Die Läufe von fallow können den git-ignorierten Ordner .fallow/ im Worktree release-umbau angelegt oder erneuert haben; verfolgte Dateien sind unverändert.
