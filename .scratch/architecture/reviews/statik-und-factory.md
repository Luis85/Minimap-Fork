# STATIK-1 (Rest) und Skill factory

Geprüft und gegengeprüft am 25. Dezember 2026 auf `pr-369/stand`, `6e0c2ec4f`. Commits `e1c750d84`, `f093c737e` und die Commits zu `.claude/skills/factory/` bis `6e0c2ec4f`.

**STATIK-1:** Alle gemeldeten Punkte sind weg. `quality:static` ist grün, ohne gelockerte Regel. Nicht geprüft: `quality:change`. Die Behebung bringt aber einen neuen P0 mit.

**Skill factory:** hält wegen drei P1. Sicherheit ohne Befund: kein Port, keine fremden Befehle, fremder Text wird maskiert. Der abgelöste Skill `implement-large-pr` hinterlässt keinen toten Verweis. `pakete-m2.md` widerspricht dem Bauauftrag nicht. Der Skill gehört laut Baubericht zu keinem Ticket des Umbaus; er entstand auf Wunsch des Nutzers.

## STATIK-N1. P0 · Das Skript für die PR-Akten startet nicht mehr

**Stelle:** `.claude/skills/claim-pr/pr-record.mjs:29` und `:56`; Ursache `scripts/lib/pr-record.mjs:361`, umbenannt in `e1c750d84`

**Befund:** `parseRecord` heißt jetzt `parseRecordFile`, dieses Skript importiert weiter den alten Namen. Jeder Aufruf endet mit Exit 1, „does not provide an export named 'parseRecord'“. Nachgestellt von Prüfer, Gegenprüfer und mir. Es schreibt die Akten für `start-pr`, `claim-pr`, `stage-pr`, `release-pr`, `block-pr`, `sync-prs`, `triage-prs`, `continue-pr`, `contribute-to-pr`, `update-pr` und weitere. Die App ist nicht betroffen, vorhandene Akten bleiben unversehrt. Kein Test startet das Skript, und fallow nimmt `.claude/**` aus.

**Vorschlag:** Import und Aufruf umstellen; damit laufen beide Aufrufe wieder (in einer Kopie geprüft). Dazu ein Test, der das Skript wirklich startet: `--fields` und `--new` in einem Temp-Ordner. Danach nach weiteren Verbrauchern der umbenannten Namen in `.claude/` suchen.

## FACTORY-1. P1 · Der Leitstand verschluckt Befunde aus `lauf.json`

**Stelle:** `.claude/skills/factory/leitstand.mjs:96`

**Befund:** Pakete und Fragen liest er auch aus `lauf.json`, Befunde nur aus den Dateien der Fachbereiche. Die echte `lauf.json` führt AGENT-1 (P0) und mehrere P1; die Ausgabe nennt `findings: []` ohne Warnung und das Paket „tueren“ als „geprüft“, trotz REL-26 (P1).

**Vorschlag:** `merged([run, ...files], 'findings')`, dazu ein Test: Ein P1 in `lauf.json` hält das Paket auf „gebaut“.

## FACTORY-2. P1 · Die Knöpfe des Leitstands haben keinen Leser

**Stelle:** `leitstand-control.mjs`, `leitstand-page.mjs`; `SKILL.md`, Abschnitt 5; `run-files.md`

**Befund:** Die Seite verspricht, der Art-Director lese „Alles anhalten“, Antworten und Nachrichten beim nächsten Abgleich. Keine Anleitung des Skills nennt die Datenbank, ihre Pfade oder das Quittieren. Ein Halt des Nutzers kann damit ohne Wirkung bleiben. Auch die neuen Felder (`summary`, `strands` und weitere) fehlen in `run-files.md`.

**Vorschlag:** Abschnitt 5 und `run-files.md` ergänzen: wer liest was, wann, und was jedes Tempo bedeutet.

## FACTORY-3. P1 · Der Skill hebt `check:push` selbst auf

**Stelle:** `.claude/skills/factory/SKILL.md`, Abschnitt 3 und Abschnitt 4 („Two rules of AGENTS.md read differently here“)

**Befund:** `AGENTS.md` verlangt `check:push` vor jedem Push. Der Vorgänger legte die Ausnahme für den `stand`-Branch dem Nutzer vor und wartete auf ein Ja. Der neue Skill setzt sie selbst und weitet sie auf Laufdateien, Reviews und Behebungen aus; „one writer“ deutet er ebenso um. Vor Prüfstand und Pull Request bleibt `check:push` Pflicht.

**Vorschlag:** Beide Abweichungen in „Agree once“ aufnehmen. Eine Änderung an `AGENTS.md` entscheidet der Nutzer.

## P2

| Nr. | Stelle | Befund | Vorschlag |
| --- | --- | --- | --- |
| FACTORY-4 | `leitstand-page.mjs`, `brief()` | Oben „Hakt“, darunter „Gerade nirgends.“, obwohl ein P0 offen ist | offene P0 und P1 einrechnen |
| FACTORY-5 | `leitstand.mjs`, `questionId()` | Zwei Fragen können dieselbe Kennung haben, dann überschreibt eine Antwort die andere | Fachbereich und Hash in die Kennung |
| FACTORY-6 | `leitstand.mjs`, `sameCommit()` | `commit: 123` neben einem Urteil bricht die Seite ab; `commit: 'a'` passt auf jeden Hash mit a | mindestens sieben Hex-Zeichen verlangen, sonst als Problem melden |
| FACTORY-7 | `leitstand.mjs`, `behindMain()` | Fehlt ein Ref, zählt es still als 0 Commits Abstand | Warnung ausgeben |
| FACTORY-8 | `leitstand-page.d.mts:1`, `leitstand-page.mjs:115` | „ohne fremde Quellen“, lädt aber Google Fonts | Link streichen |

## Nachtrag, 25. Dezember 2026, 13:20 UTC

`c3b836332` nimmt die Laufdatei `.scratch/architecture/factory/lauf.json` aus dem Branch und streicht die Kostenangabe aus `SKILL.md`; der Code ist gegenüber `15831455a` gleich. In der Historie bleiben beide: fünf Commits auf `pr-369/stand` (`2c001753d` bis `6e0c2ec4f`) enthalten die Laufdatei mit Adressen der Sitzungen, der Adresse des Leitstands und Verbrauch in USD. Keine Zugangsdaten, keine E-Mail-Adresse; die Adressen öffnen nur für den Nutzer. Der Fork ist öffentlich, die Angaben sind es also schon. Mit einem gewöhnlichen Merge kämen sie auch in die Historie des Hauptprojekts. Ob der Übertrag das vermeiden soll, entscheidet der Nutzer.

## Nachprüfung des Skills factory, 25. Dezember 2026

Branch `pr-369/factory-skill`, `15831455a`; für `c3b836332` gilt dasselbe, der Code ist gleich. **FACTORY-1, 2 und 3 sind weg** (mit der echten `lauf.json` kommen vier Befunde an statt keiner). **Hält wegen FACTORY-9 (P1), neu aus `15831455a` und `e7885d065`.**

### FACTORY-9. P1 · Eine neue Frage mit schon benutzter Kennung verschwindet ohne Hinweis

**Stelle:** `.claude/skills/factory/leitstand.mjs`, `overview()`, Filter mit `once`

**Befund:** Nachgestellt: `lauf.json` führt `{ id: 'dauer', answer: 'ja' }`, der Bau fragt unter `dauer` etwas anderes, das 17 Tickets aufhält. Vorher stand „Braucht dich“ samt Frage da, jetzt „Läuft“, ohne Frage und ohne Warnung. Stellen zwei Fachbereiche verschiedene Fragen unter einer Kennung, bleibt nur die erste. Steht `blocks` nur in der verdeckten Fassung, geht es auch dann verloren, wenn sich alle an die Regeln halten. `run-files.md` verlangt eine neue Kennung bei geänderter Frage, aber nichts meldet einen Verstoß. In den echten Daten ging bisher keine Frage verloren.

**Vorschlag:** Gleiche Kennung mit anderem Text unter „Auffällig“ melden und die Frage zeigen; `blocks` übernehmen; je ein Test. Zusammen mit FACTORY-5.

### Neu, P2

