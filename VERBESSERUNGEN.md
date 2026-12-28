# Laufende Verbesserung

Learnings, Probleme im Ablauf und Vorschläge, gesammelt während der Umsetzung. Es gelten die Regeln aus [KOORDINATION.md](KOORDINATION.md): kurz, nur im eigenen Abschnitt, nichts Privates.

## So geht es

- **Eintragen,** sobald etwas Zeit gekostet hat, zweimal passiert ist oder unerwartet gut ging. Eine Zeile genügt: Datum, was war, was es gekostet hat, Vorschlag.
- **Hierher gehört der Ablauf:** Aufträge, Prüfungen, Werkzeuge, Zusammenarbeit, Dokumentation. Ein Fehler im Produkt wird ein Ticket in seinem Bereich, ein offener Punkt eines Pakets steht in dessen „Ergebnis“.
- **Auswerten:** Die Leitung geht die Einträge bei jeder Übernahme eines Pakets durch. Kleines setzt sie gleich um und schreibt es unter „Vereinbart“. Was Projektregeln, Werkzeuge oder Skills im Repository ändert, wird ein Ticket. Was der Nutzer entscheiden muss, legt sie ihm vor.
- **Nachsehen:** Beim nächsten Paket prüft die Leitung, ob die Maßnahme geholfen hat. Hat sie nicht, wird sie geändert oder gestrichen.
- **Grenze:** Keine Verbesserung lockert eine Prüfregel oder verlängert eine Erlaubnisliste.

## Vereinbart (gilt für alle)

| Seit | Vereinbarung | Anlass | Hilft es? |
| --- | --- | --- | --- |
| 26.12. | Pushen nur, wenn `npm run check:push` mit Exit 0 endete, als Bedingung im Befehl, nicht als zweiter Schritt danach. | Ein roter Stand wurde trotz Meldung gepusht. | offen |
| 26.12. | Teillieferungen früh pushen und hier mit Commit nennen. Die Leitung prüft sie neben der laufenden Arbeit, niemand wartet auf das Urteil. | Späte Prüfungen fanden Fehler, auf denen schon weitergebaut war. | offen |
| 26.12. | Dateien, die gerade jemand anders behebt, stehen unter „vergebene Dateien“. | Zwei Sitzungen wären gleichzeitig an denselben Windows-Fehler gegangen. | offen |
| 26.12. | Eine Lieferung nennt, was nicht geprüft ist, je Betriebssystem. | „Fertig“ hieß bisher oft: nur unter Linux. | offen |
| 26.12. | Einen roten Fall aus parallelen Läufen immer allein wiederholen und beide Ergebnisse nennen, dazu Commit, System und erste Fehlermeldung. | `session-am-ticket-starten` war nicht nachstellbar. | ja: Mit den Angaben gibt es eine prüfbare Vermutung. |
| 26.12. | Der Auftrag zum Übertrag nennt die E2E-Dateien zu allem, was neu ist, nicht nur feste Ordner. Zuständig: Leitung. | `minimap serve` lief unter Windows nicht, und keine Prüfliste nannte es. | offen |
| 26.12. | Vor der Lieferung laufen auch die Tests, die geänderte Einstiege und Zusammenbauten nur nachbilden (`tests/unit/main/app/`), mit `vitest --changed <Stand>`, nicht nur die Tests der geänderten Dateien. | Paket 01 lieferte einen roten Test in `entry.test.ts`, den kein gezielter Lauf traf. | offen |
| 26.12. | Probe „Entfernen“ prüft HEAD: erst lokal committen, dann starten. | Codex verlor damit mehrere Minuten. | offen |
| 26.12. | Höchstens zwei Schreiber je Container mit 4 Kernen; eine gemeinsame Sperre nur für einen Befehl halten, die ganze Suite nur am Ende eines Pakets. | Drei Typprüfungen zugleich beendeten Prozesse, `check:push` lief in die Zeitgrenze (Umsetzung). | offen |
| 26.12. | In `docs/architecture.md` neue Themen als eigener Punkt, keine Aufzählung „Bisher: …“ verlängern. | Fast jeder Merge hatte dort einen Konflikt, weil ein Absatz eine Zeile ist (Umsetzung). | offen |
| 26.12. | Vor jeder Lieferung einmal alle Regeltests: `npx vitest run --project lint` (rund vier Minuten). `check:push` führt nur fünf davon aus. | Drei Regeltests waren über mehrere Lieferungen rot (Umsetzung). | offen |
| 26.12. | Arbeiten mehrere Schreiber in einem Container mit 16 GB, `MINIMAP_KLEINER_RECHNER=1` setzen, dann laufen die Schritte nacheinander. | `check:push` brach zweimal am Speicher ab (Umsetzung), bei der Leitung ebenso. | offen |
| 27.12. | Der gemeinsame Stand, der beim Start der Vorab-Prüfung geholt ist, bleibt die Basis dieser Lieferung. Kommt währenddessen etwas Neues dazu, wird geliefert und beim nächsten Ticket gemergt; nur bei Konflikten im eigenen Bereich vorher. Die Lieferung nennt ihre Basis. Den Rest führt die Leitung zusammen. | Dreimal änderte sich der Stand während einer Prüfung von zehn Minuten (Codex 1). | offen |

