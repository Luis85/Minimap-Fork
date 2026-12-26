# Leitstand eines großen Vorhabens

Der **Leitstand** (`GLOSSARY.md`) sagt auf einer Seite, wo ein Vorhaben steht, wo es hakt und was zu entscheiden ist. `npm run leitstand` baut ihn aus Laufdateien, als Seite für ein Artefakt oder den Browser und als PDF für einen Bericht. Das Werkzeug braucht Node, Git, den Klon und einmal `npm ci`: keine laufende Minimap, kein GitHub, kein Netz. Für das PDF muss Chrome, Edge oder Chromium auf dem Rechner sein (eigener Pfad in `MINIMAP_DIAGRAM_BROWSER`); ohne ihn entsteht nur die Seite.

Es ist freiwillig und eigenständig: Der Skill `factory` führt seinen Stand in den Paketdateien auf dem Koordinationsbranch und braucht den Leitstand nicht.

## Aufbau

| Was | Wo |
| --- | --- |
| Inhalt | `lauf.json`, dazu je Fachbereich höchstens eine Datei auf seinem Branch. Felder: [Laufdateien](leitstand-felder.md), Schemas: `scripts/leitstand/schema.ts` |
| Beschriftungen | nur `scripts/leitstand/beschriftung.ts` |
| Lesen und Schreiben | `dateien.ts`, `git.ts`, `json.ts` |
| Rechnen | `rechnen.ts` (Stufen, Fortschritt, Warnungen), `befunde.ts` (offene Befunde und Widersprüche), `urteile.ts` (ein „hält“, das eine spätere Datei überschreibt), `fragen.ts` mit `fragen-worte.ts` (Fragen und ihre Kennungen), `vereinen.ts` (Teile aus mehreren Dateien), `feldnamen.ts` (falsch benannte Felder), `zaehlen.ts` (Zahlen aus Tickets), `eintragen.ts` (schreibt sie nach `lauf.json`), `kurzfassung.ts` (Sätze mit Zahlen), `kurzfassung-sicht.ts` (die drei Felder oben), `pflege.ts` (Hinweise zu den Sätzen), `zahlen.ts` (Schreibweise und Reihenfolge) |
| Kontingent | `kontingent-lesen.ts` (Exporte), `kontingent.ts` (Schema, Verdichten), `kontingent-eintragen.ts`, `prognose.ts` (Rechnung), `kontingent-text.ts` (Sätze), `kontingent-sicht.ts` und `kontingent-seite.ts` (Anzeige) |
| Prozess | `verlauf-git.ts` und `verlauf.ts` (Schnappschüsse aus Git), `prozess.ts` mit `prozess-spuren.ts` und `prozess-zustaende.ts` (Rechnung), `prozess-schwellen.ts` (die eine Tabelle der Schwellen), `prozess-gesundheit.ts` und `prozess-engpass.ts`, `prozess-worte.ts` und `prozess-saetze.ts` (Sätze), `prozess-seite.ts` und `prozess-stil.ts` (Anzeige) |
| Schaubild | `schaubild.ts` (Zuordnung der Tickets, Rechnung), `schaubild-seite.ts` und `schaubild-stil.ts` (Anzeige) |
| Ändern | `aendern.ts` (eine Tabelle der Felder je Befehl), `antworten.ts` (Klicks des Nutzers) |
| Ausgabe | `seite.ts`, `html.ts`, `schrift.ts` mit `schrift/` (Hanken Grotesk, OFL-1.1, samt Lizenz), `seite-stil.ts`, `seite-skript.mjs`, `text.ts`, `bauen.ts` (Seite und PDF) |

Ein neues Feld steht im Schema, in der Tabelle seines Befehls und dort, wo es erscheint. `lauf.json` wird streng gelesen: Ein Fehler nennt Datei, Feld und was dort stehen soll. Die Datei eines Fachbereichs verliert nur den kaputten Teil; er steht als Warnung auf der Seite. Ein Befund ohne lesbare Kennung bekommt eine nach seinem Platz und zählt mit seiner Schwere. Unbekannte Felder sind erlaubt; heißt eines fast wie ein bekanntes (`fragen`, `finding`, `schnitt`, `processLimit`) oder in einem Befund oder einer Frage wie die Option statt wie das Feld (`schwere` statt `severity`), melden es Seite und `pruefen`.