| Nr. | Stelle | Befund | Vorschlag |
| --- | --- | --- | --- |
| FACTORY-10 | `leitstand.mjs`, `merged([run, ...files], 'findings')` | „erledigt“ in `lauf.json` verdeckt einen offenen P0 aus der Datei des Reviews, die kein `state` führt. Folgen nur, wenn das Review denselben Commit frei gemeldet hat. Der Vorrang ist nicht getestet | „erledigt“ aus `lauf.json` nicht gelten lassen, wenn ein Fachbereich die Kennung führt |
| FACTORY-11 | `leitstand.mjs`, `severe()`, `warningsOf()` | Befunde ohne gültige Stufe („p0“, keine) halten nichts mehr auf und werden nicht gemeldet; das Verdikt „hält“ wirkt weiter | unbekannte Stufen melden |
| FACTORY-12 | `departments.md`, gemeinsamer Kopf, Release-Prompt | Die Prompts knüpfen die Ausnahme von `check:push` nicht an das Ja; der Release-Prompt nennt `check:push` nicht | Platzhalter, nur bei Ja zu senden; `check:push` im Release-Prompt nennen |
| FACTORY-13 | `run-files.md`, `SKILL.md` Abschnitt 4 bis 6 | Wie „Alles anhalten“ die Fachbereiche erreicht, steht nirgends; Abschnitt 6 startet angehaltene neu | Weg, Rückmeldung und Ausnahme beschreiben |
| FACTORY-14 | `departments.md`, Merge | Begonnene Tickets bekommen kein `stage: build` mehr und sehen auf dem Board frei aus | der Bau meldet Begonnenes, der Merge-Koordinator setzt es gesammelt |

## Zweite Nachprüfung des Skills factory, 25. Dezember 2026

`0f502fccae9c0a314986ab1bb42741ca599c09bd`, geprüft und gegengeprüft. **Hält wegen FACTORY-15 (P1).** FACTORY-9 ist im gemeldeten Fall weg, FACTORY-10 ist weg, 11 für falsche Stufen als Text, 13 im Kern. Sechs echte Fassungen von `lauf.json` ergeben vorher und nachher dieselben Befunde, Pakete und Zustände; keine offene Frage ging verloren. Falsche Werte in `metrics` brechen die Seite nicht, fremder Text ist maskiert. Eine alte Antwort erscheint nie an einer neuen Frage.

### FACTORY-15. P1 · Bei langen Kennungen verschwindet weiter eine Frage

`.claude/skills/factory/leitstand.mjs`, `questionsOf()` und `questionId()`. Der Zusatz für die zweite Fassung wird an die Kennung gehängt und dann mit ihr auf 60 Zeichen gekürzt. Ab 60 Zeichen (bei drei Fassungen ab 59) fällt er weg, und `byId.set` überschreibt die erste Frage. Nachgestellt mit zwei Fragen ohne `id` und gleichem Anfang: vorher „Braucht dich“, jetzt „Läuft“, nur eine Frage, dazu die falsche Meldung „beide sind zu sehen“. Dasselbe geschieht, wenn eine echte Kennung wie die erzeugte heißt (`d-bau-3`). Fragen ohne `id` mit 70 bis 92 Zeichen standen schon in echten Laufdateien, verloren ging bisher keine.

Vorschlag: nach dem Kürzen einen kurzen Hash des Textes anhängen und nie eine belegte Kennung überschreiben. Das löst FACTORY-16 mit. Je ein Test.

### P2

- **FACTORY-16.** Die Kennung der zweiten Frage hängt an ihrer Position. Kommt eine Frage dazu, steht eine beantwortete wieder unbeantwortet da, und eine andere Antwort kann ihr Dokument überschreiben (verwandt mit FACTORY-5). Dieselbe abweichende Frage aus zwei Fachbereichen steht doppelt da.
- **FACTORY-17.** `SKILL.md:88` lässt die Fachbereiche bei jedem geänderten Tempo anhalten, `run-files.md` nur bei `anhalten`. Das Feld `pace` fehlt in `run-files.md`, `departments.md` sagt nichts zum Halt, und ein angehaltener Fachbereich gilt nach zwei Stunden als „kein neuer Stand“.
- **FACTORY-18.** Bei 390 px und im PDF mit Rand fehlen „Anteil gebaut“ und „Zustand“ der Meilensteine, im Druck auch die Balken. Vorschlag: nur den Anteil ausblenden, die schmale Regel auf `screen` begrenzen, `print-color-adjust: exact`.
- **FACTORY-19.** `blocks: ""` in `lauf.json` verdeckt das `blocks` des Fachbereichs; zwei Fragen ohne `text` gelten als dieselbe; `criteria` ohne `met` ergibt „undefined von 5“; ein P0 ohne `id` verschwindet ohne Meldung (letzteres schon vorher).
- **FACTORY-20.** Sieben von 14 Gegenproben bleiben grün: Übernahme der Antwort, Maskierung in `metrics` und im Titel eines Meilensteins, Spalte „Zustand“.

## Nachprüfung STATIK-N1, 25. Dezember 2026

`153188782`, geprüft und gegengeprüft. **STATIK-N1 (P0) ist weg, darf gemergt werden.** `pr-record.mjs` wurde in allen Betriebsarten als Prozess gestartet (nur mit `--dir` auf einen Probeordner): Ausgaben, Akten und Exit-Codes sind bis auf Zeit und Kennung gleich dem Stand vor `e1c750d84`. Kein weiterer Aufrufer nutzt einen alten Namen. Der neue Test wird ohne die Behebung rot. Keine `expect`-Zeile geändert. Nicht geprüft: Windows, Typen und ESLint.

- **STATIK-N2 (P2).** Der Test läuft am Entwurf nicht, wenn sich nur ein Modul ändert, das ein Skill importiert (`scripts/lib/worktree-plan.mjs`, vier Module in `src/main` über `context.mjs`). Am bereiten Pull Request laufen alle. Vorschlag: die Module im Test nennen, sonst die Grenze im Kopf der Datei festhalten.
- **STATIK-N3 (P2).** Ein eingerücktes `return` auf oberster Ebene eines Ablaufs unter `.claude/workflows/` macht den Test fälschlich rot. Heute trifft es keine Datei.

**Nachprüfung STATIK-N2 und N3:** `6ec3d18d8` (`pr-369/geteilte-domaene-12`), von mir geprüft, nur `skill-skripte.test.ts` geändert: **beide weg, darf gemergt werden.** `vitest related` wählt den Test jetzt für `scripts/lib/worktree-plan.mjs` und `src/main/work-contexts/work-contexts.ts`. Fehlt ein Modul in der Liste, ist er rot (Gegenprobe mit zwei gestrichenen Einträgen: zwei Fälle rot). Ein eingerücktes `return` in einem Ablauf ist erlaubt, außerhalb eines Ablaufs weiter rot. 7 von 7 grün. Die geänderte `expect`-Zeile prüft dieselbe Aussage und zusätzlich die geladenen Module.

## Leitstand als Werkzeug, `f891f12fa7884bd606eb70371cb8f083200e4bd7` (`pr-369/leitstand`), 25. Dezember 2026

Drei Sichten je mit Gegenprüfer. FACTORY-1 bis 20 sind weg, FACTORY-11 nur halb (siehe 25). Die Zahlen stimmen gegen eine unabhängige Nachrechnung, 195 Tests grün, keine Regel gelockert, kein alter Test verloren. **Hält wegen vier P1.** Kein P0.

