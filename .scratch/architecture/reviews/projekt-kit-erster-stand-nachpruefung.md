# Nachprüfung: Projekt ohne Minimap abfragen (geteilte-domaene/15, 10)

Nachgeprüft am 25. Dezember 2026 durch die Review-Sitzung auf `6de7ca68a` (Behebung `c831562c4`, Vorlage `923ab6c36`). Zu den Befunden in `projekt-kit-erster-stand.md` auf `pr-369/stand`.

**Der P1 (Befund 1) ist weg.** Nachgestellt mit der eingecheckten Vorlage, je mit und ohne `--json`: Unlesbares endet mit Exit 1 und nennt den Grund, auch in Fällen, die der Befund nicht nannte (Verweis als `issues/`, toter Verweis, fehlender Basisordner, Ticket ohne UTF-8). Ein wirklich falscher Aufruf endet weiter mit Exit 2.

| Befund | Stand |
| --- | --- |
| 2, 3, 5, 6 | behoben |
| 4 | **nicht behoben:** Ticket geteilte-domaene/17 hat weiter kein Kriterium für Pull Requests in `stand` und `blocker` |
| 7 | behoben: 990 000 Klammern in 94 ms, 247 500 Zaunzeilen in 679 ms; altes und neues Ergebnis gleich über 3159 Dateien und 300 000 Zufallstexte |

## KIT-N1. P2 · Eine weitere quadratische Stelle in featureInfo

**Stelle:** src/shared/workflow/markdown.ts, `featureInfo`: `rawAutopilot.replace(/[ \t]+#.*$/, '')`

**Befund:** Älter als das Paket (always-on-agents/20), gleiche Folge wie Befund 7: `autopilot: a`, viele Leerzeichen und `x` im Kopf einer spec.md. `stand` braucht bei 50 000 Leerzeichen 1,3 s, bei 100 000 5,0 s, bei 200 000 21,3 s.

**Vorschlag:** Die erste Stelle mit `/[ \t]#/` suchen, dort abschneiden, `trimEnd`. Den Zeittest um eine spec.md erweitern.

**Nicht geprüft:** Ordner ohne Leserechte (der Container läuft als root), Windows und macOS.

## Nachprüfung Kit-Leser 3, 25. Dezember 2026

`7d74bc265`, geprüft und gegengeprüft. **Weg, darf gemergt werden.** Alle gemeldeten Formen enden in Millisekunden. In 4,39 Millionen angenommenen Zufallseingaben sahen Vorprüfung und Parser denselben Baum, und keine gezielte Form bis knapp 1 Million Zeichen wächst quadratisch. Alle 30 BPMN-Dateien im Repository ergeben dasselbe wie vorher, 237 Tests sind grün, eine abgelehnte Datei wird nach dem Code nie überschrieben. Keine `expect`-Zeile geändert. Nicht geprüft: echte Exporte aus bpmn.io oder Camunda.

- **KIT-8 (P2, älter).** Tiefe Ketten von Namensräumen kosten bei 1 Million Zeichen rund 4 s. Mit 499 statt 5000 erlaubten Ebenen sind es 0,55 s (`src/shared/workflows/bpmn/xml.ts`, `foreign`).
- **KIT-9 (P2).** Ein loses `&` im Text einer Bedingung (`a && b`) macht eine bisher gelesene Datei zu Recht unlesbar. Die App sagt aber nur „keine unterstützte BPMN-Definition“, das Kit „kein lesbares XML“. Vorschlag: eigener Text für `xml` in de und en (`src/renderer/src/workflows/library.ts:143`).
- **KIT-10 (P2, älter).** U+2028 und U+0085 in Namen und Einstellungen werden beim Speichern still zu Leerzeichen (`write.ts`, `escapeXml`).

## Nachprüfung REL-16, REL-18 bis 23 auf `67f1d772b`, 25. Dezember 2026

Prüfer und Gegenprüfer, Kit als Prozess in Wegwerfprojekten. **Alle sieben weg, kein P0 oder P1.** Der Branch enthält `5eb078a25` (kit-akte, noch in Prüfung); Merge erst mit jenem Urteil. Konflikt nur in der Kopfzeile von `kit.mjs.txt`: Kit neu bauen, Vergleichstest laufen lassen.

- **Neue Exit-Codes** decken die Tickets 10 und 17. Weiter Exit 1: `.scratch` ohne Leserecht, als Datei oder als Verweis ins Leere, kaputte `workflow.json`, `spur --streng` ohne Tickets. In CI, Hooks und Einstellungen wertet niemand die Codes aus.
- Eine bestehende `expect`-Zeile geändert (Zeitpunkt in lesbarer Form), gleich streng. Der letzte Commit `67f1d772b` stimmt bis auf KIT-12.
- Nicht geprüft: Windows, macOS, Node 20.