## Eigenes Vorhaben

```sh
npm run leitstand -- neu .scratch/kasse/factory/lauf.json --titel "Kasse" --ziel "Bestellungen laufen ohne Netz."
npm run leitstand -- strang kasse --titel "Kasse" --nutzen "Verkaufen geht immer."
npm run leitstand -- meilenstein kasse/1 --titel "Ohne Netz bestellen" --gesamt 12 --gebaut 3
npm run leitstand -- kurz --schlagzeile "Bestellen geht, Drucken noch nicht." --wo "Bestellen geht ohne Netz." --hakt "Der Drucker fehlt."
npm run leitstand -- bauen ../leitstand
```

Mehr braucht es nicht: Fragen, Kosten, Pakete und Fachbereiche sind freiwillig, und ein Abschnitt ohne Inhalt fehlt auf der Seite. Liegt genau eine `lauf.json` unter `.scratch/*/factory/`, findet das Werkzeug sie; sonst nennt sie `--lauf <datei>`.

## Befehle

`npm run leitstand -- hilfe` nennt alle, `<befehl> --hilfe` die Optionen. Mehrere Änderungen gehen in einem Aufruf, Anführungszeichen bleiben dabei erhalten; Felder heißen wie die Optionen (`aendern --hilfe` nennt alle):

```sh
npm run leitstand -- aendern <<'EOF'
{
  "kurz": { "schlagzeile": "Die Kasse läuft ohne Netz.", "wo": ["Bestellen geht ohne Netz."], "hakt": [] },
  "frage": [{ "id": "dauer", "text": "Wie lange bleiben Bestellungen?", "empfehlung": "30 Tage", "haelt-auf": "zwei Tickets" }],
  "geschafft": ["Bestellen ohne Netz ist fertig."]
}
EOF
```

Ist eine Angabe falsch, bleibt `lauf.json` ganz, wie sie war. Zwei Befehle zugleich kommen nacheinander dran. Nummern von Meilensteinen meinen den Stand vor dem Aufruf; `--zuerst` und `--nach <id>` ordnen um.

`befund` führt einen Befund, den kein Fachbereich führt. Eine Kennung gilt zusammen mit ihrem Paket, und geschlossen ist ein Befund erst, wenn ihn jede Datei erledigt nennt, die seine Schwere kennt oder unter der Kennung etwas anderes beschreibt; Widersprüche nennt `pruefen`, auch unter welchem Titel ein schon geschlossener Befund offen bleibt. Hat ein Fachbereich einen eigenen Branch, zählen seine Befunde, Fragen, Pakete und sein Fortschritt in `lauf.json` nicht mehr; stehen dort noch welche, warnen Seite und `pruefen`. Führt `lauf.json` eine Kennung in mehreren Paketen, sagt `--paket`, welcher Befund gemeint ist. `vorhaben --veraltet-nach 24` ändert, ab wann ein Stand als alt gilt. `paket bon --teilpruefung` (`cutReview`) hält fest, was das Review zum Teil eines Pakets in einem Schnitt sagt, `befund K1 --commit` (`commit`), womit ein Befund behoben ist. Ein Fehler, der schon in `main` steckt, hält ein Paket nicht auf, wenn `befund K1 --schon-in-main kasse/09` (`inMain`) sein Ticket nennt und `vorhaben --schon-in-main Hinweis` (`inMainFindings`) gilt. Alle diese Befehle schreiben nur `lauf.json`; ein Fachbereich mit eigener Laufdatei trägt die Felder dort ein. `inMain` zählt nur, wenn jede Datei, die den Befund offen mit einer Schwere nennt, dasselbe Ticket nennt; sonst meldet es `pruefen`. Ein so ausgenommener Befund hält sein Paket auch hier nicht auf und bleibt unter „Wo es hakt“ zu sehen. Ohne Tickets setzt `strang kasse --metriken '{"ready":3,"criteria":{"done":4,"total":90}}'` die Zahlenfelder eines Strangs von Hand.