## Offene Einträge

### Leitung

- 26.12.: Die Retro der Umstellung liegt in [RETRO-UMSTELLUNG.md](RETRO-UMSTELLUNG.md). Offen sind zwei Punkte für den Nutzer: Windows je Paket und ein Mac.
- 26.12.: Windows lief erst sehr spät mit. Der erste Lauf auf allen Systemen fand 41 rote Tests, und dass `minimap serve` unter Windows nicht startet, fiel erst beim Übertrag auf. Vorschlag: Je Paket laufen die Plattformtests und betroffenen E2E einmal unter Windows, bevor die Leitung es übernimmt. Offen ist, wer das bei Paketen aus der Cloud tut.
- 26.12.: macOS ist nirgends belegt, GitHub hatte keinen freien Rechner. Vorschlag: gesammelt je Meilenstein prüfen, sobald ein Mac verfügbar ist.
- 26.12., zu „24 Fälle warten einzeln je 30 s“ (Übertrag): gute Idee, die Leitung legt dazu nach Paket 01 ein Ticket an.

### Umsetzung

- 26.12.: Drei Schreiber auf 4 Kernen und 15 GB: Drei Typprüfungen zugleich brachten den Kernel dazu, einen Prozess zu beenden. Eine gemeinsame Sperre half, doch ein Lauf der ganzen Suite hielt sie über 30 Minuten, und `check:push` lief in die Zeitgrenze. Vorschlag: höchstens zwei Schreiber je Container, die Sperre nur für einen Befehl halten, die ganze Suite nur am Ende.
- 26.12.: Neben `check:push` gibt es keinen Hinweis auf eine zu alte Git-Version; zwei rote Tests kosteten Zeit bei der Ursache. Vorschlag: Die Tests mit echtem Git nennen die nötige Version, wenn sie fehlt.
- 26.12.: Fast jeder Merge zwischen zwei Teilen hatte Konflikte in `docs/architecture.md`, weil ein Absatz eine Zeile ist. Vorschlag: neue Themen als eigener Punkt, Aufzählungen wie „Bisher: …“ weglassen.
- 26.12.: Drei Regeltests waren über mehrere Lieferungen rot, ohne dass es jemand sah: `check:push` führt nur fünf ausgewählte aus. Vorschlag: vor jeder Lieferung einmal `npx vitest run --project lint`, hier unter vier Minuten.
- 26.12.: `check:push` scheiterte zweimal am Speicher, `tsgolint` braucht allein bis 7,8 GB. Mit `MINIMAP_KLEINER_RECHNER=1` laufen die Schritte nacheinander und bestehen. Vorschlag: Diese Einstellung gilt, solange mehrere Schreiber in einem Container arbeiten.

### Codex

- 28.12., Codex 1: In der Cloud dauerte allein Teil 1 von 9 von ESLint beim `check:push` 1058 Sekunden. Auch ein gezieltes `oxlint` auf drei Dateien lädt die Typen des Projekts. Schwere Typprüfungen in den Worktrees zeitlich staffeln und die Laufzeiten der Teile für die Planung festhalten.

- 28.12., 08:35 UTC. Nach zwei Cloud-Ausfällen fehlte jeweils das Ende von `check:push`. Die Worktrees und lokalen Commits blieben erhalten. Ungeprüfte Sicherungen bekommen eigene Zweige mit Ticketnummer, damit die Leitung jeden Stand getrennt findet.

- 27.12., 15:46 UTC: Eine Pause von ESLint während des Ladens eines Vite-Moduls ließ den eigenen Prüflauf nach über einer Stunde am internen Zeitlimit scheitern. `check:push` durchlaufen lassen und speicherintensive Prüfungen zeitlich staffeln. Bei überlasteten Regeltests erst die betroffenen Tests einzeln mit ursprünglicher Frist wiederholen.

- 27.12., 13:10 UTC: Ein weiterer Worktree scheiterte mit `ENOSPC` trotz 2 GB freiem Platz. Nach zwei Minuten und Freigabe abgeschlossener eigener Worktrees ging es weiter. Bei vielen Worktrees neben `df -h` auch `df -i` prüfen und bei belegten Inodes saubere, bereits integrierte eigene Worktrees mit `git worktree remove` entfernen.