**KIT-11 (P2).** Nennt `ENVIRONMENT.md` einen anderen Ticketordner (`backlog: tickets`) und fehlt `.scratch`, sagt das Kit „Tickets gibt es noch nicht“ mit Exit 0, `problems` ist leer; vorher Exit 1. Stelle: `isFresh` in `scripts/project-kit/board.ts`. Vorschlag: `backlog` mitprüfen und dann bei Exit 1 bleiben, den Satz auf „Keine Tickets gefunden: Der Ordner .scratch fehlt“ beschränken, in `LOCAL_COLUMNS` auch den Basisordner nennen.

**KIT-12 (P2).** `docs/breaking-changes.md:307` sagt, ein fehlendes Feld sei in `fields` nur `null`. Für `docs` ist es `{}`, für `setup` `[]`.

## Nachprüfung kit-akte auf `f3f547150`, 25. Dezember 2026

Prüfer und Gegenprüfer; gilt auch für `5eb078a25` (nur Merge und neu gebautes Kit). **Weg sind KIT-1, KIT-5 bis 7, Kit-Leser 4 und 5 und REL-17. Kit-Leser 1, 2 und KIT-2 sind es bis auf eine Form: KIT-13 (P1), darum noch kein Merge.** 1914 echte Köpfe mit sechs Lesern alt gegen neu verglichen: kein Unterschied.

- **KIT-13 (P1, der Rest von Kit-Leser 1, 2 und KIT-2).** Tief verschachtelte Listen mit vielen Leer- oder Kommentarzeilen halten den Hauptprozess an. Akte mit 64.000 Zeichen: 14,2 s, **vor der Behebung 7,9 s**, weil `parseRecord` einen abgelehnten Kopf zweimal liest. Profil 6 s, Notiz mit 130.000 Zeichen 19 s, `DESIGN.md` mit 200.000 41 s. Der Text kommt aus einem fremden Klon. Stelle: `src/shared/yaml-head.ts:103`, `src/shared/pull-request-record.ts:118`. Vorschlag: vor `parseDocument` mit `Lexer` und `Parser.next` die Tiefe begrenzen (etwa 100; gemessen 1 bis 4 ms bis zur Ablehnung bei 500.000 Zeichen) und in `parseRecord` nur einmal lesen. Zwei Kommentare nennen zu kurze Zeiten (`yaml-head.ts:31`, `review-notes.test.ts:129`).
- **KIT-14 (P1, steht so auch auf `main`, hält den Merge nicht auf).** `src/shared/workflow/import/source.ts:72`: 1.400 Zeichen verschachtelte Schlüssel beschäftigen den Import-Worker über 20 s; `open` hat keine Zeitgrenze, und alle Fenster teilen ihn (Letzteres nur gelesen). Vorschlag: `readYamlHead` mit `failsafe` und `ignore: 'warnings'`.
- **KIT-15 (P2, auch auf `main`).** `renameDesignText` (`src/main/studio/design-system-text.ts:73`) braucht bei 500.000 Zeichen mit vielen Schlüsseln 29 s im Hauptprozess und wirft bei tiefer Verschachtelung, statt `invalid-format` zu geben. Vorschlag: das Dokument aus `readYamlHead` nehmen.
- Weitere direkte Aufrufe von `parseDocument`: Die vier übrigen nutzen auf diesem Branch schon `readYamlHead`.

## Nachprüfung von KIT-8 bis 12, 25. Dezember 2026

Ein Prüfer und ein Gegenprüfer auf `283eea90bf145a9c21f660b0ef91800106936a75` (`pr-369/befunde-kit-rest`). **Alle fünf sind weg**, auch die zwei Folgefehler in `e03f3de3d`. Der Branch enthält `befunde-kit-akte`; er wird deshalb **erst mit KIT-13** gemergt.

- **KIT-8:** Bei 1 Million Zeichen höchstens 1,4 s unter Last, vorher 4 bis 10 s. Kein Workflow wird unlesbar: Die 30 Dateien im Repository sind höchstens 5 Ebenen tief, 498 Teilabläufe ineinander gehen. Wird das Speichern abgelehnt, bleiben die alte Datei und der Entwurf erhalten.
- **KIT-10:** Rundreise mit allen Zeilenzeichen richtig, auch ein fremder XML-Leser liest sie. **KIT-11, 12:** wörtlich erfüllt.
- **Bündel:** neu gebaut zeichengleich mit `kit.mjs.txt`.
- Eine `expect`-Zeile hat den gewollten neuen Text aus KIT-11 und ist gleich streng.

**KIT-16 (P2, neu).** Kaputtes JSON in `mm:settings` heißt jetzt „kann das XML nicht lesen“ und rät zu `&amp;`, obwohl das XML stimmt. Stelle: `src/shared/workflows/bpmn/read.ts`, `configuration()`. Vorschlag: den Fehler von `JSON.parse` abfangen und als `unsupported` melden, mit Test.

