---
stage: verify
---

# 570: Die Roadmap mit ihrem Fortschritt lesen, für App und Skript gleich

**What to build:** Der Hauptprozess liefert die Roadmap eines Projekts mit dem Fortschritt jedes Vorhabens, und `npm run ueberblick` rechnet mit demselben Code. Noch ohne Ansicht.

**Type:** task

**Status:** claimed

Teil von 569 (Ansicht am Handy; Vorrang des Nutzers vom 1. Januar 2027). Verwandt: projektkarte/13, geteilte-domaene/15.

Heute liest und rechnet allein das Skript: `scripts/ueberblick/dokumente.ts` (Format von `docs/ueberblick/roadmap.md`), `stand.ts` (Auswertung), `lesen.ts` (Dateien, Git, GitHub). Die App kann davon nichts nutzen.

## Grenzen

- Nur lesen. Umordnen und Entscheiden kommen später.
- Das Format von `roadmap.md` bekommt zwei freiwillige Felder je Vorhaben (Product Manager, 2. Januar 2027): **Wartet auf:** mit einem Satz und **Release:** mit der Version, etwa 0.1.0. Fehlt eines, ist es „nicht angegeben“; erraten wird nichts. Vorhandene Dateien bleiben gültig.
- Nennt ein Vorhaben ein Release, kommt sein Fortschritt aus dem Umfang in `.scratch/releases/plan/<version>.md`, also aus den Tickets, die dazugehören.
- Der Fortschritt zählt heute alle Tickets der genannten Bereiche, auch alte. „Mehrere Factories“ gälte so mit 69 von 131 als halb gebaut, obwohl es gerade beginnt. Die Antwort nennt darum die Zahlen und woraus sie stammen; einen Anteil zeigt die Ansicht vorerst nur beim Release.
- Merges und offene Pull Requests sind eine Zugabe: Ohne GitHub oder ohne Git zählen die Tickets, und die Antwort sagt, was fehlt.
- Der Hauptprozess liest das Board über den vorhandenen Weg, nicht ein zweites Mal.

## Ablage (Solution Architekt, 2. Januar 2027)

- Format und reine Auswertung in `src/shared/roadmap/` mit `parser.ts` und `progress.ts`, gemeinsam für Skript und App.
- Operation `roadmap.read`, Stufe „Sehen“, in der Umgebung des Aufrufers, ohne Schreibwirkung.
- Der Handler im Hauptprozess nutzt die vorhandene Sicht auf das Board und den Datei-Port. Git und GitHub sind optional; eine zweite Inventur der Tickets gibt es nicht.
- Der Umfang eines Release geht der Zählung der Bereiche vor. Zahlen kommen mit ihrer Herkunft und den fehlenden Quellen.

## Abnahmekriterien

- [x] Format und Auswertung liegen als reine Funktionen in `src/shared`; das Skript nutzt sie, und seine Ausgabe (`--json` und Text) ist für dieses Repository vorher und nachher gleich.
  - Prüfung: critical · Unit-Test und Vergleich beider Ausgaben im Ticket
  - Beleg: test · tests/unit/shared/roadmap/parser.test.ts und progress.test.ts, tests/unit/scripts/ueberblick.test.ts; Vergleich: 17 Aufrufe gegen main byte-gleich, siehe Kommentar · ea5142cdd9
- [x] Eine Operation im Katalog, Stufe „Sehen“, liefert die Abschnitte „Jetzt“, „Danach“, „Später“ und „Nicht“ in ihrer Folge, je Vorhaben Titel, Warum, Fertig wenn, entschieden mit Datum und Person oder Vorschlag, „wartet auf“, das Release und den Fortschritt. Über Fenster, Handy und CLI gleich.
  - Prüfung: critical · Vertragstest je Aufrufer
  - Beleg: test · tests/unit/main/agent-api/roadmap/handlers.test.ts (Fenster, Agent, Client, Gerät), tests/unit/main/app/roadmap-parity.test.ts (Fenster und CLI), tests/unit/main/remote-control/ways.test.ts · ea5142cdd9
- [x] Die Zahlen der Operation und des Skripts stimmen für dieselben Dateien überein.
  - Prüfung: critical · Test über beide Wege
  - Beleg: test · tests/unit/main/app/serve-core.roadmap.test.ts; dazu die 16 Vorhaben der echten Roadmap, keine Abweichung · ea5142cdd9
- [x] Ohne Datei, mit unlesbarer Datei und mit einem einzelnen fehlerhaften Vorhaben kommt je eine eigene, geschlossene Antwort; die übrigen Vorhaben bleiben lesbar. Nichts wird geschrieben.
  - Prüfung: critical · Unit-Test je Fall
  - Beleg: test · tests/unit/main/agent-api/roadmap/handlers.test.ts, „Je Fall eine eigene Antwort“; unveränderte Dateien prüft serve-core.roadmap.test.ts · ea5142cdd9
- [x] Es geht ohne GitHub und in einem Ordner ohne Git-Repository.
  - Prüfung: critical · Test am Hauptprozess
  - Beleg: test · tests/unit/main/app/serve-core.roadmap.test.ts, echter Ordner ohne Git-Repository, Kern ohne Fenster · ea5142cdd9
