# Befehle der Factory

`npm run factory` prüft, was in einem großen Vorhaben sonst nur als Satz in einem Auftrag steht: einen Branch vor der Übergabe (`liefern`) und einen Commit vor der Freigabe (`schnitt`). Beide lesen nur. Sie pushen, mergen und schreiben nichts, und sie fragen nichts auf der Konsole. Der Code liegt unter `scripts/factory/`.

| Exit | Heißt |
| --- | --- |
| 0 | bestanden |
| 1 | nicht bestanden, oder etwas ließ sich nicht prüfen |
| 2 | falscher Aufruf |

`--json` gibt das Ergebnis als JSON auf stdout aus; der Fortschritt steht auf stderr. Alle Hashes darin sind voll.

## liefern

```sh
npm run factory -- liefern pr-12/kasse-04 --basis origin/pr-12/stand
```

Der Branch ist ausgecheckt und committet. Als Erstes prüft der Befehl den Stand: Spitze des Branches ausgecheckt, Arbeitsbaum sauber, Basis enthalten, etwas Neues dabei. Stimmt das nicht, läuft nichts Schweres. Sonst laufen nacheinander:

| Prüfung | Kommt aus |
| --- | --- |
| ESLint der geänderten Dateien, Format, oxlint | `check:push` |
| `quality:static` | `npm run quality:static` |
| Typprüfungen, die eine geänderte Datei lesen | `npm run typecheck`; welche das sind, sagt TypeScript selbst (`--listFilesOnly`) |
| Betroffene Tests, Tests und Regeltests, die geänderte Dokumente lesen | die Prüfung eines Entwurfs in der CI (`scripts/lib/draft-tests.mjs`) |

Ändert der Branch nur Text und Bilder, laufen nur die Tests. Der Befehl wartet in der Warteschlange der Maschine, bis er Platz hat. Danach sieht er noch einmal nach, ob Branch und Arbeitsbaum unverändert sind.

**Wörter im Zettel**

- `bestanden`: gelaufen und grün. Fand Vitest keinen einzigen Test, steht dort `ausgelassen`.
- `rot`: ein Befund. Rote Tests stehen einzeln da. Der Befehl zieht keine bekannt roten ab.
- `abgebrochen`: Das System hat die Prüfung beendet, meist fehlte Speicher, oder das Werkzeug lief nicht. Das ist weder grün noch ein Befund: allein noch einmal starten.
- `ausgelassen`: lief nicht und steht darum auch in der ersten Zeile. Immer `quality:change`; auf einem Rechner mit höchstens 12 GB die Typprüfung der Oberfläche; bei einer Änderung, die fast die ganze Suite trifft (`src/shared`, Abhängigkeiten), alle Tests außer den direkt betroffenen; dazu die übrigen Regeltests, Browser und E2E. Ganz fährt sie erst die CI des bereiten Pull Requests. Geänderte Tests aus diesen Gruppen nennt der Zettel beim Namen; geänderte Regeltests laufen hier.
- `nicht nötig`: Die Prüfung liest keine der geänderten Dateien.

**Was er auflistet, ohne rot zu werden.** Wer übergibt, sagt zu jedem Punkt, warum er stimmt:

- entfernte und geänderte Zeilen von Zusicherungen, auch die erwarteten Werte darunter. `verschoben` heißt nur, dass dieselbe Zeile in derselben Datei an anderer Stelle neu steht. Geänderte Fälle in `it.each([…])` zählen dazu;
- neue `skip`, `only`, `todo`, `fixme`, `skipIf`, `runIf`, und Tests, die nach einer Umbenennung kein Lauf mehr findet;
- neue und entfernte Zeilen in Regel- und Ausnahmedateien, neue Listeneinträge in `tests/lint/`, neue Abschaltungen im Quelltext;
- offene Branches, die dieser enthält, auch in altem Stand, mit ihren offenen Befunden. Zweigen mehrere vom selben Commit ab und keiner endet dort, stehen alle da.