## Ein ganzer Durchgang

So entsteht der Leitstand jedes Mal neu, in dieser Reihenfolge, auf dem Branch mit `lauf.json`:

```sh
git fetch                                              # einmal mit --unshallow, wenn der Klon flach ist
npm run leitstand -- antworten <exporte>               # nur mit Artefakt: was der Nutzer geklickt hat
npm run leitstand -- aendern < änderungen.json         # deine Worte: kurz, frage, geschafft
npm run leitstand -- zaehlen                           # Zahlen aus den Tickets
npm run leitstand -- kontingent <exporte>              # freiwillig: Verbrauch und Kosten
npm run leitstand -- pruefen                           # nennt, was kaputt oder schwer zu lesen ist
git add <lauf.json> && git commit -m "Laufdatei: …"    # der Verlauf ist die Quelle des Prozesses
npm run leitstand -- bauen <ordner außerhalb des Repositorys>
```

`git fetch` holt nur, was der Klon kennt: Liegen Laufdateien oder Stand-Branches in einem Fork, braucht er dessen Remote unter demselben Namen wie in `lauf.json`. Fehlt ein Branch, nennt die Seite den Fachbereich unter „Wo es hakt“. Erst einchecken, dann bauen: Sonst nennt ein späterer Bau zum selben Zeitpunkt eine Änderung mehr.

## Zahlen aus Tickets

Wie groß ein Pull Request ist, sagt der Balken allein nicht. Darum steht je Strang daneben: Tickets, gebaut, belegt, offen, jetzt baubar, abgehakte Kriterien und eine Tabelle je Meilenstein. `zaehlen` rechnet das aus den Tickets, vorher `git fetch`. In einem flachen Klon, wie ihn Cloud-Sitzungen haben, fehlen die Merges: Dort bricht `zaehlen` ab, bis `git fetch --unshallow` gelaufen ist, und `bauen` und `pruefen` warnen.

```sh
npm run leitstand -- vorhaben --stand origin/pr-12/stand --haupt origin/main
npm run leitstand -- meilenstein kasse/1 --tickets kasse/04,kasse/05
npm run leitstand -- strang lager --stand origin/pr-13/stand --tickets lager/01,lager/02
npm run leitstand -- zaehlen
```

- **Woher:** Ein Meilenstein nennt seine Tickets, oder der Strang alle auf einmal. Jeder Strang und jeder Meilenstein kann einen eigenen Stand-Branch haben; sonst gilt der des Strangs, dann der des Vorhabens. Tragen zwei Tickets eines Bereichs dieselbe Nummer, nennt die Laufdatei den Dateinamen: `kasse/04-bon-drucken`. Nennt sie beide, zählt jedes für sich, und ein Merge oder Paket muss den ganzen Namen tragen (`kasse/04-bon-drucken gemergt`); eines, das nur die Nummer nennt, meldet `zaehlen`. Jedes Ticket steht nur an einer Stelle; `zaehlen` nennt die anderen.
- **Gebaut** ist ein Ticket mit einem Merge auf dem Stand-Branch, dessen Betreff mit ihm beginnt (`kasse/04 gemergt`) oder dessen Branch so heißt (`pr-12/kasse-04`), mit dem gemeldeten Merge eines Pakets oder mit `stage: build`. Ein Merge, der nur Markdown ändert, baut nichts, auch wenn ein Paket ihn nennt: Oft trägt er nur den Text des Tickets nach. `zaehlen` nennt solche Tickets. Ausgenommen sind Tickets, die selbst nur Text bringen: `**Type:**` `research`, `grilling` oder `review`, oder ein Titel, der mit `ADR`, `Doku`, `Dokumentation`, `Anleitung` oder `Glossar` beginnt. Hat das ganze Paket seinen `commit`, gelten alle seine Tickets als gebaut. **Belegt** heißt `stage: verify` oder geschlossen, **im Hauptprojekt** heißt im Haupt-Branch geschlossen.
- **Jetzt baubar** ist ein offenes Ticket mit `ready-for-agent`, dessen Blocker erfüllt sind: im selben Strang gebaut, sonst geschlossen oder in der Prüfspalte. Eine Zeile `**Wartet auf:**` hält es, bis der Stand-Branch jeden genannten Pull Request enthält. Steht es in einem begonnenen Paket, ist es schon im Bau und zählt hier nicht.
- **Tickets für dich** sind Tickets außerhalb des Strangs mit `ready-for-human` oder `needs-info`, an denen offene Tickets des Strangs hängen.
- **Bereiche** heißen wie in ihrer `spec.md`. Ein in `lauf.json` geänderter `title` bleibt beim nächsten Zählen stehen.