- [x] Mit 75 Bereichen und 2.400 Tickets blockiert das Lesen den Hauptprozess nicht länger als 50 ms am Stück.
  - Prüfung: standard · Messung mit erzeugtem Projekt
  - Beleg: befehl · Messung mit 75 Bereichen, 2.400 Tickets, 20 Vorhaben: Release-Dateien mit je 70 Tickets: längster Block 35 ms, siehe Kommentar zur Nacharbeit · ea5142cdd9

## Comments

- 2027-01-02, angelegt von der Inbox der Factories auf Anregung des Orchestrators, damit der lesende Teil vor dem Clickdummy gebaut werden kann.
- 2027-01-02: Hinweise von UX aus dem Clickdummy (`arbeit/ux-zielbild-session`, `4785ab711f`) eingearbeitet.
- 2027-01-02, Claude Cloud Factory: Gebaut in Fork #66, `Entwurf grün` für `ab410ed4a4` ([Lauf](https://github.com/Luis85/Minimap-Fork/actions/runs/53290423713)). Teil 1/3 der Unit-Tests riss beim ersten Mal die 20 Minuten ohne roten Test; der zweite Versuch ist grün.
  - **Skript vorher und nachher:** alter Befehl (main `a62ceef65c`) und neuer auf demselben Ordner, mit denselben festgehaltenen Antworten von GitHub: 17 Aufrufe (ohne Befehl, `neu`, `entscheidungen`, `kurz`, `pruefen`, `epic`, `epic autopilot` je Zielgruppe, als Text und mit `--json`) byte-gleich.
  - **Echte Roadmap:** `roadmap.read` nennt für die 16 Vorhaben dieselben Zahlen je Spalte wie das Skript, ohne Fehler. Probeweise mit **Release:** 0.1.0 steht dort „1 von 69 Tickets erledigt“; die Datei selbst nennt noch kein Release und kein „Wartet auf“.
  - **Blockade:** drei Runden, kalt und warm, auf einer ausgelasteten Maschine mit 4 Kernen: am längsten 8 bis 29 ms am Stück. Eine Roadmap an der Grenze von 256 KiB (1.400 Vorhaben, 2.300 Tickets je Release) blockiert bis 186 ms.
  - **Tests, die ohne die Änderung rot sind:** je eine Zeile zurückgenommen (Blick über `agentView`, Atempause, kein Ausweichen auf Bereiche, `roadmap-missing`, Folge der Abschnitte, Gerät, `ohne:`, „Wartet auf“ nicht geraten); jedes Mal wurde mindestens ein Test rot.
  - **Grenzen:** Gemergte und offene Pull Requests liest die App nicht, `missingSources` sagt es. Mit Worktrees zählt die App deren Fassung, das Skript nur den ausgecheckten Ordner. Den Weg im Server der Handyseite baut 569. Nur unter Linux geprüft.
- 2027-01-02, Claude Cloud Factory, Nacharbeit nach der unabhängigen Durchsicht (`ea5142cdd9`, main `7e70571403` eingemergt). Örtlich geprüft, die CI lief für diesen Stand noch nicht.
  - **Rechenzeit:** Je Version wird ein Release einmal gelesen und gerechnet und sein Umfang einmal aufgelöst. Über 200 Vorhaben kommt `too-many-undertakings`. Bricht der Aufruf ab, hört das Rechnen auf.
  - **Messung unter Last** (75 Bereiche, 2.400 Tickets, 4 Kerne, drei Runden kalt und warm): Das Kriterium gilt für Release-Dateien in heutiger Größe. Die größte nennt 69 Tickets. 20 Vorhaben mit je 70 Tickets: 11 bis 35 ms. Mit 700 Tickets: 14 bis 27 ms, einmal beim ersten Lesen 68 ms. Mit 2.300 Tickets: 48 bis 189 ms. 200 Vorhaben mit demselben Release und 2.300 Tickets: 51 bis 101 ms am Stück, 0,3 bis 2,6 s insgesamt. Der Rest ist das Lesen des YAML einer Plandatei, das sich nicht unterbrechen lässt.
  - **Neue Tests, je ohne den Code rot gesehen:** `some-tickets`, `credential-file`, Entzug von Kopplung, Projekt, Freigabe und Fenster während des Lesens, Höchstzahl, ein Release nur einmal, Abbruch, Plandatei über 1 MB auf beiden Wegen.
  - **Außerdem:** Jedes Vorhaben hat eine `id` aus seinem Titel, ein doppelter Titel steht unter `problems`. Die Spalten eines Release ergeben zusammen `total`. Eine unmögliche Nummer eines Pull Requests wird keine Zahl mehr. Am Fenster heißt eine Plandatei hinter einem Verweis nach außen `unreadable`, für Agenten weiter `missing`.
  - **Grenzen:** `ohne:` wirkt bei einem Release nicht, das steht jetzt in der Beschreibung und in `keep-overview`. Wird ein Vorhaben umbenannt, ändert sich seine `id`. Einem Verweis nach außen folgt das Skript, die App nicht.