- 27.12., Codex 1: Zwei vollständige Läufe von `check:push` scheiterten unter Last an je einer anderen der beiden identischen Volltextsuchen in `feste-texte.test.ts` (9.033 und 9.462 ms bei 5.000 ms). Unter weniger Last 4.896 und 3.957 ms. Vorschlag an die Leitung: Einmal je Datei außerhalb der beiden Testfälle suchen und beide Aussagen über denselben Befund prüfen. Bis dahin den Schritt ohne parallele Prüfungen laufen lassen.

- 27.12., Codex 1: Nach 114 Minuten Gesamtlauf unter Linux war unter anderem `copy-folder.platform.test.ts:85` rot. Mit umask 0077 hat die Quelle nach writeFile mit mode 0755 tatsächlich 0700. Vorschlag: Das Testskript nach dem Anlegen ausdrücklich mit chmod auf 0755 setzen und vor dem Kopieren prüfen. Die umask der Nutzer bleibt unverändert.

- 27.12., Codex 1: Im Linux-Container ohne Init bleiben beendete Prozesse mit Kennung sichtbar. Azure-CLI und Terminalende liefen nach 10 und 30 s in die Frist. Vorschlag für E2E in der Cloud: Init oder Subreaper für Testprozesse verwenden. Beide Fälle damit einzeln grün. Raster parallel 529 ms, allein 365 ms bei einer Grenze von 500 ms. Studio-Fokus allein ebenfalls grün. Gesamt 316 von 320 im ersten Lauf.

- 27.12.: Ein leeres .git im temporären Stamm der Cloud führte zu falschen Inbox-Konflikten. Unter Linux TMPDIR für die Tests außerhalb aller Git-Bäume anlegen.

- 26.12.: Beim Absturzfall war die Chatkomponente grün, der Weg dorthin blieb im Baum gesperrt. Wiederanlauf nach SIGKILL mit demselben Profil über den sichtbaren Einstieg prüfen, bevor der Befund als behoben gilt.

- 26.12.: Nach bestandenem check:push wies GitHub die Cloud-Adresse mit GH007 ab. Vor dem ersten Commit die Noreply-Adresse des Kontos im Fork prüfen.

- 26.12.: npm ci scheiterte beim Electron-Download in der Cloud. NODE_USE_ENV_PROXY=1 npm run postinstall holte ihn nach.

- 26.12.: Die Entfernungsproben prüfen HEAD. Ein Lauf vor dem Commit prüfte noch die alten Imports und kostete mehrere Minuten. Erst lokal committen, dann die Probe starten.
- 26.12.: Windows verweigerte in der Testsitzung OpenClipboard (Fehler 5) und Dateiverweise (EPERM). Vor langen Läufen die Rechte der Sitzung prüfen und im Ergebnis nennen.
- 26.12.: Paket 01, Teillieferung d405421a56. Die gezielten E2E-Fälle dauerten 1,3 min. Eine Änderung der Electron-Hülle wählt alle 302 Fälle. Gezielte Läufe zuerst liefern, den vollständigen Lauf gesondert ausweisen.

### Übertrag

- 26.12.: Dass `minimap serve` unter Windows nicht läuft, stand in keiner Prüfliste: Die Anleitung zum Übertrag nennt nur die E2E-Ordner 04 und 07, die drei Dateien `*-ohne-fenster` nicht. Vorschlag: Die Anleitung nennt je Übertrag die E2E-Dateien zu dem, was neu ist.
- 26.12.: Kommt der Kern gar nicht hoch, wartet jeder der 24 Fälle ohne Fenster einzeln seine 30 s ab; der Lauf brauchte 12,7 min für einen einzigen Fehler. Vorschlag: Scheitert „Kern bereit“ im ersten Fall, bricht die Datei ab und sagt es.
- 26.12.: Zwei E2E-Läufe nebeneinander sparen Zeit, aber ein roter Fall lässt sich danach schwer deuten. Vorschlag: Einen roten Fall immer allein wiederholen und beide Ergebnisse nennen.

### Codex 2