`zaehlen` nennt die Tickets hinter den Zahlen. Was sich nicht belegen lässt, fehlt: Gibt es ein Ticket auf dem Stand-Branch nicht, entfällt die Zahl der Kriterien; nennt nur ein Teil der Meilensteine Tickets, rechnet `zaehlen` die Zahlen neben dem Balken nicht. Gezählte Zahlen gehen denen vor, die ein Fachbereich unter `progress` meldet. Was als Nächstes frei wird, schreibst du selbst: `strang kasse --metriken '{"next":"drei, sobald der Drucker da ist"}'`.

`zaehlen` trägt unter `builtAt` auch ein, wann jedes Ticket zuerst gemergt wurde. Die Zeiten stehen in `lauf.json` und nicht erst beim Bauen, damit Seite und Reichweite nur an der Datei hängen: Ein Branch läuft weiter, und in einem flachen Klon fehlen Merges.

## Schaubild: Soll und Ist

Führt ein Vorhaben eine Architektur ein, zeigt das Schaubild ihre Bausteine in Schichten von oben nach unten. Jeder Kasten ist so weit grün gefüllt, wie seine Tickets gebaut sind, der Rest ist grau; der Zustand steht immer auch als Wort da. Am Bildschirm klappt ein Klick die Tickets auf, im PDF fehlen sie. Ohne `architecture` in `lauf.json` fehlt der Abschnitt.

```sh
npm run leitstand -- schaubild --titel "Kasse: Soll und Ist" --schichten '[{"title":"Kern","leadsTo":"liest","parts":[
  {"id":"tor","title":"Tor","target":"Prüft jeden Aufruf.","actual":"Prüft die Kasse, das Lager noch nicht.","tickets":["kasse/04..09","lager/02"]},
  {"id":"lager","title":"Lager","tickets":["lager/*"]},
  {"id":"profil","title":"Profil","actual":"Bleibt, wie es ist."}]}]'
npm run leitstand -- zaehlen
npm run leitstand -- baustein tor --ist "Prüft Kasse und Lager."
```

- **Tickets** eines Bausteins heißen `kasse/04`, `kasse/04..09` (alle dieser Spanne, die das Vorhaben kennt) oder `kasse/*` (was kein anderer Baustein aus dem Bereich nennt). Jedes Ticket zählt genau einmal; `zaehlen` nennt, was fehlt, doppelt oder unbekannt ist.
- **Gebaut** heißt dasselbe wie im Abschnitt darüber. `zaehlen` trägt Titel und Stand je Ticket unter `counted` ein, die Seite rechnet nur daraus: Gleiche Datei, gleiches Bild. Zeigt das Bild andere Zahlen als der Fortschritt, warnt `pruefen`.
- **Soll und Ist** sind deine Sätze. Das Ist prüfst du am Code, sobald sich an einem Baustein etwas ändert; `baustein <id> --ist` setzt es. Ohne beide Sätze steht der Baustein klein unter den anderen, ohne Tickets steht er ohne Farbe da.

## Kontingent und Kosten