**KIT-17 (P2, älter, Rest von KIT-9).** Der Import-Dialog sagt bei losem `&` weiter nur „keine unterstützte BPMN-Definition“. Stelle: `src/main/workflows/packages/format.ts`, `decode()`. Vorschlag: den Grund `xml` durchreichen, zusammen mit KIT-16.

Nicht geprüft: Windows, macOS, die Oberfläche in der App, echte Dateien aus bpmn.io oder Camunda.

## Nachprüfung `pr-369/befunde-kit-alles` auf `ed5a44180d2c7902c6929ceb47e983708fc8f431`, 25. Dezember 2026, 15:47 UTC

**Mergebar; vor dem Schnitt muss KIT-22 festgehalten sein.** KIT-13, 14, 16, 17 sind weg, KIT-15 teilweise, KIT-1 bis 12 und REL-16 bis 23 sind im Merge enthalten. Alle Leser enden an ihrer Grenze linear: Akte, Profil, ENVIRONMENT.md und Import unter 0,7 s, DESIGN.md mit 510.000 Zeichen höchstens rund 4 s. 3713 echte Markdown-Dateien ergeben alt und neu dasselbe, bis auf eine gewollte Ablehnung beim Umbenennen. 1037 Tests und 622 Regeltests grün, das Bündel passt zum Quelltext.

- **KIT-15 Rest (jetzt P1, owner improvement, hält den Schnitt nach E279 nicht):** *Regel: Eine fremde Datei darf den Hauptprozess nicht anhalten, auch nicht beim Schreiben.* `renamedDocument` (`src/main/studio/design-system-text.ts`) und `editedYaml` (`src/shared/environment-file/edit.ts`) schreiben das ganze Dokument neu; die Ausgabe wächst mit Tiefe mal Zeilen. DESIGN.md mit 64.000 Zeichen und 500 Ebenen: 9 bis 11 s, mit 750 Ebenen 21 s; `importDesignSystem` schreibt dabei bis zu 126 Mio. Zeichen ohne Größenprüfung, gelesen werden höchstens 512.000 Bytes. ENVIRONMENT.md an der Grenze: 5 bis 12 s, danach verworfen. Steht so auch auf `origin/main`, braucht eine präparierte Datei und einen Klick. Vorschlag: nur den geänderten Schlüssel im Text ersetzen, die Größe vor dem Schreiben prüfen, Zeittest für beide.
- **KIT-22 (P1, owner art-director, nur Dokumente):** *Regel: Abweichung 11, eine geänderte Erwartung eines bestehenden Tests wird nicht still geändert.* `tests/unit/shared/workflows/bpmn/exchange.test.ts` auf `origin/main` Zeile 114 erwartet `{ reason: 'xml' }`, jetzt `{ reason: 'unsupported' }` (Commit 14a9b9429, KIT-16). Richtig und gleich streng, aber nirgends festgehalten. Es fehlt der Eintrag im Baubericht mit altem Wert, neuem Wert und Grund, dem Nutzer genannt.
- **KIT-21 (P2, owner improvement):** Seit KIT-17 rät der Import bei BPMN über 1 Mio. Zeichen und bei DOCTYPE zu `&amp;`. Vorschlag: in `decode` die Länge prüfen und `too-large` geben.
- **KIT-20 (P2):** hinnehmbar. Die Datei bleibt unverändert, und die Oberfläche nennt die Zahl der nicht lesbaren Datensätze.
- **KIT-19:** kein Befund mehr; die gemeldeten 7,8 s ließen sich mit 24 Formen nicht erreichen (höchstens 3,3 s, linear).

## Weitere Schreiber mit demselben Mangel wie KIT-15, 25. Dezember 2026 (gemeldet von Improvement)

*Regel: Eine fremde Datei darf den Hauptprozess nicht anhalten, auch nicht beim Schreiben.* Alle stehen so auch auf `origin/main` und halten nach E279 keinen Schnitt auf. Owner improvement, eine gemeinsame Behebung mit KIT-15.

- **KIT-23 (P1):** `src/main/studio/note-file.ts`, `patchNoteText`. Selbst nachgestellt mit einer Fixture und 500 Ebenen, das Lesen nimmt die Datei an: 13.330 Zeichen 2,5 s, 31.330 5,3 s, 61.330 9,6 s, danach `invalid-fields`. Improvement maß bei 422.702 Zeichen 151 s.
- **KIT-24 (P1):** `src/main/agent-inbox/thread-writer.ts`, `updateThreadMetadata`. `threadSchema` ist ein `v.object` und lässt fremde Schlüssel zu: `readThread` liest ein Gespräch mit 55.213 Zeichen dieser Form, das Schreiben des Titels dauert 8,3 s. `fits` prüft erst danach.
- **KIT-25 (P2):** `src/main/pull-requests/records.ts`, `writeRecord`, 1,4 s bei 57.601 Zeichen nach Improvement; nicht selbst gemessen. Ob der Wurf bei 1000 Ebenen erreichbar ist, muss die Behebung klären: Der Leser lehnt so tiefe Köpfe vorher ab.