`quality:change` läuft einmal je Paket statt je Ticket: `npm run quality:change -- --base <ref>`. Gemessen am 25. Dezember 2026 mit vier Kernen, 15 GB und einem Worker brauchten zwei Lieferungen auf frischem Arbeitsbaum ohne es 5:09 und rund 6:45 Minuten, die zweite beim nächsten Mal 4:09; allein kostet es 20 bis 26 Sekunden. E2E laufen in der CI.

Einem Klon ohne ältere Geschichte (`--depth`) verweigern beide Befehle die Arbeit: Sie fänden enthaltene Branches nicht. Erst `git fetch --unshallow`.

Bei Grün steht am Ende der Push-Befehl. Ausführen darf ihn nur, wer dorthin pushen darf. Das Remote folgt Git (`branch.<name>.pushRemote`, `remote.pushDefault`, dann das Remote, auf dem der Branch unter seinem Namen liegt). Das Ziel-Repository `ziel` nennt er nie, auch nicht unter einem anderen Namen, einer anders geschriebenen Adresse oder als eine von mehreren Push-Adressen. Verglichen werden Besitzer und Name, gleich auf welchem Rechner; bleibt keines oder kommen mehrere infrage, steht dort `<remote>`.

## schnitt

```sh
npm run factory -- schnitt <commit> --basis origin/main --laufdateien [--ci <besitzer/name>]
```

Vorher `git fetch`. Der Commit muss nicht ausgecheckt sein.