`kontingent <export> …` liest, was das Abo verbraucht und was jede Sitzung gekostet hat, und trägt beides ein. Danach stehen auf Seite, im PDF und im Text je Abo und Fenster Verbrauch, Rest, Prognose bis zum Zurücksetzen und Reichweite in Tickets. Reicht es voraussichtlich nicht oder ist eine vereinbarte Grenze erreicht, steht das von selbst unter „Wo es hakt“. Dieselbe Datei noch einmal ändert nichts.

| Quelle | Aufruf |
| --- | --- |
| Verbrauch in der Cloud | `list_events` mit `session_id`, `kinds: ["rate_limit_event"]` und `limit: 100`, für eine oder mehrere Sitzungen. `limit` zählt alle Ereignisse vor dem Filter: Oft ist die erste Seite leer (ohne `data`). Dann noch einmal mit `before_id` gleich `first_id` der Antwort, bis eine Messung kommt. Für die Prognose genügen zwei mit 30 Minuten Abstand; frühere bleiben eingetragen |
| Kosten in der Cloud | `get_session` je Sitzung; gelesen werden nur `id`, `updated_at` und `external_metadata.usage.cost_usd`, der Rest darf fehlen |
| Verbrauch auf dem eigenen Rechner | der Befehl unten, danach gleich eintragen; sonst sagt `--jetzt <zeit>`, wann die Antwort kam |

```sh
echo '{"type":"control_request","request_id":"quota","request":{"subtype":"get_usage","skip_behaviors":true}}' | claude -p --strict-mcp-config --mcp-config '{"mcpServers":{}}' --no-session-persistence --verbose --input-format stream-json --output-format stream-json > usage.jsonl
npm run leitstand -- kontingent usage.jsonl
```

Die Antworten speicherst du unverändert als Dateien außerhalb des Repositorys. Selbst fragt das Werkzeug `claude` nicht: Der Startdienst der App, über den jeder Aufruf geht, braucht ihre Konten und Einstellungen. In der Cloud nennt `get_usage` kein Kontingent; der Befehl sagt es und verweist auf `list_events`.

- **Mehrere Abos** eines Anbieters brauchen eigene Namen: `--abo "Zweites Abo"`, je Abo ein Aufruf.
- **Kosten je Fachbereich** entstehen aus der Adresse seiner Sitzung (`fachbereich <id> --sitzung <adresse>`) und bleiben, wenn er eine neue beginnt. Gemessene Kosten ersetzen die Zahl aus `kosten`. Es sind Listenpreise, keine Rechnung.
- **Grenzen:** `vorhaben --wochengrenze 85` (`quotaLimit`, ohne Angabe 85) sagt, ab wie viel Prozent der Woche nichts Neues beginnt; ohne Angabe heißt die Grenze überall „Vorgabe, nicht vereinbart“. `vorhaben --kostengrenze 400` (`costLimit`, ohne Vorgabe) setzt die vereinbarten Kosten in US-Dollar: Ab drei Vierteln beginnt nichts Neues, bei der ganzen Summe hält alles an. Erreicht die Prognose die Grenze der Woche vor dem Zurücksetzen, warnt „Auffällig“ mit dem frühesten Zeitpunkt, auch wenn danach niemand mehr misst. Fehlt zu einer gesetzten Grenze die Messung, überhaupt oder seit dem Zurücksetzen, heißt sie ungeprüft.
- **Prognose:** aus mindestens zwei Messungen mit 30 Minuten Abstand; eine Reichweite ab fünf gebauten Tickets im gemessenen Zeitraum. Ist die letzte Messung älter als zwei Stunden, rechnet nichts weiter. Was da schon leer war, nicht reichte, über der Grenze lag oder sie vorher erreichen wird, bleibt es, bis das Fenster sich zurücksetzt.
- Das Kontingent gilt für das ganze Konto, auch für Arbeit außerhalb des Vorhabens.

## Prozess und Gesundheit

Unter der Kurzfassung zeigt der Block „Prozess“, wie Arbeit fließt: ein Wort für das Ganze, der eine Engpass und wer am Zug ist, der Weg der Pakete durch die sechs Stufen mit der Schleife zurück in die Behebung, dann höchstens fünf Kennzahlen, was stockt oder steht zuerst; der Rest und alle Definitionen sind eingeklappt, im PDF stehen sie am Ende. `zeigen` und `bauen` rechnen ihn, niemand pflegt ihn. Ohne Pakete fehlt er.