- **FACTORY-21 (P1): Ein offener P0 verschwindet still bei doppelter Kennung.** `scripts/leitstand/rechnen.ts`, `settled()` (`words.size < 2`), `merged()`. Zwei Einträge K1, beide P0, verschiedene Pakete, einer erledigt: „Läuft“, beide Pakete „geprüft“, `pruefen` meldet nichts. Beide offen: Nur einer bleibt. Dazu schließt ein „erledigt“ ohne Schwere aus der Datei des Bau den P0 des Reviews (für sich P2). Vorschlag: Bei verschiedenen Paketen oder Titeln gilt der offene, und die Kennung wird gemeldet.
- **FACTORY-22 (P1, neu durch diesen Commit): Ein überall erledigter Befund steht wieder offen da.** `findingsOf` löscht den Zustand des eigenen Eintrags, `settled` hält ihn dann für offen. `lauf.json` K1 P0 erledigt, Review K1 P1 erledigt: „Hakt“, und mit dem Befehl nicht mehr zu schließen. Vorschlag: `settled` mit den ursprünglichen Zuständen rufen. Test dafür fehlt.
- **FACTORY-23 (P1): Eine nie beantwortete Frage bleibt ohne Hinweis verborgen** (die als bekannt genannte Grenze). `aendern.ts`, `dropOldAnswer()`; `fragen.ts`, `sameQuestion()`. Steht die alte Antwort nur beim Fachbereich, oder leert man sie beim Umformulieren selbst, bleibt `asks` stehen: „Läuft“, „Wartet auf dich: Nichts“, trotz `--haelt-auf`. Zwei Gegenprüfer stuften verschieden ein (P1 und P2, weil die Doku eine neue Kennung verlangt). Es bleibt P1: Die Folge ist die von FACTORY-9, und `run-files.md:81` sagt das Gegenteil zu. Vorschlag: `pruefen` und die Seite melden eine Frage, die nur über `asks` als beantwortet gilt; `asks` fällt bei jedem geänderten Text.
- **FACTORY-24 (P1): Zehn Funktionen über der CRAP-Schwelle**, `quality:health` scheitert damit am bereiten Pull Request und in `npm run check`. `seite.ts` toHtml (56,3), `antworten.ts` answered und `rechnen.ts` overview (43,1), `aendern.ts` apply und `rechnen.ts` stageOf (37,1), `aendern.ts` move, `dateien.ts` readDepartment, `eintragen.ts` enterCounts (31,6), `scripts/lib/bundled-command.mjs` bundler und `seite-skript.mjs:48` (30, gemessen mit 0 %). Vorschlag: teilen oder im selben Prozess testen. Eine geänderte Messung (`scripts/**/*.ts` in `coverage.include`) gehört vor den Nutzer und hülfe nur acht von zehn.

| P2 | Stelle | Was |
| --- | --- | --- |
| FACTORY-25 | `rechnen.ts`, `holding()` | Rest von 11: Ein Befund mit Titel und Paket, aber ohne Schwere hält nichts auf und wird nicht gemeldet |
| FACTORY-26 | `schema.ts`, `dateien.ts` | Falsch benannte Listen (`fragen`, `finding`) verschwinden ohne Meldung, auch in `lauf.json` |
| FACTORY-27 | `findingsOf`, `addDepartments` | quadratisch: 2 Mio. Zeichen Befunde 25 bis 37 s statt 1 s (neu), Fragen 20 s und mehr (älter) |
| FACTORY-28 | `schema.ts`, `compact` | ab 1,2 Mio. Zeichen kaputter Einträge `RangeError`, die Seite entsteht nicht |
| FACTORY-29 | `zaehlen.ts` | Bei doppelter Nummer geht die Meldung eines Pakets, das nur die Nummer nennt, still verloren; ein Merge mit vollem Namen zählt nicht, wenn die Laufdatei nur eines der Tickets nennt |
| FACTORY-30 | `dateien.ts`, `writeRun` | Ist `lauf.json` ein Symlink, wird er durch eine Kopie ersetzt |
| FACTORY-31 | `seite-stil.ts` | Bei 390 px ragt „1.400 von 3.900“ 27 px aus der Kachel |
| FACTORY-32 | `specs/baubericht.md` | „npm run leitstand -- zeigen“ läuft auf dem Stand nicht, die Laufdatei liegt auf `factory/zielarchitektur/art-director`; Ort dazuschreiben |

Beim Merge gibt es genau einen Konflikt, in `packages/project-kit/kit.mjs.txt`: danach `npm run kit:build`. Nicht geprüft: Typecheck.

## Nachprüfung `pr-369/leitstand` auf `fa59d2a02` und `326faafa779f262b7cfa7c2a14ee56b2ed4e77b1`, 25. Dezember 2026, 15:47 UTC

**Hält wegen FACTORY-33 (P1, Rest von FACTORY-23).** Weg: FACTORY-21, 22, 24 (60.000 Zufallsbelegungen: kein offener P0 oder P1 geht verloren) und 25 bis 32. Echte Laufdateien rechnen alt und neu dasselbe, eingeschleustes HTML bleibt maskiert. `326faafa7` ändert nur `tsconfig.web.json`; alle 14 Testdateien prüft weiter die Node-Konfiguration. 613 Regeltests grün.

- **FACTORY-33 (P1, owner art-director):** *Regel: Eine Antwort gilt nur für den Wortlaut, auf den sie gegeben wurde.* `scripts/leitstand/fragen.ts`, `questionsOf()` nimmt eine geborgte Antwort in `relay` auf. lauf.json führt „Neu?“ mit `asks` „Alt?“, der Bau hat „Alt?“ mit „ja“, ein zweiter Eintrag fragt „Neu?“ ohne Antwort. `pruefen` fordert auf, die Antwort dorthin weiterzugeben; danach meldet es „nichts auffällig“, obwohl der Nutzer „Neu?“ nie beantwortet hat. Geht auch mit nur einem Fachbereich. Vorschlag: Fragt jemand wörtlich den neuen Text ohne Antwort, bleibt die Frage offen; mindestens geborgte Fragen nicht in `relay`. Test dazu.
- **FACTORY-34 (P2, bald):** `befund K1 --paket b …` überschreibt oder schließt einen offenen P0 K1 in Paket a (`aendern.ts`, `findingAt()`). Bei abweichendem Paket neu anlegen oder nachfragen.
- **FACTORY-35 (P2):** Bekommt ein Fachbereich einen Branch, zählen seine Befunde in lauf.json wortlos nicht mehr (`dateien.ts`, `readDepartment()`). Warnen.
- **FACTORY-36 (P2):** Trägt der Bau einen eigenen Titel, bleibt ein vom Review geschlossener Befund offen, und die Meldung nennt den Grund nicht (`befunde.ts`, `conflictOf()`).

## Nachprüfung `pr-369/leitstand` auf `5be3dfe83e969b12d5c0125a065a84a4251b2553`, 25. Dezember 2026

**Mergebar für den Schnitt M1.** FACTORY-33 ist weg: 60.000 Zufallsbelegungen, der alte Stand lässt 3208-mal eine unbeantwortete Frage als beantwortet stehen, der neue nie; die Reihenfolge der Dateien ändert nichts. FACTORY-34 ist weg: Ein anderes Paket legt einen neuen Befund an, der P0 im ersten bleibt offen, ein Aufruf ohne Paket wird bei zwei Treffern abgelehnt. 243 Tests des Leitstands und 617 Regeltests grün, kein Komplexitätsbefund, keine bestehende Erwartung geändert. Die Behebung habe ich allein geprüft (fünf Dateien, zwei Funktionen), ohne zweiten Prüfer. Offen, P2: FACTORY-35, 36.

## Leitstand, Factory-Befehle und Skill-Text (`pr-369/factory-skill-text`), 25. Dezember 2026

Geprüft von zwei Prüfern und einem Gegenprüfer auf `777934b7318d839848a756a012d0357b6ae91851`; `04b2d69434768f77c58127d3440e56370da24337` ändert nur zwei Erwartungen in `evals.json` (strenger, vom Nutzer am 25.12. um 17:47 UTC mit „passt“ angenommen, im Original gelesen). Ziel `stand-m2`. Alle Befunde: owner art-director.

**Hält wegen FACTORY-37 und FACTORY-38 (P1).** FACTORY-35 und 36 sind weg. 662 Tests grün, Komplexität in den Grenzen. E275 bis E281 sind sonst eingehalten, die Maskierung hält, `scripts/factory` pusht, mergt und erzwingt nichts.