**KIT-18, geänderte Erwartung:** `tests/unit/scripts/pr-record-app.test.ts` und `abweichend-anker.md` gibt es auf `origin/main` nicht, beide kamen mit geteilte-domaene/12 (029b5f15b). Abweichung 11 trifft also nicht die Testzeile, wohl aber das Verhalten: Das Skript auf main liest YAML-Verweise. Kein Kriterium verlangt das; Kriterium 3 von geteilte-domaene/12 verlangt, dass jede Abweichung genannt ist.

## Nachprüfung `pr-369/befunde-komplex-kit` auf `e4893ef474c78fd8b0db5dffa3b86f917ea6ee23`

Umfang: `git diff 1db700e7e e4893ef47`. Ein Prüfer, ein Gegenprüfer. **Hält wegen KIT-26 (P0).**

- **QUALITAET-2 (Teil Kit) weg:** keine der fünf Funktionen über der Schwelle, keine Schwelle oder Ausnahme geändert. 1.444 Aufrufe des Kits alt gegen neu gleich bis auf den mit KIT-20 gewollten Grund; Bündel bytegleich.
- **KIT-19 weg:** Beim zweiten Dokument ist sofort Schluss. **KIT-21 weg:** `too-large` statt eines falschen Rats, kaputte kleine Dateien heißen weiter `xml`.
- YAML-Leser: 172.000 Zufallsköpfe in allen Betriebsarten; für alle, die das Dokument zurückschreiben, gleich. Keine `expect`-Zeile geändert, 622 Regeltests grün.

| ID | Stufe | Owner | Verletzte Regel | Beleg | Vorschlag |
| --- | --- | --- | --- | --- | --- |
| KIT-26 | P0 | improvement, hält M1 | Was der Leser nicht ganz versteht, überschreibt kein Schreiber | 56b29198e (KIT-20), `isDirective` in `src/shared/yaml-head.ts`. Akte, deren Kopf auf `}`, `notiz: > %5`, `eigen: bleibt` endet: vorher abgelehnt und unberührt, jetzt gelesen; eine geänderte Stufe speichert mit Erfolg, `notiz` und `eigen` sind weg. Zweimal unabhängig nachgestellt | 56b29198e zurücknehmen. KIT-20 war hinnehmbar |
| KIT-27 | P0, schon in `main` | improvement, nach E279 kein Halt | dieselbe | Dieselbe Akte ohne `%5` verliert die Felder auch auf `origin/main`: `persist` (`src/main/pull-requests/files.ts:114`) wertet `faultyYaml` nicht aus. Selten: Die Akte muss fehlerhaftes YAML enthalten | eigenes Ticket. Bei `faultyYaml` nicht schreiben; vorher klären, ob Akten mit doppeltem Schlüssel, heute speicherbar, dann gesperrt sein sollen |

**KIT-22 weg:** Der Baubericht (6cc51fc2f) nennt die geänderte Erwartung mit altem Wert, neuem Wert und Grund, ebenso die zu REL-49.

**KIT-26 weg auf `64f70a7b236ce3c388752f2896567542b8195c8a`, mergebar** (enthält `pr-369/stand` d26c234ad). 56b29198e ist genau zurückgenommen, ein neuer Test hält über das echte `scan` und `persist` fest, dass die Datei zeichengleich bleibt. Kit neu gebaut bytegleich, 625 Regeltests, 113 Tests der Bereiche und die Typprüfung der E2E grün; in den geänderten Dateien keine Funktion über der Schwelle. KIT-20 ist wieder offen (P2, hingenommen). KIT-27 kommt als eigener Branch.

**KIT-28 (P2, owner improvement, auch auf `main` seit #284, kein Halt), nachgestellt:** *Regel: Eine fremde Datei darf den Hauptprozess nicht anhalten, auch nicht beim Schreiben.* `editedSection` in `src/shared/releases/edit.ts:104`. Ist der ganze Kopf eingerückt, schreibt `sectionOf` ihn komplett neu. Gefalteter Text (`x: >`), in dem hinter vielen Leerraumzeilen eine tiefer eingerückte Zeile folgt, wächst dabei quadratisch: 60.000 Zeichen 0,7 s, 120.000 2,7 s, 240.000 11,1 s, geschrieben mit Erfolg. Tiefe Verschachtelung ist harmlos (höchstens 0,27 s). Behebung gemeinsam mit KIT-15, 23 und 24.