Grundlage ist die Git-Geschichte: Jeder Commit von `lauf.json` auf dem Branch, der hier ausgecheckt ist, und jeder Commit der Dateien der Fachbereiche ist ein Schnappschuss. Wer selten eincheckt, bekommt gröbere Zeiten; vorher `git fetch`. Was schon vor dem ersten Schnappschuss so war, heißt „mindestens“. Fehlt ein Branch, ist der Klon flach oder ein Stand nicht zu lesen, steht das als Satz darunter.

| Kennzahl | Was sie misst |
| --- | --- |
| Warten auf dich | Fragen, die etwas aufhalten, und wie lange die älteste wartet; gelb erst, wenn es stockt oder steht |
| Warten auf das Review | gelieferte Pakete ohne Urteil zu ihrem Commit, gegen `maxUnreviewed` und nach Zeit |
| Alter schwerer Befunde | wie lange der älteste offene P0 und P1 offen ist, nicht wie viele es sind |
| Nacharbeit | Runden je Paket. Das Wort zählt nur Runden wegen eines Befunds oder Urteils; neue Stände nach bestandener Prüfung stehen als Zahl daneben |
| Im Bau bis geprüft, bis freigegeben | Median und Spanne; unter drei Paketen nur die Werte |
| Fachbereiche | Alter der letzten Meldung gegen `staleHours`; ohne eigene Datei „meldet nicht selbst“. Liegt sie mehr als 15 Minuten in der Zukunft, gibt es keine Aussage |
| Im Bau, In Behebung, Freigabe, Übertragung | was dort liegt und am längsten wartet; steht beim Weg der Pakete und in der Tabelle je Stufe |
| Alle Befunde | wie viele offen, in Arbeit, geliefert und erledigt sind |

- **Worte:** „läuft“, „stockt“, „steht“ nach festen Schwellen, ohne genug Daten „noch keine Aussage“. Das gilt auch, wo nichts zu sehen ist, aber eine Laufdatei fehlt oder ein Befund nicht zu lesen ist: „keine“ steht nur mit Beleg da. Das Ganze ist das schlechteste Wort unter dem, was Arbeit aufhält: Antworten, Prüfung, schwere Befunde, Bau, Behebung, Freigabe, Übertragung.
- **Schwellen** stehen mit Grund in `prozess-schwellen.ts` und auf der Seite. Je Vorhaben ändert sie `vorhaben --schwellen '{"review":{"slow":3,"stop":10}}'` (`processLimits`): ab `slow` stockt es, ab `stop` steht es, in Stunden, bei `rework` in Runden, bei `load` und `departments` als Vielfaches von `maxUnreviewed` und `staleHours`. Namen: `user`, `review`, `load`, `p0`, `p1`, `rework`, `lead`, `released`, `departments`, `build`, `fix`, `release`, `transfer`, `recheck`.
- **Engpass** ist die Stelle, an der zusammen am längsten gewartet wird, wenn dort mehr kam als ging. „Kein Engpass“ ist eine gültige Antwort.

## Stand zur Freigabe und Übergabe

`cut` nennt den Stand, der zur Freigabe ansteht: `{ "milestone": "M1", "commit": "…", "state": "wartet auf die CI" }`, ohne `commit`, solange er nicht feststeht. Die Seite zeigt ihn als „Stand zur Freigabe“, je Meilenstein einmal; nennen ihn mehrere Dateien, gilt je Feld die spätere. `handover` ist die Übergabe an die nächste Sitzung, höchstens zehn Zeilen; sie erscheint nirgends. Beide stehen in der Datei eines Fachbereichs oder in `lauf.json`: `vorhaben` und `fachbereich` nehmen sie als `--freigabestand` und `--uebergabe`.

## Kurzfassung