- **FACTORY-37 (P1):** *Regel: Kein Schnitt mit offenem P0 oder P1; was sich nicht prüfen lässt, heißt „nicht geprüft“.* `scripts/factory/schnitt.ts:153–160, 180, 192–195`. Ein Paket ohne `commit` und ohne eingetragene `merges` gilt als „Nicht in diesem Commit“, auch wenn sein Ticket gemergt ist. Nachgestellt mit echtem Git: `kasse/05` in `stand`, Paket nur `{started, tickets}`, offener P0, daneben ein freies Paket: „BESTANDEN“, Exit 0. Vorschlag: in den Merges nach den Tickets suchen; ohne Commit und Ticket „nicht geprüft“. Der Test mit dem Paket „spaeter“ schreibt das heutige Verhalten fest.
- **FACTORY-38 (P1):** *Regel: Fehlende neue Daten machen aus einem bekannten Halt kein Grün.* `scripts/leitstand/prognose.ts:174–194`, `kontingent-text.ts` (`shortage`). Wochenkontingent bei 100 %, zurückgesetzt in drei Tagen: Messung von 10:01 ergibt „Hakt“, von 09:59 (über zwei Stunden alt) „Läuft“ und „Gerade nirgends“. Bei leerem Kontingent misst niemand mehr, der Fall ist also wahrscheinlich. Vorschlag: `isEmpty` vor `stale`, nur `expired` hebt „leer“ auf.
- **FACTORY-39 (P2):** *Die vereinbarte Grenze von 85 % der Woche ist sichtbar.* Kein Feld, kein Vergleich; bei 92 % heißt es „Läuft“. Ebenso die Kostengrenzen aus `shared-rules.md`.
- **FACTORY-40 (P2):** *Ein schwerer Befund verschwindet nie still.* Ein P0 mit unlesbarer Kennung fällt weg, die Seite sagt „Läuft“, der Hinweis ist eingeklappt und fehlt im PDF. Vorher stand er offen.
- **FACTORY-41 (P2):** *Grün sagt nicht mehr, als geprüft ist.* `schnitt.ts`, `ruleTests()`: „Regeltests: bestanden“ bei „Entwurf grün“, der nur vier davon fährt.
- **FACTORY-42 (P2):** *Ins Ziel-Repository wird nie gepusht.* `liefern.ts:121–126` übergeht `remote.pushDefault`: Ein Branch von `ziel/main` ergibt den Push-Befehl nach `ziel`. Der Befehl wird nur gedruckt. Kein Test hält die Wahl des Remotes.
- **FACTORY-43 (P2):** *Was sich nicht nachsehen lässt, heißt „nicht geprüft“.* `ci.ts:160–166`: Ein roter voller Lauf, dessen Jobs `gh` nicht liefert, wird vom grünen Entwurf verdeckt.
- **FACTORY-44 (P2):** *Ohne Quelle keine Null.* `prozess-gesundheit.ts:61–63, 118–121` und `openVerdict` in `schnitt.ts`: Fehlt die Datei des Reviews, heißt es „Alter schwerer Befunde: läuft. keine“.
- **FACTORY-45 (P2):** *Eine kaputte Uhrzeit gilt nicht als frisch.* `prozess.ts:100`, `rechnen.ts:122`: Ein `updated` aus der Zukunft macht einen stummen Fachbereich dauerhaft „läuft“.
- **FACTORY-46 (P2):** *Fremde Ausgabe wird linear gelesen.* `ausfuehren.ts:48`, `failedIn`: 40.000 Leerzeilen 1,0 s, 40.000 Leerzeichen in einer FAIL-Zeile 3,3 s.
- **FACTORY-47 (P2):** *Ein Test belegt das Versprechen.* Zwei Rücknahmen bleiben grün: die zweite Prüfung des Arbeitsbaums in `liefern.ts:150` und `esc` in `item()` (`seite.ts:26–28`), durch das Befundtitel und Fragen laufen.
- **FACTORY-48 (P2):** *E279 im vollen Wortlaut.* `start.md:32` lässt weg: „Was der Umbau verursacht oder verschlimmert, hält weiter auf; der Befund belegt das am Stand von `main`.“

Nicht bestätigt: abweichender Ort des Bauberichts (der Bauauftrag geht für dieses Vorhaben vor). Nicht geprüft: Windows, macOS, CRAP mit echter Coverage.

**Zusagen des Nutzers:** Zeichengrenzen je Skill-Datei statt 130 Zeilen und die geänderten Lagen der Evals `same-bundle`, `summary` und `ticket-during-cut` angenommen („ja“, 25.12., 18:13:03 UTC, im Original gelesen). Der Merge wartet nur noch auf FACTORY-37 und 38. Bis dahin belegt `schnitt` nicht, dass kein P0 oder P1 offen ist, auch nicht für M1.

## Nachprüfung auf `2ea36852d91b3f8a026e6c270ad8bdb6c9839174`: hält wegen QUALITAET-5

Prüfer und Gegenprüfer: FACTORY-37 bis 48 sind in den gemeldeten Fällen weg, kein P0 und kein neuer P1. Keine `expect(`-Zeile entfernt oder geändert. Leitstand und Factory: 758 Tests grün. Echter Lauf `schnitt d8695a76` mit den Laufdateien: nicht bestanden, plausibel. Die sieben P2 unten sind nachgestellt, bei FACTORY-54 bis auf den Speicherabbruch.

