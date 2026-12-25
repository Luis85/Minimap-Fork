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
| CI-Lauf | der jüngste Lauf der Prüfungen auf genau diesem Commit sein Tor bestanden hat, in einem der GitHub-Remotes. Antwortet eines nicht, heißt es `nicht geprüft`, außer `--ci` nennt den [Prüfstand](#im-fork). `Entwurf grün` zählt für den Schnitt; der Text nennt, was der Entwurf nicht fuhr, und dass er keinen Merge freigibt. Ein roter voller Lauf auf demselben Commit geht ihm vor; auch ein abgebrochener, dessen Tor schon fertig war oder dessen Jobs sich nicht lesen lassen; lässt sich ein Lauf davor nicht nachsehen oder läuft er noch, heißt es `nicht geprüft`. Fuhr der Lauf nur die Prüfung der Dokumente, der Schnitt bringt aber Code, heißt er `nicht geprüft` |
| Regeltests | sie in diesem CI-Lauf liefen, oder hier, wenn genau dieser Commit sauber ausgecheckt ist. Der Entwurf und der Lauf hier fahren nur die vier aus `check:push`; dann nennt der Hinweis „Übrige Regeltests“, dass die anderen fehlen |
| Keine Laufdatei | im Baum nichts unter `.scratch/*/factory/` liegt. Steht eine nur in der Geschichte, kommt ein Hinweis; das entscheidet der Nutzer |
| Pakete | jedes Paket, das im Commit steckt, „frei“ ist, mit vollem Hash seines letzten Merges; was sonst genügt, steht unter [Wenn „frei“ nicht für den letzten Merge gilt](#wenn-frei-nicht-für-den-letzten-merge-gilt). Nennt die Laufdatei keinen Commit davon im Schnitt, sucht der Befehl die Tickets des Pakets in den Commits seit der Basis und an ihrer Stufe. Beginnt ein Betreff mit einem davon, zählt er es dort auf (`kasse/04 und 05 gemergt`, `kasse/04–06`, `kasse/04..06`, `kasse/04/05`, `kasse/{04,05}`), heißt der gemergte Branch so (`pr-12/kasse-05-bon`) oder ist das Ticket gebaut oder geschlossen, besteht das Paket nicht. Nennt ein Commit es nur nebenbei (auch `kasse/04 (Bon) und 05`, `kasse 05`) oder ändert er nur Text, heißt das Paket mit offenem P0 oder P1 `nicht geprüft`, sonst steht es im Hinweis. Commits, die nur Markdown unter `.scratch/` ändern, tragen etwas nach und zählen nicht, außer das Ticket bringt selbst nur Text. Ohne Commit und ohne Ticket heißt es `nicht geprüft`; siehe [Pakete ohne Commit](#pakete-ohne-commit). Tragen zwei Tickets dieselbe Nummer, müssen Paket und Betreff den ganzen Namen nennen, sonst heißt es auch `nicht geprüft` |
| Offene P0 und P1 | keiner davon zu einem Paket im Schnitt offen ist. Pakete, die nicht darin stecken, nennt ein Hinweis mit ihren offenen Befunden: Nachsehen, ob das stimmt. Fehler, die [schon in main](#fehler-die-schon-in-main-stecken) stecken, können ausgenommen sein. Ist eine Laufdatei nicht ganz zu lesen, heißt „keine“ `nicht geprüft` |

Die letzten beiden brauchen `--laufdateien`. Ohne das Wort heißt das Ergebnis `unvollständig`, nie `bestanden`. Die CI liest der Befehl über `gh api`; ohne Zugriff steht dort `nicht geprüft`.

### Wenn „frei“ nicht für den letzten Merge gilt

Jeder dieser Wege nennt einen vollen Commit im Schnitt und deckt nur, was bis dahin am Paket kam. Das gilt auch für „frei“ zum letzten Merge. Was danach kommt, nennt der Text:

- Steht noch ein Merge in den Laufdateien, beginnt ein späterer Betreff mit einem Ticket des Pakets oder nennt er seinen Branch, besteht es nicht.
- Nennt ein späterer Commit ein Ticket, einen Befund oder das Paket nur lose (`Bon neu (kasse/05)`, `Befund K2 behoben`, `fix(drucker): …`, der Branch `drucker-befunde`), heißt es `nicht geprüft`. Ändert er nur Markdown, hält er nicht auf.

„hält“ zu einem Commit im Schnitt geht allen vor; gilt es einem Stand außerhalb, steht es im Text.

| Lage | Was genügt |
| --- | --- |
| Es ist schon übertragen | `release` mit allen drei „frei“ und `delivered`, beide mit demselben vollen Commit. Ein fehlendes oder gekürztes Urteil des Reviews hält dann nicht mehr auf. `delivered` setzt Release Readiness, sobald das Paket den Pull Request erreicht hat; es heißt nicht, dass es in `main` steckt, und der Befehl prüft diese Aussage nicht nach |
| Sein letzter Merge (`commit`) ist nicht eingetragen | „frei“ des Reviews; jedes seiner Tickets hat einen Merge, oder es hat keine Tickets. Der Text sagt, dass der Merge fehlt |
| Nur ein Teil steckt darin, der Rest gehört zu einem späteren Meilenstein | ein eigenes Urteil des Reviews über diesen Teil, `cutReview: { "verdict": "frei", "commit": "…" }`. Prüfte das Review den Schnitt als Ganzes, darf es ihn selbst nennen; dann kommt nichts mehr danach. `review` bleibt dem ganzen Paket. Der Text nennt die Commits, die fehlen; offene P0 und P1 des Pakets halten weiter auf |

### Commits, die ein Ticket nur nennen

Ein Entwurf, eine Einordnung oder ein Abgleich beginnt oft mit einem Ticket, das erst später gebaut wird, und mancher Commit nennt ein schon geprüftes Paket nur nebenbei. Der Befehl nennt dann die Commits. Hast du nachgesehen, dass sie am Paket nichts ändern, trägt sie der Merge am Paket ein:

```sh
npm run leitstand -- paket bon --nur-genannt <commit> --nur-genannt <commit>
```

`namedOnly` gilt nur für dieses Paket und nur für diese Commits; sie stehen beim Paket oder, wenn es nicht im Schnitt steckt, im Hinweis „Nicht in diesem Commit“. Beginnt der Betreff mit einem Ticket des Pakets oder nennt er seinen Branch und ändert der Commit mehr als Markdown und Tests, zählt er trotzdem: Dann steckt ein Teil des Pakets im Schnitt, und der braucht ein Urteil. Gegen die Stufe im Ticket hilft der Eintrag nicht.

### Fehler, die schon in main stecken

Ein P0 oder P1 hält auf, auch wenn der Umbau ihn nicht verursacht hat. Will das Vorhaben solche Fehler getrennt beheben, entscheidet das der Nutzer; dann gilt es für den ganzen Lauf:

```sh
npm run leitstand -- vorhaben --schon-in-main Hinweis
```

Das Review setzt dazu am Befund `"inMain": "kasse/09"`, das Ticket, das ihn behebt. Es muss offen sein. Steht es im Schnitt, gilt sein Zustand dort; sonst muss es auf jedem Branch offen sein, der es kennt und den `lauf.json` als `stand` oder für einen Fachbereich nennt. Tragen mehrere Tickets die Nummer, nenn den ganzen Namen. Ein Ticket, das der Schnitt selbst baut, zählt nicht: eines aus einem Paket, das darin steckt, außer alle seine Merges kommen erst später, und eines, das ein Commit im Schnitt laut Betreff bringt. Nennen mehrere Dateien den Befund offen mit Schwere, müssen alle dasselbe Ticket nennen. Dann steht er namentlich im Hinweis „Schon in main“. Ohne die Einstellung (`inMainFindings`, Vorgabe „hält auf“), ohne das Feld oder ohne das Ticket hält er auf; was nur im Titel steht, zählt nie. Was der Umbau verursacht oder verschlimmert, bekommt das Feld nicht.

### Pakete ohne Commit

Trag zu jedem Paket beim Anlegen die geplanten Tickets ein. Hat es keine, sagt ein Eintrag von Hand, warum es fehlen darf:

```sh
npm run leitstand -- paket bon --schnitt "ohne Ticket"
npm run leitstand -- paket bon --schnitt außerhalb
```

`ohne Ticket` sagt nicht, wo das Paket steckt. Es gilt darum nur, solange das Paket nicht begonnen ist: Die Laufdateien nennen weder `started` (es gilt, sobald ein Eintrag es setzt) noch Prüfung, Freigabe, Übertragung oder einen Befund daran, auch keinen leichten oder erledigten. Danach heißt das Paket `nicht geprüft`, bis sein Commit eingetragen ist (`--commit`) oder jemand für diesen Schnitt `außerhalb` setzt. `außerhalb` heißt: nicht in diesem Schnitt. Prüfe den Eintrag vor jedem Schnitt neu; der Hinweis „Nicht in diesem Commit“ nennt jedes Paket, das sich darauf stützt. `--schnitt ""` löscht ihn. Er ersetzt nur fehlende Tickets und zählt nicht, wenn

- das Paket Tickets oder einen Commit hat; der Hinweis sagt es dann dazu,
- ein Betreff im Schnitt einen Branch nennt, der wie das Paket heißt: Dann gehört der Commit an das Paket. `geteilte-domaene/13` nennt nicht das Paket `geteilte-domaene`, wenn es dieses Ticket im Stand oder in den Laufdateien gibt; sonst liest der Befehl es als Branch des Pakets, wie `drucker/2`,
- ein P0 oder P1 dazu offen ist.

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