Die drei Felder oben sind immer vollständig: Was weiter unten auf den Nutzer wartet oder den Prozess aufhält, rechnet das Werkzeug nach oben.

- **Wo du eingreifen musst:** höchstens vier Fragen, zuerst die ältesten, die etwas aufhalten, dann die Tickets für den Nutzer (`yours`) und die belegten, noch nicht übertragenen Tickets, die auf seine Abnahme warten. Beginnt `blocks` mit „nichts“, hält die Frage nichts auf und zählt auch im Prozess nicht. Fehlt `short`, steht dort der gekürzte Fragesatz.
- **Wo es hakt:** deine Sätze, die Zahl der offenen schweren Befunde, Fachbereiche, deren Stand hier fehlt oder in deren Datei ein Befund nicht ganz zu lesen ist, erreichte Grenzen, ein knappes Kontingent und der Engpass, außer er liegt beim Nutzer. Ohne deine Sätze stehen dort die schweren Befunde selbst.
- **Zustand im Kopf:** „Braucht dich“, wenn eine Frage oder ein Ticket für den Nutzer etwas aufhält, sonst „Angehalten“, sonst „Hakt“, sobald unter „Wo es hakt“ etwas steht, sonst „Läuft“.

`pruefen` und `bauen` nennen, was die Sätze schwer lesbar macht: Anrede in Sätzen, die auch im Bericht stehen, Branchnamen im Stand zur Freigabe, Pakete ohne Titel und lange Fragen ohne `short`. Hinweise, die nur die Pflege der Laufdateien betreffen, stehen auf der Seite eingeklappt in einer Zeile.

## Sätze mit Zahlen

Fortschritt, Übertragenes und Kontingent schreibt das Werkzeug selbst an den Anfang von „Wo wir stehen“. In `kurz` stehen darum nur Worte: `pruefen` und `bauen` melden Tickets, Meilensteine, Kriterien, Prozente und Dollar, die jemand von Hand nennt.

## Dieselbe Ausgabe noch einmal

`zeigen`, `bauen` und `pruefen` nehmen mit `--jetzt 2026-01-05T12:00:00Z` diesen Zeitpunkt statt der Uhr. Er gilt auch für Prozess und Kontingent. Gleiche Laufdateien, gleiche Commits und derselbe Zeitpunkt ergeben byteweise dieselbe `index.html` und denselben Text, auch mit anderer Zeitzone und Sprache. Das PDF gleicht Seite für Seite und in seinen Metadaten, solange es derselbe Browser schreibt. Zeitpunkte in den Laufdateien brauchen darum eine Zone (`Z` oder `+01:00`).

## Als Artefakt

`bauen` schreibt `index.html` und `leitstand.pdf` und nennt Adresse und Fähigkeiten. Beide Dateien gehen zusammen mit `publish_files` hinaus; die Adresse kommt einmal mit `vorhaben --seite <adresse>` in die Laufdatei. Der Nutzer antwortet mit Knöpfen, die Antworten liegen in der Datenbank des Artefakts: `db_list` mit `as_file` für `answers`, `steuerung` und `nachrichten`, dann `antworten <dateien>` (trägt Antworten und Tempo ein), zuletzt die ausgegebenen Quittungen mit `db_write`. Von mehreren Antworten auf eine Frage zählt die späteste. Eine Zeile, die der Befehl nicht versteht, nennt er mit ihrer Nummer. Steht in `lauf.json` schon eine andere, bleibt sie, und der Befehl nennt beide.

## PDF im Bericht

`leitstand.pdf` ist dieselbe Seite auf A4, ohne Knöpfe, ohne Anrede und ohne Hinweise an den, der den Leitstand pflegt, mit Ziel, Stand und Seitenzahlen; was die Seite einklappt, steht offen da, Zahlen je Stufe und Rechenwege am Ende. Es hängt sich an eine Mail oder einen Bericht wie jede Datei; aus dem Artefakt lädt der Nutzer es mit „Als PDF laden“. Die Sätze darin stammen aus `lauf.json`. Schreib sie darum so, dass sie auch jemand versteht, der das Vorhaben nicht kennt.