- **QUALITAET-5 (P1, owner art-director):** *Regel: Jede Funktion über der CRAP-Grenze 30 blockiert „Coverage und fallow“ in der CI eines bereiten Pull Requests.* Gleiche Ursache wie QUALITAET-4: `vitest.config.ts` misst unter `scripts/` nur `.mjs`, bei `.ts` bleibt es auch in der CI bei der Schätzung. Acht neue Funktionen (`quality:change -- --base origin/pr-369/stand`): `leitstand/prozess-zustaende.ts:124` nextRound (zyklomatisch 16), `factory/tickets-im-betreff.ts:76` inText (15), `leitstand/zaehlen.ts:409` (14), `leitstand/prozess-saetze.ts:299` healthSentence (12) und `:164` valuesOf (11), `factory/tickets-im-schnitt.ts:69` meansSame (11), `leitstand/kontingent-lesen.ts:89` records (10), `leitstand/seite.ts:168` department (10). Unter die Grenze kommen sie mit höchstens 9. `quality:static` grün.
- **FACTORY-49 (P2, owner art-director): Geplante Pakete und Pakete ohne Ticket machen „BESTANDEN“ unerreichbar.** scripts/factory/schnitt.ts, doubtOf(), „ohne Commit und ohne Ticket“; .claude/skills/factory/run-files.md, Tabelle „Who writes what“ (Zeile Build) und Beispiel lauf.json. Regel: Ein Tor muss in einem gesunden Lauf erreichbar sein; shared-rules.md, Schritt 6, verlangt „BESTANDEN“, bevor `cut` geschrieben wird. Im echten Lauf stehen 14 Pakete auf „nicht geprüft“, die auch dann bleiben, wenn alle anderen frei sind: noch nicht begonnene (agenten-zugriff-36, fehler-aus-main) und solche ohne eigenes Ticket (factory-skill-text, stand-m2, einordnung-79). Nach run-files.md legt der Art-Director Pakete nur mit `title` und `benefit` an, und Build trägt Tickets erst beim Beginn ein. Für ein geplantes Paket ist also niemand zuständig. *Vorschlag:* Der Art-Director trägt beim Anlegen `tickets` ein. Dazu ein ausdrücklicher Eintrag für Pakete ohne Ticket oder außerhalb des Schnitts. Oder: ein nie begonnenes Paket ohne offenen P0 oder P1 nur als Hinweis nennen.
- **FACTORY-50 (P2, owner art-director): Offener P0 ohne gefundene Spur seines Tickets bleibt „BESTANDEN“, auch bei üblichen Schreibweisen.** scripts/factory/schnitt.ts, byTickets() (letzter Zweig, `passed`); scripts/factory/tickets-im-betreff.ts, JOINING, inText(), wholeName(). Regel: Unwissen heißt „nicht geprüft“. Exit 0 mit offenem P0 bei diesen Betreffzeilen: „kasse/04–06 gemergt“ und „kasse/04-06 gemergt“ (Ticket 05 oder 06), „kasse/04 bis kasse/06 gemergt“ (05), „kasse/04/05 gemergt“, „kasse/04; 05“, „12, 13 und 14“, „Kasse/05“, dazu Squash „Bon drucken (#12)“ und eine bloße Befundkennung „K2 in den Umbau gemergt“. Der offene P0 steht nur im Hinweis „Nicht in diesem Commit“. Abgemildert: In der echten Geschichte fand die Suche alle Tickets der enthaltenen Pakete, weil darunter Commits oder Branches mit Ticketnamen liegen. *Vorschlag:* Hat ein begonnenes Paket ohne Commit einen offenen P0 oder P1 und findet Git keine Spur, „nicht geprüft“ statt „bestanden“. Dazu Strich, „bis“ vor vollem Namen, Schrägstrich und Semikolon als Aufzählung lesen.
- **FACTORY-51 (P2, owner art-director): Paket mit offenem P0 gilt als „nicht im Schnitt“, obwohl ein Merge sein Ticket nennt, wenn dieser nur Markdown ändert.** scripts/factory/tickets-im-schnitt.ts, ticketsIn(), Filter `counting = mentions.filter(({ isText }) => !isText || isDocument)`; docs/howto/factory-befehle.md, Zeile „Pakete“. Regel: Was sich nicht prüfen lässt, heißt „nicht geprüft“. Nachgestellt: Commit „kasse/05 gemergt“ ändert nur docs/a.md, ebenso „kasse/05: Skill“ mit nur .claude/skills/factory/SKILL.md, das Paket hat einen offenen P0. Ergebnis: BESTANDEN, Exit 0. Der Hinweis nennt nur „1 P0 oder P1 offen“, nicht den Merge. Die Anleitung sagt dagegen ohne Einschränkung, das Paket bestehe nicht, wenn ein Betreff mit dem Ticket beginnt. Selten: In der Geschichte von d8695a76 wurden 6 von 1201 Tickets nur mit Markdown gebaut, ohne als Textticket zu gelten (etwa infrastructure/32 und 36). *Vorschlag:* Nur Commits übergehen, die ausschließlich Dateien unter .scratch/ ändern. Sonst wenigstens als „genannt“ zählen, damit ein Paket mit offenem P0 oder P1 „nicht geprüft“ heißt.
- **FACTORY-52 (P2, owner art-director): Die Seite nennt 85 % „vereinbart“, auch wenn niemand eine Grenze vereinbart hat.** scripts/leitstand/kontingent-text.ts, limitSentence(); scripts/leitstand/kontingent-sicht.ts, WEEK_LIMIT und weekLimitOf(). Regel: Die Seite behauptet keine Zustimmung, die nicht eingetragen ist. Ohne `quotaLimit` in lauf.json steht bei 85 %: „Hakt“ und „Die vereinbarte Grenze von 85 % der Woche ist erreicht: Es beginnt nichts Neues, Begonnenes wird fertig.“ Das trifft auch Vorhaben ohne Factory, die docs/howto/leitstand.md ausdrücklich vorsieht. Der laufende Betrieb hat `quotaLimit` eingetragen und ist nicht betroffen. *Vorschlag:* Ohne `quotaLimit` „Die übliche Grenze von 85 % der Woche (Vorgabe, nicht vereinbart)“ schreiben; „vereinbart“ nur bei gesetztem Feld.
- **FACTORY-53 (P2, owner art-director): Abgebrochener Lauf, dessen Jobs sich nicht lesen lassen, wird weiter vom grünen Entwurf verdeckt.** scripts/factory/ci.ts, lastFull(): `if (conclusion === 'cancelled') continue`. Regel: Was sich nicht nachsehen lässt, heißt „nicht geprüft“ (FACTORY-43). Liefert `gh` die Jobs eines abgebrochenen vollen Laufs nicht, ist das Ergebnis „bestanden“ aus dem Entwurf. Mit lesbaren Jobs und rotem Tor wäre es „nicht bestanden“. Auch die Anleitung verspricht für einen nicht nachsehbaren Lauf davor „nicht geprüft“. Der neue Test hält mit `behind({ conclusion: 'cancelled' })` ohne Jobs das heutige Verhalten fest. *Vorschlag:* Nur überspringen, wenn die Jobs lesbar sind und kein fertiges Tor zeigen; unlesbar bleibt „nicht geprüft“.
- **FACTORY-54 (P2, owner art-director): Lesen eines Commits mit langem Wort aus Bindestrichen und Ziffern ist quadratisch und sprengt den Speicher.** scripts/factory/tickets-im-betreff.ts, inWord(): `matchAll(/-(?=\d+(?:-|$))/gu)` mit `slice` je Treffer, dazu `replace(/[.-]+$/u, '')`. Regel aus FACTORY-46: Fremde Ausgabe wird linear gelesen; schnitt liest auch die Commits fremder Pull Requests aus main. Gemessen mit einem Wort aus „-1-1-1…“: 5.000 Zeichen 26 ms, 10.000 63 ms, 20.000 281 ms. Eine Messreihe mit 25.000 bis 100.000 Zeichen endete nach rund 34 s mit „JavaScript heap out of memory“. Ein Wort aus Punkten oder Strichen: 9, 34, 135 ms. Die übrigen neuen Ausdrücke sind linear. *Vorschlag:* Wörter über etwa 200 Zeichen überspringen oder kürzen; so lang ist kein Ticket- oder Branchname.
- **FACTORY-55 (P2, owner art-director): Drei Teile der Behebung sind durch keinen Test gehalten.** scripts/factory/liefern.ts, pushCommand(), `quoted(remote)`; scripts/leitstand/kontingent-eintragen.ts, idIn() und die Ausgabe der Grenze in enterQuota(); scripts/factory/schnitt.ts, otherRuleTests(), `!ci.onlyDocs`; tests/unit/scripts/leitstand/ungesehen.test.ts, letzter Fall. Regel aus FACTORY-47: Ein Test belegt das Versprechen. Diese Rücknahmen bleiben grün: `quoted(remote)` durch `remote` ersetzt, kontingent-eintragen.ts ganz auf den alten Stand gesetzt, `!ci.onlyDocs` entfernt. Der Test „setzt beide Grenzen mit ‚vorhaben‘, weist Unsinn ab und sagt sie beim Eintragen“ ruft nie `kontingent` auf. *Vorschlag:* Je einen Fall ergänzen: Remote mit Leerzeichen und Semikolon, `kontingent` mit gesetzter Grenze und Adresse einer Sitzung mit `?` und `/` am Ende, Dokumentenlauf mit „CI grün“.

Hinweis zu FACTORY-50: Jedes begonnene Paket ohne Spur auf „nicht geprüft“ zu setzen, hielte auch gesunde, noch nicht gemergte Pakete auf; zuerst die Schreibweisen lesen. Zu FACTORY-54: Den Speicherabbruch hat nur der erste Prüfer gemessen.

## Nachprüfung auf `120e823798bd2464cb264284485289dec5adc862`: hält wegen FACTORY-56 und dem Rest von QUALITAET-5

Prüfer und Gegenprüfer: FACTORY-49 bis 55 sind weg, kein P0. 847 Tests zu Leitstand und Factory und 35 zu den Dokumenten grün, `quality:static` grün. Der Prüfer verglich die acht geteilten Funktionen mit Zufallseingaben alt gegen neu: Abweichungen nur bei `inText`, dort wie von FACTORY-50 und 54 verlangt und bei unüblichen Zeichenfolgen. 14 von 15 Rücknahmen machen Tests rot, die 15. beendet den Testlauf ohne Ergebnis. Eine Erwartung ist umgedreht und strenger (abgebrochener Lauf mit unlesbaren Jobs: „nicht geprüft“), von FACTORY-53 verlangt.

- **QUALITAET-5 (P1, owner art-director), Rest:** Die acht genannten Funktionen liegen unter der Grenze. Vier weitere neue haben zyklomatisch 10, das ergibt geschätzt CRAP 31,6: `factory/ausfuehren.ts:71` judge, `factory/ci.ts:148` ciOf, `leitstand/prozess-spuren.ts:37` tracksOf, `leitstand/seite.ts:243` toHtml. Gemessen mit `npm run quality:health` und vorhandener Coverage-Datei. `quality:change` ohne Coverage nennt sie nicht, darum fehlten sie in der ersten Liste (Versäumnis des Reviews).
- **FACTORY-56 (P1, owner art-director): „ohne Ticket“ lässt ein ungeprüftes Paket, das im Schnitt steckt, auf BESTANDEN kommen.** *Regel: Jedes Paket im Commit braucht „frei“; was sich nicht belegen lässt, heißt „nicht geprüft“.* `scripts/factory/paket-im-schnitt.ts`, `doubtAboutNote()` und `doubtByGit()`. Der Eintrag sagt nur, dass es keine Tickets gibt, `schnitt` liest ihn als „außerhalb“. Nachgestellt auf `4576046ce`, CI-Lauf gestellt: Paket `leitstand`, begonnen, `cutNote: "ohne Ticket"`, Commit nicht eingetragen: BESTANDEN, Exit 0, obwohl sein Merge `1db700e7e` darin liegt. Ohne den Eintrag UNVOLLSTÄNDIG. Entstanden durch die Behebung von FACTORY-49; ein offener P0 oder P1 am Paket hebt den Eintrag auf. Wahrscheinlich, weil der Eintrag beim Anlegen gesetzt wird und stehen bleibt; im echten Lauf fehlte der Commit nach dem Merge 20 Minuten. *Vorschlag:* „ohne Ticket“ nur gelten lassen, solange das Paket nicht begonnen ist; danach „nicht geprüft“, bis der Commit eingetragen ist oder jemand für diesen Schnitt „außerhalb“ setzt. Der Test „glaubt … und nennt es im Hinweis“ hält das heutige Verhalten fest.
- **FACTORY-57 (P2, owner art-director): Heißt ein Paket wie ein Bereich mit Bindestrich, zählt „außerhalb“ nie.** *Regel: Ein Tor muss in einem gesunden Lauf erreichbar sein.* `scripts/factory/kennungen-im-text.ts`, `namesIn()`. „geteilte-domaene/13: …“ zählt als Nennung des Pakets `geteilte-domaene`. Sichere Richtung, heute heißt kein Paket so. *Vorschlag:* Den Teil vor `/<Nummer>` nicht als Paketnamen zählen oder in Meldung und Anleitung den Ausweg nennen (geplante Tickets).

## Nachprüfung auf `50123b17e8dfc32fac9edff5b93e7fb82a2d6728`: frei, mergebar nach `stand-m2`

Prüfer und Gegenprüfer auf `bb870f0cd`; `50123b17e` nimmt nur fünf Dateien am Projekt-Kit und an wertstrom auf den Stand von `120e82379` zurück (dort schon in M1 geteilt). Kein neuer Befund, kein offener P0 oder P1.

- **FACTORY-56: erledigt.** Die alte Nachstellung ergibt jetzt UNVOLLSTÄNDIG. „ohne Ticket“ gilt nur, solange keine Laufdatei einen Beginn, ein Urteil, ein Release oder einen Befund kennt. Rest, hingenommen: Fehlt jede Spur und auch der Commit, zählt der Eintrag weiter, der Hinweis sagt „laut Laufdatei nicht begonnen“. In der Geschichte der Laufdateien kam das nicht vor.
- **FACTORY-57: erledigt.** Der Teil vor `/<Nummer>` gilt nur als Bereich, wenn es dieses Ticket gibt. Mit den echten Laufdateien ist die Ausgabe zu Paketen und Befunden auf `4576046ce` und `d8695a76f` alt und neu gleich.
- **QUALITAET-5: erledigt.** Auf einem Probe-Merge mit `stand-m2` (`e8b05e8e5`) liegt keine Funktion aus `scripts/factory`, `scripts/leitstand`, `scripts/project-kit` oder `scripts/dev` über der Schwelle. Die geteilten Funktionen verhalten sich in 110.400 Vergleichen gleich, eingeschleustes HTML bleibt maskiert.
- **Probe-Merge mit `stand-m2`:** ohne Konflikt; 1299 Regeltests, `quality:static` und Typen (node) grün. Dazu 890 Tests zu Leitstand und Factory auf dem Branch. Keine Erwartung gelockert.
- **Nicht geprüft:** CI auf diesem Commit; die Evals nach der letzten Änderung an `run-files.md` (ein Satz).

## `factory schnitt` nutzbar, `2a3dd8bb8dfd55cadca4e5e803dbed96d8648ae6` (`pr-369/factory-schnitt-nutzbar`): hält wegen FACTORY-58 bis 61

Geprüft am 26. Dezember 2026 gegen die Basis `44192f946`: drei Prüfer (Wird das Tor lockerer? Stimmt es an den echten Laufdateien? Regeln, Texte, Tests), danach ein Gegenprüfer. Nachgestellt mit beiden Fassungen in Wegwerf-Repositorys. Von 19 Befunden bleiben 16, einer ist widerlegt (`--ci`: ausdrückliche Angabe, das Ergebnis nennt, was nicht gelesen ist).

**An den echten Laufdateien besteht heute kein Paket zu Unrecht.** Drei Wege lassen aber durch, was die Basis aufhielt.

### FACTORY-58. P1 · „frei“ ohne eingetragenen Merge und ohne Tickets besteht, obwohl danach ungeprüfter Code kam

*Regel: Was der Befehl nicht zuordnen kann, ist „nicht geprüft“; ein Paket ohne `commit` ist nicht fertig gemergt (`run-files.md`).*

**Stelle:** `scripts/factory/urteil-im-schnitt.ts` (`withoutCommit`, `covered`), `scripts/factory/tickets-im-schnitt.ts` (`namesLoosely`, `laterThan`).

**Beleg:** Paket `kasse-06` ohne Tickets, frei für X. Danach ändert „kasse/06: Bon neu“ oder „kasse/06 in stand-m2 gemergt“ Code: Basis NICHT BESTANDEN, neu BESTANDEN, der Commit steht nirgends. Ebenso „Bon neu gerechnet (#12)“. So heißen echte Pakete (`agenten-zugriff-36`).

**Vorschlag:** Den Paketnamen gegen die Ticketnummer abgleichen (`kasse-06` = `kasse/06`). Spätere Commits mit Code, die ein Ticket ohne Paket oder einen Pull Request ohne Ticket bringen, nennen und „nicht geprüft“ melden. Nicht jedes Paket ohne `commit` abweisen, das wäre zu streng.

### FACTORY-59. P1 · `inMain` nimmt ein Ticket als offen, das im Schnitt schon gebaut oder geschlossen ist

*Regel: „Es muss offen sein“, „Ein Ticket, das der Schnitt selbst baut, zählt nicht“ (`docs/howto/factory-befehle.md`, E279).*

**Stelle:** `scripts/factory/befunde-im-schnitt.ts` (`openAt`, `builtHere`).

**Beleg:** P0 mit `inMain` kasse/09. BESTANDEN bei `Status: done`, `closed` oder `stage: verify` im Schnitt, bei „fix(kasse/09): Bon einmal“ mit Code und bei „Merge branch 'pr-12/befunde-kasse-09'“ mit Code. In den Fällen mit Code hielt die Basis auf. So geht ein P0 mit ungeprüfter Behebung durch.

**Vorschlag:** In `openAt` auch `isBuilt` abweisen, in `builtHere` „gebaut“ ohne Commits zählen, bei loser Nennung durch Commits mit Code „nicht geprüft“ melden.

### FACTORY-60. P1 · Ein „hält“ in `cutReview` wird übergangen, sobald alles im Schnitt liegt

*Regel: „‚hält‘ zu einem Commit im Schnitt geht allen vor“ (`docs/howto/factory-befehle.md`).*

**Stelle:** `scripts/factory/urteil-im-schnitt.ts` (`isRefused`, `verdictOf`).

**Beleg:** Übertragen für X, `cutReview` hält X: Basis NICHT BESTANDEN, neu BESTANDEN mit „ohne Urteil des Reviews dazu“. Mit `review` frei X und `cutReview` hält X ebenso, ohne ein Wort zum Widerspruch.

**Vorschlag:** `isRefused` fragt beide Felder; „hält“ weist ab, außer ein späteres „frei“ deckt den Commit. Je Weg ein Testfall.

### FACTORY-61. P1 · Ein Fehler aus `main` ohne gültiges Ticket hält nicht auf, wenn sein Paket außerhalb des Schnitts liegt

*Regel: „ohne das Ticket hält er auf“ (`docs/howto/factory-befehle.md`, neu in diesem Branch); E279 verlangt Ticket und offene Nennung.*

**Stelle:** `scripts/factory/schnitt.ts:202` wirft weg, was `sortFindings` richtig aufhält.

**Beleg:** P0 mit `inMain` auf ein Ticket, das es nicht gibt: BESTANDEN, zu sehen ist nur „1 P0 oder P1 offen“ ohne Kennung und Grund. Mit den echten Laufdateien trifft es M2-34, 35 und 48. Die Basis verhielt sich gleich, die Zusage ist neu.

**Vorschlag:** Ein Befund mit `inMain`, dessen Ausnahme nicht greift, hält immer auf, mit Kennung und Grund. Ein Test mit einem Paket außerhalb.

### FACTORY-62. P1 · P0 und P1, die erst nach dem Schnitt behoben wurden, verschweigt der Befehl

*Regel: Kein offener P0 oder P1 im Schnitt; E279: offen nennen.*

**Kein Halt für diesen Branch:** Die Lücke steckt schon in `50123b17e`, das ich frei gegeben habe; ich habe sie dort übersehen. Eigenes Ticket. **In diesem Branch genügt ein Satz in der Anleitung**, dass „Schon in main“ keine vollständige Liste ist.

**Beleg:** KIT-27, AKTE-1, AKTE-2 (P0), AZURE-1, QUIZ-1, M2-20, M2-29 und M2-33 (P1) stehen auf `erledigt`, ihre Behebung steckt weder in `4576046ce` noch in `bee4e796d`. In der Ausgabe zu M1 kommt keine der Kennungen vor. Bis zur Behebung muss das Review sie von Hand nennen.

**Vorschlag:** `commit` am Befund lesen: Steckt er nicht im Schnitt, zählt der Befund dort als offen. Befunde an Paketen, die ganz außerhalb liegen, davon trennen.

### P2, owner art-director

- **FACTORY-63:** *Regel: Eine neue Sperre braucht einen Test.* Sieben neue Regeln sind ohne Test; entfernt bleiben alle 150 Fälle grün. Wichtig: im Schnitt gilt nur der Stand des Tickets dort; offen auf jedem Branch; „unklar“ zählt als später gebracht; Paket ohne Tickets, dessen Bereich ein späterer Commit nennt.
- **FACTORY-64:** *Regel: Skill und Anleitung widersprechen sich nicht.* `start.md:32` verlangt ein Ticket „instead of an entry in `findings`“, `inMain` braucht genau diesen Eintrag. Und `factory-befehle.md` schickt Merge und Review zu `npm run leitstand -- paket …`; der Befehl schreibt nur `lauf.json`, dort wirkt der Eintrag eines anderen Fachbereichs nicht.
- **FACTORY-65:** *Regel: Kürzen ändert keinen Sinn.* `run-files.md`: „in the user's words“ (gemeint: verständlich für den Nutzer), „changes, before a turn ends“ (die Pflicht am Ende jeder Runde fehlt), „One `id` per `package`“ (gemeint: je Befund ein Paket und eine Kennung).
- **FACTORY-66:** *Regel: Das Ergebnis nennt den Grund.* Eine Übertragung verschweigt Tickets ohne Merge und ein „frei“ für einen anderen Commit; ein Branch der Laufdateien, den der Klon nicht kennt, wird bei `inMain` still übergangen; „ohne Commit und ohne Ticket“ steht bei 24 von 26 Paketen, deren Urteil einen Commit außerhalb nennt.
- **FACTORY-67:** *Regel: Leitstand und `schnitt` sagen dasselbe.* Ein nach E279 ausgenommener Befund hält das Paket im Leitstand weiter an; `befund K1 --schon-in-main` ohne Schwere wirkt nicht, und `pruefen` schweigt. Ein übertragenes Paket fällt durch, sobald M2 einen Merge dazu einträgt (die Tabelle sagt für diese Lage zweierlei). Ein späterer Commit nur mit Markdown hält entgegen dem ersten Punkt nicht auf.

**Lokal grün:** 1299 Regeltests, 929 Tests zu Factory und Leitstand, Typen (node, scripts), `quality:static`, `quality:change`. Vier geänderte Zusicherungen gelesen, keine Regel dadurch schwächer. **Hält stand:** `--ci`, `delivered` mit den drei Freigaben, `cutReview` für spätere Merges, `namedOnly`. Laufzeit 5,5 bis 9 s statt 2,4 s.

## Aus der Freigabe des App-Rahmens zugeteilt (P2)

REL-134 und 135 (Skill, owner art-director), REL-136 und 137 (schon in `main`, owner improvement); Text in `release-rahmen-m1-schnitt.md` auf `pr-369/release`.

## `factory schnitt`, zweite Fassung, `298c28780f5c4b8bffef7363601b4b5444e0d8ec` (`pr-369/factory-schnitt-2`): hält wegen des Rests von FACTORY-58

Geprüft am 26. Dezember 2026 gegen `3b8912f1c`: zwei Prüfer (falsches BESTANDEN; echte Laufdateien), danach ein Gegenprüfer. Alte und neue Fassung liefen in denselben Wegwerf-Repositorys.

**Deutlich besser als die letzte Fassung.** An den echten Laufdateien gibt es kein falsches BESTANDEN. **Erledigt:** FACTORY-59 bis 65; 66 und 67 bis auf die Reste in FACTORY-73 und 74.

### FACTORY-58, Rest. P1 · Code, den kein Paket nennt, steht nirgends

*Regel: Was der Befehl nicht zuordnen kann, ist „nicht geprüft“.*

**Stelle:** `judged` in `scripts/factory/schnitt.ts` (keine Prüfung über alle Commits); `covered` in `urteil-im-schnitt.ts` fragt `unassigned` nur bei unfertigen Paketen; `doubtOf` in `paket-im-schnitt.ts`.

**Beleg:** Zwölf Proben BESTANDEN, in der Basis ebenso. Fertiges Paket, danach Code mit „kasse/77: …“, „Bon (#12)“, „Bon neu“ oder „Merge branch 'bon-neu'“: Der Commit steht in keiner Zeile. Begonnenes Paket ohne Urteil mit Code „fix(kasse/05): Bon“: „Nicht in diesem Commit“. Am echten `stand-m2` (`3b8912f1c`) sind es 80 Commits ohne Paket, davon 47 Merges ohne eigenen Inhalt.

**Vorschlag:** Eine Prüfung „Code ohne Paket“ für den ganzen Schnitt statt weiterer Regeln je Paket: `evidence.laterThan(base, { id: '', tickets: [], findings: [] }).unassigned`, „nicht geprüft“ mit Hash und Betreff. Sie entfällt nur bei einem „frei“, das ausdrücklich dem ganzen Schnitt gilt (wie `schnitt-m1`). Merges ohne eigenen Inhalt mit geprüftem zweitem Elternteil zählen nicht (FACTORY-70). In der Probe reichten drei Zeilen: alle zwölf Fälle UNVOLLSTÄNDIG, M1 beider Vorhaben unverändert. Der Zweig für unfertige Pakete in `covered` kann dafür weg. Mehrere Tests bauen einen Schnitt mit unbenanntem Code und brauchen dann einen Eintrag.

### P2, owner art-director

- **FACTORY-68:** *„hält“ gilt, bis das Review es ändert.* Hält eine Reviewdatei einen Commit und sagt die spätere „frei“, verschwindet das „hält“ ohne ein Wort. Den Widerspruch melden genügt.
- **FACTORY-69:** *Eine Schutzregel braucht einen Test.* `fixes.length === fix.commits.length` in `byTicket` und `!each ||` in `brings` lassen sich entfernen, alles bleibt grün. Dazu bei einem offenen Fehler aus `main`: ein Commit der Behebung, den Git nicht kennt, gehört unter „nicht geprüft“.
- **FACTORY-70:** *Ein geprüfter Commit bleibt geprüft.* Bringt ein Merge genau den freien Commit und nichts Eigenes, gilt er als „ungeprüft danach gekommen“; an `stand-m2` fallen fünf Pakete allein deshalb durch. Baum mit `git merge-tree` vergleichen, ein Merge mit eigenem Code hält weiter auf.
- **FACTORY-71:** *Nennen ist nicht Bauen.* Planungs-Commits nur mit Markdown machen Pakete des nächsten Meilensteins „nicht geprüft“.
- **FACTORY-72:** *Eine Meldung nennt einen Weg, der hilft.* Paket im Bau ohne Ticket mit offenem P1: Weder `außerhalb` noch `cutReview` wirkt.
- **FACTORY-73:** *Das Ergebnis nennt den Grund* (Rest von 66). Bei „Commits nennen QUALITAET-3“ fehlt der Commit, bei `rahmen-main` der Weg.
- **FACTORY-74:** *Leitstand und `schnitt` sagen dasselbe* (Rest von 67). Der Leitstand kennt „hält“ in `cutReview` nicht, `pruefen` warnt nicht bei erledigtem P0 oder P1 ohne `commit`.

**Lokal grün:** 1400 Regeltests, 2525 Tests der Skripte, Typen (node, scripts), oxlint, Format, `quality:static`, `quality:change`. **Nicht geprüft:** CI, Windows und macOS, die Evals des Skills, `liefern`.

### Die Commits ohne Paket am Stand von M2

33 von 80 bringen eigenen Inhalt, 26 davon deckt das „frei“ zu M1 (`4576046ce`). Die sieben neuen gelesen, kein Einwand: `3b8912f1c8` (Projekt-Kit neu erzeugt), `f22987ee0c` (Listeneintrag), `5b5ff594e7` (Fassung 1.8 samt Tests), `ae8be9a650` (nur Anleitung), `4f95899566` (nur Kommentar und Dokument), `4f3c2f639c` und `8cf1e7e12e` (nur `.scratch`).

## `factory schnitt`, dritte Fassung, `d6093ea870c0b29f5bd1f868b01701a711e965f3` (`pr-369/factory-schnitt-2`): hält wegen FACTORY-75

Geprüft am 26. Dezember 2026 gegen `298c28780`: zwei Prüfer, danach ein Gegenprüfer, mit Wegwerf-Repositorys und den echten Laufdateien.

**Erledigt:** FACTORY-58 (21 Lagen nachgestellt, keine besteht mehr) und 68 bis 74. Die zwei Festlegungen der Bauenden sind in Ordnung: „frei“ für den ganzen Schnitt am Namen `schnitt-m<n>`, Markdown außerhalb der Dokumentordner zählt wie Code.

**BESTANDEN zählt noch nicht als Beleg.** Nach der Behebung von FACTORY-75 sehe ich nur diese und den Test zu FACTORY-76 nach. Die drei Freigaben meldet der Befehl nicht, wenn sie fehlen; sie werden weiter von Hand belegt.

### FACTORY-75. P1 · Bei doppelter Ticketnummer gilt fremder Code als Code des Pakets

*Regel: Was der Befehl nicht zuordnen kann, ist „nicht geprüft“.*

**Stelle:** `ownedIn` in `scripts/factory/tickets-im-schnitt.ts`: Auch die Spur „unklar“ zählt als Zugehörigkeit.

**Beleg:** `05-bon.md` und `05-rabatt.md`; Paket `bon` ist frei, danach kommt der Merge des Rabatts, dann ein „frei“ für einen späteren Commit. Vier Lagen BESTANDEN, etwa „kasse/05 in stand gemergt“ mit `cutReview`; der Merge des Rabatts steht in keiner Zeile. Dafür muss auch der Eintrag des zweiten Tickets fehlen. Die Vorfassung verhält sich gleich. Heute trifft es keinen echten Stand, aber in `stand-m2` tragen 24 Nummern mehrere Tickets.

**Vorschlag:** Dort nur `gebaut` zählen. Ausprobiert: alle vier Lagen UNVOLLSTÄNDIG und mit Nennung des Merges, 127 Tests bleiben grün. Dazu ein Test mit doppelter Nummer und „frei“ für die Spitze.

### P2, owner art-director

- **FACTORY-76** (gleich mitnehmen): *Eine Schutzregel braucht einen Test.* In `laterThan` lässt sich `(from) => !all.has(from)` durch `() => true` ersetzen, 254 Tests bleiben grün. Probe: Branch mit freiem Commit und einem zweiten danach, gemergt als „kasse/05 gemergt“; ohne die Regel BESTANDEN.
- **FACTORY-77:** *Was geprüft wurde, steckt auch im Schnitt.* Ein Merge ohne Ticket im Betreff, der den Code des Branches verwirft (`-s ours`, `-X ours`), steht nirgends. Schon vorher so. Merge nur dann harmlos nennen, wenn er seinen Baum beim erneuten Mergen ergibt; sonst ein Satz in der Anleitung.
- **FACTORY-78:** *Ausgeliefertes zählt nicht als Dokument.* `.minimap/templates/` und `.minimap/agents/` wirken wie Skills, gelten aber als Dokumente. Von `.minimap/` nur `pull-requests/` als Dokument zählen.
- **FACTORY-79:** *Eine Meldung nennt einen Weg, der hilft.* Drei Sätze: „als Merge eintragen“ hilft nur unter `merges` am Ticket, nicht als `commit`; „darin …“ steht nur da, wenn die Spitze des geholten Standes zu einem Paket gehört; der Stand darf nur mit `--no-ff` wachsen, sonst verdeckt ein Vorrücken, was darunter lag.
- **FACTORY-80:** *Was der Befehl nicht zuordnen kann, ist „nicht geprüft“.* „kasse/05 (Bon) und kasse/77 (Rabatt) in stand gemergt“ und „Merge branches …“ mit zwei Tickets bestehen, ohne das zweite zu nennen. Schon vorher so, in der echten Geschichte kein Fall gefunden.

**Lokal grün:** 1400 Regeltests, 2562 Tests zu Skripten, Skills und Dokumenten, Typen (node, scripts), `quality:static`, `quality:change`, oxlint, ESLint, Format. **Nicht geprüft:** CI, Windows und macOS.

## `factory schnitt`, vierte Fassung, `e54c8d5000d73b4c0473711b2cc5ba99ac247932`: hält wegen des Rests von FACTORY-75

Geprüft am 26. Dezember 2026 gegen `d6093ea87`: ein Prüfer, ein Gegenprüfer, mit Wegwerf-Repositorys und an `stand-m2` und `stand-m3`. FACTORY-76 bis 80 sind behoben. BESTANDEN zählt noch nicht als Beleg.

### FACTORY-75, Rest. P1 · Bekommt eine Nummer in einem Commit ein anderes Ticket, gilt der alte Branch als Code des neuen Pakets

*Regel: Was der Befehl nicht zuordnen kann, ist „nicht geprüft“.*

**Stelle:** `isPast` in `scripts/factory/nummern-im-schnitt.ts`. **Beleg:** `05-rabatt` liegt im Stand, Branch `kasse-05` baut Rabatt, ein Commit macht daraus `08-rabatt` (umgeschrieben) und `05-bon`, danach kommt der Merge. Paket `bon` mit `cutReview` frei, Paket `rabatt` ohne Urteil: BESTANDEN, der Merge steht nirgends; auch als „Merge branch …“ und als Squash. Schon vorher so. Umnummerierungen gab es (`f0bb7a073f`, `ca5517e0c4`, `c9e2576c28`); einen echten Merge, den es heute trifft, nicht.

**Vorschlag:** Nur `isRenamed` gelten lassen; `replacedBy`, `gone` und `come` entfallen. Ausprobiert: alle Lagen UNVOLLSTÄNDIG, 424 von 425 Tests grün; der eine rote prüft genau die Regel, die wegfällt, und ist umzuschreiben. Am `stand-m2` kommen vier Commits dazu, keiner fällt weg. Dazu ein Test mit einem Branch, der älter ist als die Ablösung.

### Festlegungen und P2, owner art-director

Festlegung 1, 2 und 4 sind in Ordnung. 3 (90 % gleich) auch: Unter 87205 Paaren echter Tickets kommt keines über 0,82; nur eine künstliche, fast leere Vorlage kippt sie.

- **FACTORY-81:** *Eine Schutzregel braucht einen Test.* `read.upkeep` in `changes` (Verwerfen unter einem Merge nur mit Tickets; ohne sie BESTANDEN), die Schwelle `-M90%`, und `gone` bei Umbenannten, sofern es bleibt.
- **FACTORY-82:** *Dokumente passen zum Code.* Drei Sätze: „hält er nicht auf“ gilt nur für Merges ohne Code; „nur einen neuen Namen“ heißt mindestens 90 % gleicher Inhalt; kennt der Stand nur ein Ticket mit der Nummer, zählt der Name dahinter nicht.

**Nicht gefahren:** Regeltests, Typen, static, change; das folgt mit der Behebung.

## `factory schnitt`, Nachprüfung, `26231143d65bc0d2f6dae3bceac11c9bb0cb2442`: frei

Geprüft am 26. Dezember 2026, nur der Unterschied zu `e54c8d500`. FACTORY-75, 81 und 82 sind erledigt. **BESTANDEN zählt ab diesem Commit als Beleg.** Die drei Freigaben (Produkt, UX, Architektur) meldet der Befehl nicht, wenn sie fehlen; sie bleiben von Hand zu prüfen.

- **Behebung:** wie vorgeschlagen, der Code wird kürzer. Die drei Fälle zur Ablösung sind am Code von `e54c8d500` rot, jetzt grün.
- **Schutzregeln:** `-M90%`, der wieder vergebene alte Name und `read.upkeep` je einzeln zurückgenommen, je ein Test rot. Ohne Test bleibt nur, dass Merges bei Umbenennungen nicht zählen; dafür müssten zwei verschiedene Tickets zu 90 % gleich sein. Kein Befund.
- **Echte Stände:** An `546abeec3d` 134 statt 130 Commits ohne Paket, an `824affba38` 135 statt 131. Beide Male kommen genau `923ab6c366`, `c831562c4c`, `cc94c9a151` und `8817b14c49` dazu, keiner fällt weg.
- **Lokal grün:** 1400 Regeltests, 2657 Tests zu Skripten, Skills und Doku, Typen (node, scripts), `quality:static`, `quality:change` gegen `298c28780`, oxlint, ESLint, Format. **Nicht gefahren:** CI, Windows, macOS.