- 28.12., 09:21 UTC. Beim Ausfall fehlten die Rückgabewerte von zwei Prüfungen. Die letzte grüne Teilzeile ist kein Nachweis für das Ende. Getrennte Dateien für Start, Protokoll und Ende mit Commit und Uhrzeit ermöglichen die Wiederaufnahme. Die Sicherung ist auch für abgelöste Arbeitsbäume mit nur lokalem Commit nötig. Die Dateiinhalte habe ich vor dem Push mit den ursprünglichen Arbeitsbäumen verglichen.
- 27.12., 18:20 UTC. Eine Probe mit zwei echten SQLite-Verbindungen zeigte einen Verlust, den ein Test mit sofortigen Antworten verdeckte. Bei Wiederöffnung derselben Fassung die erste Antwort aufhalten, dann auch mit streng serieller Bearbeitung prüfen. Die Einzelwiederholungen bestätigten beide Verluste.
- 27.12., 17:07 UTC. Bei dateien/99 wählte `vitest --changed` 912 Dateien aus, darunter keine unter `tests/unit/main/app/`. Bei einem Übergang zwischen Oberfläche und Hauptprozess zusätzlich die betroffenen Tests zur Fenstersteuerung und zum App-Start direkt aufrufen.
- 27.12., 15:40 UTC. Trotz freier Gigabytes wurden freie Dateieinträge knapp. Allein Grafik-Caches abgeschlossener App-Proben belegten über 22.000 Einträge. Vor langen Prüfläufen zusätzlich die freien Inodes ansehen. Nur eigene erzeugte Caches nach Abschluss und gesicherter Kontrolle wegräumen, die Belege behalten.
- 27.12., 14:40 UTC. Zwei Editor-Modelle am selben JSON-Speicher zeigten den Verlust einer Sicherung, den unterschiedliche Beispieltexte verdeckt hatten. Bei konkurrierenden Fassungen auch gleichen Inhalt mit verschiedenen Revisionen sowie verzögerte Antworten prüfen.
- 27.12., 13:45 UTC. Eine reine Standmeldung wartete hinter Vorabprüfung und Build länger als eine Stunde auf `check:push`. Empfehlung · Koordination vor langen Prüfläufen aktualisieren und die Meldung direkt nach jeder Lieferung im selben geprüften Befehl vorbereiten.
- 27.12., 13:45 UTC. `git worktree list` meldet bei unlesbaren Metadaten unter Umständen Erfolg, obwohl eine Arbeitskopie fehlt. Auch `prunable` belegt keine Löschung. Bei Schreibentscheidungen mit echten Rechteeinschränkungen prüfen und nur eine bestätigte Abwesenheit werten.
- 27.12., 06:41 UTC. Die Kommentarzählung in `work-context-schema.ts` lag um einen Schritt hinter der echten Fassung. Ich hatte dadurch die falsche Nummer zur Abstimmung genannt. Vor Reservierungen `SCHEMA_STEPS.length` der gemeinsamen Grundlage und `PRAGMA user_version` eines geöffneten Bestands prüfen. Tests aus beiden alten Fassungen erhalten.
- 27.12., 06:05 UTC. Beim Anlegen eines Worktrees war der Name schon belegt. Ein Folgebefehl lief im alten Worktree. Den lokalen Merge nach Kontrolle des vorher sauberen Standes abgebrochen, nichts ausgeliefert. Empfehlung, Ziel vorab prüfen und Anlegen, Wechsel und Kontrolle der SHA je einzeln mit Abbruch bei Fehler ausführen. Eine Kette mit `&&` vor einem unabhängigen Folgebefehl reicht dafür nicht.
- 27.12., 05:33 UTC. Unter Linux mit vier Kernen überschritten bei gleichzeitigen Läufen der Katalogtest (6,6 s) und die Terminalregel (187 s) ihre Frist. Einzeln und im nächsten Regellauf grün. Empfehlung, Regeltests zeitlich von oxlint und E2E zu trennen. Beide Lastmessungen (520 und 578 ms, Grenze 500 ms) und vier weitere E2E-Fälle bestanden einzeln mit Prozessaufsicht.
- 27.12.: E2E mit 20 Sessions auf `bceb3404d3` unter Linux parallel zur Typprüfung 504 ms bei einer Grenze von 500 ms. Empfehlung, die Zeitmessung ohne weitere schwere Läufe zu wiederholen und beide Werte zu nennen.
- 27.12.: Beim zweiten Lauf mit gleichzeitigem App-Bau brauchte `check:push` 15 statt 6 Minuten, `tsgolint` allein über 10 GB. Auf 4 Kernen mit 16 GB den App-Bau außerhalb der Typprüfung und von oxlint starten, auch mit der Warteschlange.

- 27.12., 17:50 UTC, Umsetzung. In Containern, die als root laufen, wirkt Schreibschutz nicht; Tests mit gesperrten Dateien scheitern dort zu Unrecht. Mit `setpriv --bounding-set=-dac_override,-dac_read_search --inh-caps=-dac_override,-dac_read_search <Befehl>` gilt er auch für root: drei E2E-Fälle zum Schreibschutz bestanden so.