| Prüfung | Besteht, wenn |
| --- | --- |
| main enthalten | die Basis zu `main` gehört und im Commit steckt; sonst nennt der Befehl die Merge-Probe. Lief `main` nach dem Schnitt weiter, nimm als `--basis` den Commit von `main`, den der Schnitt aufnahm: Dann hält nur eine Kollision auf |
| CI-Lauf | der jüngste Lauf der Prüfungen auf genau diesem Commit sein Tor bestanden hat, in einem der GitHub-Remotes. `Entwurf grün` zählt für den Schnitt; der Text nennt, was der Entwurf nicht fuhr, und dass er keinen Merge freigibt. Ein roter voller Lauf auf demselben Commit geht ihm vor; auch ein abgebrochener, dessen Tor schon fertig war oder dessen Jobs sich nicht lesen lassen; lässt sich ein Lauf davor nicht nachsehen oder läuft er noch, heißt es `nicht geprüft`. Fuhr der Lauf nur die Prüfung der Dokumente, der Schnitt bringt aber Code, heißt er `nicht geprüft` |
| Regeltests | sie in diesem CI-Lauf liefen, oder hier, wenn genau dieser Commit sauber ausgecheckt ist. Der Entwurf und der Lauf hier fahren nur die fünf aus `check:push`; dann nennt der Hinweis „Übrige Regeltests“, dass die anderen fehlen |
| Keine Laufdatei | im Baum nichts unter `.scratch/*/factory/` liegt. Steht eine nur in der Geschichte, kommt ein Hinweis; das entscheidet der Nutzer |
| Pakete | jedes Paket, das im Commit steckt, „frei“ ist, mit vollem Hash seines letzten Merges; mehr dazu unter [Wann „frei“ genügt](#wann-frei-genügt). Nennt die Laufdatei keinen Commit davon im Schnitt, sucht der Befehl die Tickets des Pakets in den Commits seit der Basis und an ihrer Stufe. Beginnt ein Betreff mit einem davon, zählt er es dort auf (`kasse/04 und 05 gemergt`, `kasse/04–06`, `kasse/04..06`, `kasse/04/05`, `kasse/{04,05}`), heißt der gemergte Branch so (`pr-12/kasse-05-bon`) oder ist das Ticket gebaut oder geschlossen, besteht das Paket nicht. Nennt ein Commit es nur nebenbei (auch `kasse/04 (Bon) und 05`, `kasse 05`) oder ändert einer, der damit beginnt, nur Markdown, heißt das Paket mit offenem P0 oder P1 `nicht geprüft`, sonst steht es im Hinweis. Wer es nebenbei nennt und nur Dokumente ändert, plant und baut nicht: Dann genügt immer der Hinweis, außer das Ticket bringt selbst nur Text. Mit offenem P0 oder P1 genügt dafür auch der Name des Pakets im Betreff, allein oder in einem längeren (`drucker-befunde`), den kein anderes Paket trägt. Commits, die nur Markdown unter `.scratch/` ändern, tragen etwas nach und zählen nicht, außer das Ticket bringt selbst nur Text. Ohne Commit und ohne Ticket heißt es `nicht geprüft`; siehe [Pakete ohne Commit](#pakete-ohne-commit). Tragen zwei Tickets dieselbe Nummer, müssen Paket und Betreff den ganzen Namen nennen, sonst heißt es auch `nicht geprüft` |
| Code ohne Paket | jeder Commit, der mehr als Dokumente und Tests ändert, zu einem Paket gehört. Die Zeile steht nur da, wenn einer übrig bleibt; mehr dazu unter [Code, den kein Paket nennt](#code-den-kein-paket-nennt) |
| Offene P0 und P1 | keiner davon zu einem Paket im Schnitt am Commit des Schnitts offen ist; ein seither [erledigter](#befunde-die-seither-erledigt-sind) kann es dort noch sein. Pakete, die nicht darin stecken, nennt ein Hinweis mit den Kennungen ihrer Befunde: Nachsehen, ob das stimmt. Fehler, die [schon in main](#fehler-die-schon-in-main-stecken) stecken, können ausgenommen sein. Ist eine Laufdatei nicht ganz zu lesen, heißt „keine“ `nicht geprüft` |

Die letzten drei brauchen `--laufdateien`. Ohne das Wort heißt das Ergebnis `unvollständig`, nie `bestanden`. Die CI liest der Befehl über `gh api`; antwortet eines der Repositorys nicht, steht dort `nicht geprüft`, außer `--ci` nennt den [Prüfstand](#im-fork).

### Wann „frei“ genügt

Das Review urteilt auf zwei Wegen, beide mit vollem Commit im Schnitt:

| Feld | Gilt für | Zählt, wenn |
| --- | --- | --- |
| `review` | das fertige Paket | es genau den letzten Merge nennt (`commit`) und alle Merges des Pakets im Schnitt stecken |
| `cutReview` | das, was vom Paket in diesem Schnitt steckt | immer, auch beim fertigen Paket. Nötig ist es, wenn ein Teil erst später kommt, der letzte Merge nicht eingetragen ist oder nach dem Urteil in `review` noch etwas dazukam. Der Text nennt, was fehlt |

Ein „hält“ zu einem Commit im Schnitt weist das Paket ab, gleich in welchem der beiden Felder und auch neben einem „frei“, bis das Review es ändert. Überschreibt eine spätere Laufdatei ein „hält“ mit „frei“, gilt das „frei“, und der Hinweis „Urteile widersprechen sich“ nennt beide; `pruefen` meldet es auch. Gilt das „hält“ einem Stand außerhalb, steht es im Text. Freigaben und Übertragung (`release`, `delivered`) ersetzen kein Urteil.

Beide nennen auch Tickets des Pakets, zu denen kein Merge eingetragen ist. Ob das Urteil sie meint, weiß das Review.

Für beide Wege stellt der Befehl dieselbe Frage: Was kam nach dem beurteilten Commit noch dazu? Ein Merge, der nur hereinholt, was in diesem Commit schon steckt, zählt nicht: Git mergt noch einmal und vergleicht den Baum. Bringt er eigenen Inhalt, etwa einen gelösten Konflikt, zählt er wie jeder andere.

- Steht noch ein Merge in den Laufdateien, beginnt ein späterer Betreff mit einem Ticket des Pakets oder nennt er seinen Branch, besteht es nicht. Ändert ein solcher Commit nur Markdown, zählt er wie einer, der es nur nennt, außer das Ticket bringt selbst nur Text oder der Betreff nennt den Branch des Pakets.
- Nennt ein späterer Commit ein Ticket, einen Befund oder das Paket nur lose (`Bon neu (kasse/05)`, `Befund K2 behoben`, `fix(drucker): …`, der Branch `drucker-befunde`), heißt es `nicht geprüft`. Ändert er nur Dokumente, steht er im Text und hält nicht auf.

Hat ein Paket keine Tickets und heißt wie eines (`kasse-06`), sucht der Befehl nach `kasse/06`.

Kennt Git einen Commit am Paket nicht, heißt es `nicht geprüft` und der Text nennt ihn: Erst `git fetch`; fehlt er dann noch, etwa nach einem Rebase, ist der Eintrag zu berichtigen.

**Der Ausweg für ein Paket:** Das Review prüft den Schnitt und setzt `cutReview: { "verdict": "frei", "commit": "<Commit des Schnitts>" }`. Danach kommt an diesem Paket nichts mehr, und auch ein unbekannter Commit hält es nicht mehr auf. Weiter halten nur ein „hält“ zu einem Commit im Schnitt, bis das Review es ändert, offene P0 und P1 und Code, den kein Paket nennt.

### Code, den kein Paket nennt

Was niemand einem Paket zuordnet, hat vielleicht niemand geprüft. Jeder Commit auf der Linie des Schnitts, der mehr als Dokumente und Tests ändert, braucht darum ein Paket, gleich wie fertig die Pakete sind: Er steht dort als Merge (`commit` oder `merges` an einem Ticket), oder sein Betreff bringt eines der Tickets und [kein fremdes daneben](#ein-fremdes-ticket-daneben). Sonst heißt es `nicht geprüft`, mit Hash und Betreff. Es genügt nicht, dass ihn ein Urteil, eine Freigabe, eine Übertragung oder `namedOnly` nennt. Was über einen Merge kam, steht nur mit diesem Merge da. Dokumente sind Markdown an der Wurzel, unter `docs/`, `.scratch/` und `.minimap/pull-requests/`; anderes Markdown, etwa ein Skill oder eine Vorlage unter `.minimap/templates/`, wird ausgeliefert und zählt nicht dazu.

Einen gemeldeten Commit trägst du unter `merges` am Ticket ein, nicht als `commit`: Der nennt nur den letzten Merge des Pakets, und für einen anderen gilt das „frei“ nicht mehr.

Ein Merge zählt auch dann als Code, wenn er welchen verwirft (`-s ours`, `-X ours`): Git mergt noch einmal, und was davon abweicht, gilt als seine Änderung. Weicht er nur in Dokumenten und Tests ab und bringt auch sonst keinen Code, hält er nicht auf. Bringt ein Merge ohne Paket nur Dokumente und Tests, sieht der Befehl trotzdem auf der Linie des geholten Standes nach: Hat dort jemand ohne Paket Code geändert, zurückgenommen oder verworfen, steht der Merge da und die Stelle dahinter (`darin …`). Einen Merge aus mehr als zwei Ständen kann Git nicht wiederholen, er braucht immer ein Paket.

Ohne Eintrag bleibt ein Merge ohne eigenen Inhalt, wenn auf der Linie des geholten Standes jeder Commit mit Code zu einem Paket gehört, aus `main` kommt oder in einem freien ganzen Schnitt steckt. Es gilt also dieselbe Frage wie auf der Linie des Schnitts. Sonst steht der Merge da und dahinter, was darin zu keinem Paket gehört (`darin …`). Bei einem Merge mit Code steht das nur da, wenn die Spitze des geholten Standes zu einem Paket gehört; fehlt es, kann trotzdem Code ohne Paket darin liegen. Ein „frei“ für die Spitze des Branches genügt nicht: Ob ein früherer Commit zum Paket gehört oder nur darunter lag, ist nicht zu sehen. Hat der Branch mehrere Commits, trag am Paket seine Tickets ein oder den Merge.

Der Stand darf nur mit `git merge --no-ff` wachsen. Rückt er auf einen Branch vor, wird dessen Linie zur Linie des Schnitts und verdeckt, was vorher darauf lag.

Hat das Review den Stand als Ganzes geprüft, trägt es das an einem eigenen Paket `schnitt-m<nummer>` ein, auch mit Zusatz (`schnitt-m1-rahmen`): `review` oder `cutReview` mit vollem Commit, kein „hält“, keine Tickets. Dieses „frei“ deckt allen Code bis zu seinem Commit; nur was danach kam, braucht ein Paket. Die Urteile über die einzelnen Pakete ersetzt es nicht.

#### Ein fremdes Ticket daneben

Bringt ein Betreff das Ticket eines Pakets, liest der Befehl auch den Rest. Der Commit gehört zu keinem Paket, wenn dort ein Ticket steht, das kein Paket nennt:

- in der Aufzählung am Anfang: `kasse/05 und 77 gemergt`, `kasse/05/77`, auch hinter einer Klammer (`kasse/05 (Bon) und 77 (Rabatt)`);
- weiter hinten mit einem Bereich, den es im Stand oder in den Laufdateien gibt, oder hinter dem Wort `Ticket`: `kasse/05: Bon, kasse/77: Rabatt`, `kasse/05 (Bon) sowie Ticket 77`;
- in einem Branch: `Merge branches 'kasse-05' and 'bon-neu'`, `Merge branch 'pr-12/kasse-05-kasse-77'`, außer das Ticket heißt selbst so.

Nicht als fremdes Ticket zählt, was in Klammern steht, das Ziel nach `in`, `into` oder `nach`, ein Verweis nach `siehe`, `see` oder `vgl.` und ein Befund in Großbuchstaben (`KASSE-7`). Ausgenommen ist nur das nächste Ticket, nicht eine ganze Aufzählung. Hinter einer Klammer sind auch `12 und 13 Zeilen` und `2/3` keine Tickets. Eine bloße Zahl mitten im Satz erkennt der Befehl nicht: In `kasse/05 Bon und 77 Rabatt` fehlt ihm der Bereich. Nenn jedes Ticket mit Bereich.

Trugen zwischen Basis und Schnitt mehrere Tickets dieselbe Nummer und nennt der Betreff nur sie, gehört der Commit zu keinem Paket, auch wenn eines davon inzwischen anders nummeriert oder gelöscht ist. Er gehört dazu, wenn alle diese Tickets im selben Paket stehen. Sonst hilft nur `merges`. Bekam ein Ticket nur einen neuen Namen, bei gleicher Nummer und mindestens 90 % gleichem Inhalt, zählt es einmal. Ersetzte ein anderes es unter derselben Nummer, zählen beide: Ein Branch kann älter sein als der neue Schnitt. Trug nur ein Ticket die Nummer, genügt sie; ein anderer Name dahinter (`kasse/05-befunde`) macht den Commit nicht fremd.

### Commits, die ein Ticket nur nennen

Ein Entwurf, eine Einordnung oder ein Abgleich beginnt oft mit einem Ticket, das erst später gebaut wird, und mancher Commit nennt ein schon geprüftes Paket nur nebenbei. Der Befehl nennt dann die Commits. Hast du nachgesehen, dass sie am Paket nichts ändern, trägt sie der Merge am Paket ein, in seiner eigenen Laufdatei:

```json
{ "id": "bon", "namedOnly": ["<commit>", "<commit>"] }
```

`npm run leitstand -- paket bon --nur-genannt <commit>` und `--teilpruefung` schreiben dasselbe nach `lauf.json`, für ein Vorhaben ohne eigene Dateien der Fachbereiche. `namedOnly` gilt nur für dieses Paket und nur für diese Commits; sie stehen beim Paket oder, wenn es nicht im Schnitt steckt, im Hinweis „Nicht in diesem Commit“. Beginnt der Betreff mit einem Ticket des Pakets oder nennt er seinen Branch und ändert der Commit mehr als Dokumente und Tests, zählt er trotzdem: Dann steckt ein Teil des Pakets im Schnitt, und der braucht ein Urteil. Gegen die Stufe im Ticket hilft der Eintrag nicht.

### Befunde, die seither erledigt sind

Es zählt, was am Commit des Schnitts offen war, nicht der Stand von heute. Das Review setzt darum mit `erledigt` auch `commit`, den Commit, mit dem der Befund behoben ist. War er nie ein Fehler, nennt es den Commit, auf dem es das festgestellt hat.

- Steckt der Commit im Schnitt, ist der Befund erledigt. Sonst hält er auf wie ein offener.
- Fehlt er oder kennt ihn Git nicht, heißt es `nicht geprüft`, bis das Review ihn einträgt. Fehlt er an einem P0 oder P1, nennt ihn auch `pruefen`. Nennt nur einen, wer den Befund behob, gilt der; der Hinweis „Behebung nicht vom Review bestätigt“ nennt Befund und Commit, denn das Review kann einen anderen gemeint haben.
- Liegt das Paket ganz außerhalb des Schnitts, steht der Befund mit seiner Kennung im Hinweis „Nicht in diesem Commit“.

### Fehler, die schon in main stecken

Ein P0 oder P1 hält auf, auch wenn der Umbau ihn nicht verursacht hat. Will das Vorhaben solche Fehler getrennt beheben, entscheidet das der Nutzer; dann gilt es für den ganzen Lauf:

```sh
npm run leitstand -- vorhaben --schon-in-main Hinweis
```

Das Review setzt dazu am Befund `"inMain": "kasse/09"`, das Ticket, das ihn behebt. Es muss offen und darf nicht gebaut sein; steht in Status oder Stufe ein Wort, das der Befehl nicht kennt, oder gar keines, heißt es `nicht geprüft`. Steht es im Schnitt, gilt sein Zustand dort; sonst muss es auf jedem Branch offen sein, der es kennt und den `lauf.json` als `stand` oder für einen Fachbereich nennt. Kennt Git einen dieser Branches nicht, heißt es dann `nicht geprüft`. Ist der Befund inzwischen erledigt und liegt jeder Commit seiner Behebung außerhalb des Schnitts, darf das Ticket auf den Branches geschlossen sein: Am Schnitt war der Fehler offen. Tragen mehrere Tickets die Nummer, nenn den ganzen Namen. Ein Ticket, das der Schnitt selbst baut, zählt nicht: eines aus einem Paket, das darin steckt, außer alle seine Merges kommen erst später, und eines, das ein Commit im Schnitt laut Betreff bringt. Ändert dieser höchstens Dokumente und Tests, zählt er nicht mehr, sobald er am Paket des Befunds unter `namedOnly` steht. Dasselbe gilt für einen Commit mit Code, der das Ticket oder den Befund nur nennt (`fix(kasse/09): …`, `K7 behoben`); bis dahin heißt es `nicht geprüft`. Dafür braucht der Befund ein Paket (`package`). Steckt ein Commit im Schnitt, der am Befund als Behebung steht (`commit`), hält der Befund auf, bis das Review ihn schließt; kennt Git einen solchen Commit nicht, heißt es `nicht geprüft`. Nennen mehrere Dateien den Befund offen mit Schwere, müssen alle dasselbe Ticket nennen. Dann steht er namentlich im Hinweis „Schon in main“. Fehlt die Einstellung (`inMainFindings`, Vorgabe „hält auf“) oder ein gültiges Ticket, hält er auf, auch wenn sein Paket außerhalb des Schnitts liegt: Was in `main` steckt, steckt in jedem Schnitt. Ohne das Feld ist er ein Befund wie jeder andere; was nur im Titel steht, zählt nie. Der Leitstand hält ein Paket wegen eines so ausgenommenen Befunds ebenfalls nicht auf; ob das Ticket trägt, prüft erst `schnitt`. Was der Umbau verursacht oder verschlimmert, bekommt das Feld nicht.

### Pakete ohne Commit

Trag zu jedem Paket beim Anlegen die geplanten Tickets ein. Hat es keine, sagt ein Eintrag von Hand, warum es fehlen darf:

```sh
npm run leitstand -- paket bon --schnitt "ohne Ticket"
npm run leitstand -- paket bon --schnitt außerhalb
```

`ohne Ticket` sagt nicht, wo das Paket steckt. Es gilt darum nur, solange das Paket nicht begonnen ist: Die Laufdateien nennen weder `started` (es gilt, sobald ein Eintrag es setzt) noch Prüfung, Freigabe, Übertragung oder einen Befund daran, auch keinen leichten oder erledigten. Danach heißt das Paket `nicht geprüft`, bis sein Commit eingetragen ist (`--commit`) oder jemand für diesen Schnitt `außerhalb` setzt. `außerhalb` heißt: nicht in diesem Schnitt. Prüfe den Eintrag vor jedem Schnitt neu; der Hinweis „Nicht in diesem Commit“ nennt jedes Paket, das sich darauf stützt. `--schnitt ""` löscht ihn. Er ersetzt nur fehlende Tickets und zählt nicht, wenn

- das Paket Tickets oder einen Commit hat; der Hinweis sagt es dann dazu,
- ein Betreff im Schnitt einen Branch nennt, der wie das Paket heißt: Dann gehört der Commit an das Paket. `geteilte-domaene/13` nennt nicht das Paket `geteilte-domaene`, wenn es dieses Ticket im Stand oder in den Laufdateien gibt; sonst liest der Befehl es als Branch des Pakets, wie `drucker/2`,
- ein P0 oder P1 dazu offen ist. Dann hilft, die Tickets des Pakets einzutragen oder seinen Commit, auch einen außerhalb des Schnitts.

Hängt an einem Paket ein offener P0 oder P1 und nennt die Laufdatei keinen Commit davon im Schnitt, heißt es außerdem `nicht geprüft`, sobald ein Commit im Schnitt

- diesen Befund nennt (`K2/K3 in den Umbau gemergt`, `FACTORY-49-55 behoben`),
- nur die Nummer eines seiner Tickets nennt (`12 und 13 gemergt`),
- im Betreff den Namen des Pakets als ganzes Wort nennt (`drucker gemergt`),
- einen Pull Request bringt, dessen Betreff kein Ticket nennt, das es im Stand oder in den Laufdateien gibt (`Bon drucken (#12)`, `Umstieg auf node/24 (#12)`). Das gilt auch, wenn er nur Text ändert; ausgenommen sind Commits, die nur Markdown unter `.scratch/` ändern. Ein Ticket nur im Text darunter genügt nicht.

Heißt ein Paket ohne Tickets wie ein Bereich und nennt ein Betreff ein vorhandenes Ticket daraus, heißt es `nicht geprüft`, bis seine Tickets eingetragen sind oder, ohne offenen P0 oder P1, `außerhalb` gesetzt ist.

Das gilt auch, wenn die Laufdatei einen Commit außerhalb des Schnitts nennt: Nach einem Squash oder Rebase ist es der alte. Findet Git nichts davon, steht das Paket mit seinen Befunden im Hinweis.

## Laufdateien

Beide Befehle lesen `lauf.json` vom jüngsten Branch `factory/<vorhaben>/art-director` und die Dateien der Fachbereiche, mit den Lesern aus `scripts/leitstand/`. Eine andere nennt `--lauf <datei>`. Im Arbeitsbaum suchen sie nicht: Dort gehört keine hin.

Liegen Branches mehrerer Vorhaben da, auch beendeter, wählen die Befehle keines. Hol dir dann die eigene Datei:

```sh
git show origin/factory/<vorhaben>/art-director:.scratch/<bereich>/factory/lauf.json > ../lauf.json
npm run factory -- schnitt <commit> --basis origin/main --lauf ../lauf.json
```

## Im Fork

Arbeitet das Vorhaben in einem Fork, ist `origin/main` dessen `main` und läuft nicht mit. Der Schnitt gälte dann gegen einen alten Stand. Richte das Ziel-Repository nur zum Lesen ein und nenne sein `main` als `--basis`:

```sh
git remote add -t main ziel <Adresse des Ziel-Repositorys>
git fetch --all
npm run factory -- schnitt <commit> --basis ziel/main --laufdateien --ci <besitzer/fork>
```

Der Befehl fragt sonst jedes GitHub-Repository der Remotes nach Läufen und urteilt nicht, solange eines nicht antwortet: Der jüngste Lauf könnte dort liegen. Laufen die Prüfungen nur im Fork oder darf `gh` das Ziel nicht lesen, sagt `--ci`, wo sie laufen. Dann zählt allein dieses Repository, und der Hinweis „Prüfstand“ nennt die anderen. Es muss eines der Remotes sein.
