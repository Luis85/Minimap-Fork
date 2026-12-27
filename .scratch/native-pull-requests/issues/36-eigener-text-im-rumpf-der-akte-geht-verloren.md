# 36: Eigener Text im Rumpf einer PR-Akte geht verloren oder verdoppelt sich

**What to build:** Schreibt `pr-record.mjs` einen Datensatz unter `.minimap/pull-requests/` neu, fehlen danach eigener Text unter „Kommentare auf GitHub“ und eine eigene erste Überschrift. Steht in der Beschreibung ein Abschnitt `## Kommentare`, kommt er mit jedem Abgleich ein weiteres Mal dazu, in Minimap mit jedem Übernehmen.

**Type:** bug

**Status:** needs-triage

## Was passiert

Schreibt `pr-record.mjs` einen Datensatz unter `.minimap/pull-requests/` neu, fehlen danach eigener Text unter „Kommentare auf GitHub“ und eine eigene erste Überschrift. Steht in der Beschreibung ein Abschnitt `## Kommentare`, kommt er mit jedem Abgleich ein weiteres Mal dazu, in Minimap mit jedem Übernehmen.

Jeder Schritt meldet Erfolg (Exit 0) und erwähnt nichts davon. Im Einzelnen:

- **Text unter dem Spiegel:** `--set` löscht den ganzen Abschnitt `## Kommentare auf GitHub` bis zur nächsten Überschrift mit `##`, also die gespiegelten Kommentare und alles, was jemand daruntergeschrieben hat. Die Kommentare bringt erst der nächste Abgleich zurück, den eigenen Text nichts. `--sync` baut den Spiegel neu und löscht den eigenen Text ebenso. Minimap behält den Abschnitt beim Stufenwechsel.
- **Umbenennen:** Heißt eine Akte nicht nach ihrer ID, benennt `--migrate` sie um und schreibt dabei auch den Rumpf neu. Danach fehlt der ganze Abschnitt `## Kommentare auf GitHub` samt eigenem Text, und die erste Überschrift ist der Titel. Das trifft jede Akte der Fassung 1 (`7-alt.md`), ebenso eine der Fassung 2 oder 3 unter fremdem Namen.
- **Erste Überschrift:** Beginnt der Rumpf mit einer Zeile `# `, ersetzen `--set`, `--sync` und Minimap sie durch den Titel, auch wenn dort etwas anderes stand. Steht davor schon Text, bleibt sie stehen, und der Titel kommt zusätzlich darüber.
- **Verdoppelung:** Enthält die Beschreibung auf GitHub `## Kommentare`, `## Übergaben` oder `## Mitarbeit`, steht der Text ab dort nach dreimal `--sync` dreimal in der Akte, samt allen Abschnitten danach. Ändert sich die Beschreibung auf GitHub, bleibt der alte Text neben dem neuen stehen. In Minimap geschieht dasselbe beim Übernehmen der Beschreibung von der Plattform und beim Speichern eines solchen Texts im Formular; als Beschreibung zeigt Minimap danach nur den Teil davor.
- **Weitere Überschriften:** Minimap trennt auch vor längeren Überschriften, die mit einem der drei Wörter beginnen, etwa `## Mitarbeit am Projekt`, `## Kommentare zum Code` oder `## Kommentare auf GitHub`, und verdoppelt ab dort ebenso. Das Skript trennt nur vor den drei genauen Überschriften und vor `## Kommentare auf GitHub`. Steht diese in der Beschreibung, bleibt ihr eigener Abschnitt einmal stehen, aber alle Abschnitte danach vermehren sich.

Ein Schritt, der die Beschreibung nicht neu setzt (`--set`, Stufenwechsel in Minimap), vermehrt nichts. `--triage` ersetzt nur den Kopf und lässt den Rumpf stehen, `--migrate` auch, solange die Datei schon nach ihrer ID heißt.

Ursache: `splitBody` in `scripts/lib/pr-record.mjs` verwirft die erste Überschrift und trennt die Beschreibung vor dem ersten Abschnitt, dessen Name zu den behaltenen gehört, ohne zu wissen, ob er aus der Beschreibung stammt. Beim nächsten Abgleich setzt `renderRecord` die ganze Beschreibung vor die behaltenen Abschnitte, und der Rest der alten steht noch einmal darin. `keptSections` lässt den Spiegel weg, und `update` in `.claude/skills/claim-pr/pr-record.mjs` übergibt beim Schreiben einen leeren, ebenso `migrateAll` beim Umbenennen. In Minimap trennt `parseRecord` in `src/main/pull-requests/records.ts` vor jeder Überschrift, die mit `## Kommentare`, `## Übergaben` oder `## Mitarbeit` beginnt, auch wenn nach einem Leerzeichen noch etwas folgt. `writeRecord` setzt die Teile wieder zusammen und behält den Spiegel.

## Was passieren sollte

Ein Schritt ändert in der Akte nur, was er setzt (so auch [31](31-stufenwechsel-stellt-alte-github-werte-her.md)). Wer mit `--set` die Stufe wechselt oder mit `--migrate` die Fassung hebt, ändert den Abschnitt „Kommentare auf GitHub“ nicht. Dieselbe Beschreibung noch einmal zu übernehmen, ändert am Rumpf nichts, gleich welche Überschriften sie enthält.

## Beantwortete Fragen

Der Nutzer hat die drei Fragen am 26. Dezember 2026 beantwortet (E306 im Plan `.scratch/architecture/specs/zielarchitektur.md`, `akte-eigener-text`):

1. Was geschieht beim Abgleich mit GitHub mit eigenem Text unter „Kommentare auf GitHub“? **Er bleibt immer stehen.** Erneuert wird nur, was von GitHub kommt.
2. Gehört die erste Überschrift dem Titel oder dem, der sie geschrieben hat? **Eine eigene erste Überschrift bleibt immer stehen.** Folgerung, nicht eigens gefragt: Gleicht die Überschrift dem bisherigen Titel, ist sie keine eigene und folgt einem neuen Titel wie heute.
3. Gehört ein Abschnitt wie `## Kommentare` oder `## Mitarbeit am Projekt` aus der Beschreibung des Pull Requests zur Beschreibung oder zu den Kommentaren der Akte? **Zur Beschreibung**, auch in der, die Minimap zeigt.

## Schritte zum Nachstellen

1. In einem leeren Ordner eine gültige Akte `.minimap/pull-requests/pr-x-1234567.md` der Fassung 3 mit `title: "Titel"` und `github: null` anlegen. Darunter `# Eigene Überschrift`, einen Absatz, `## Kommentare auf GitHub`, eine Zeile `- 2026-12-21 · kim · hallo` und den Absatz `Eigener Text`.
2. `node .claude/skills/claim-pr/pr-record.mjs --set --id pr-x-1234567 --stage design --dir <ordner>` ausführen: Exit 0. Der Abschnitt samt `Eigener Text` fehlt, die Überschrift heißt `# Titel`.
3. In einem zweiten leeren Ordner dreimal denselben Pull Request mit `--sync` abgleichen, dessen `body` auf stdin `## Kommentare` und darunter `Aus dem PR-Text` enthält: `Aus dem PR-Text` steht dreimal in der Akte.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr; die eigene Überschrift aus Schritt 1 steht nach Schritt 2 noch da.
  - Prüfung: standard · Tests über das echte Skript mit einer Datei · manual
- [ ] Nach `--set` mit jedem seiner Schalter und nach `--migrate`, auch wenn es die Datei umbenennt, steht der Abschnitt „Kommentare auf GitHub“ unverändert in der Akte, die gespiegelten Kommentare und eigener Text darunter, bei einer lokalen und einer mit GitHub verknüpften Akte. Ein späterer Abgleich legt keinen zweiten Spiegel an.
  - Prüfung: standard · Test je Schalter, dazu `--migrate` mit einer Akte der Fassung 1 namens `7-alt.md` und einer der Fassung 3 unter fremdem Namen; der Rumpf davor und danach verglichen · manual
- [ ] Gleicht das Skript denselben Stand mehrmals ab (`--sync` und der Aufruf mit PR ohne Schalter), ist der Rumpf nach jedem weiteren Mal derselbe wie nach dem ersten, gleich welche Überschriften die Beschreibung enthält und welche Abschnitte darauf folgen. Hat sich die Beschreibung geändert, steht nur die neue da.
  - Prüfung: review · Test je Überschrift, dreimal gleich und einmal geändert abgeglichen: `## Kommentare`, `## Übergaben`, `## Mitarbeit`, `## Kommentare auf GitHub`, `## Kommentare zum Code`, `## Mitarbeit am Projekt`, jede mit einem weiteren Abschnitt danach · manual
- [ ] Dasselbe gilt in Minimap beim Übernehmen der Beschreibung von der Plattform und beim Speichern im Formular.
  - Prüfung: review · Test über `createPullRequests` mit echter Datei, je Weg dreimal, mit denselben Überschriften · manual
- [ ] Zeilen, die schon in der Akte unter `## Kommentare`, `## Übergaben` und `## Mitarbeit` stehen und nicht aus der Beschreibung kommen, bleiben bei jedem dieser Schritte einmal erhalten.
  - Prüfung: standard · Dieselben Tests mit eigenen Zeilen in allen drei Abschnitten · manual
- [ ] Eigener Text unter „Kommentare auf GitHub“ steht nach jedem Abgleich unverändert und einmal in der Akte, auch wenn auf GitHub Kommentare dazukommen, sich ändern oder wegfallen. Erneuert werden nur die gespiegelten Kommentare (E306).
  - Prüfung: review · Test über das echte Skript mit eigenem Text und je einer dieser Änderungen, zweimal abgeglichen · manual
- [ ] Eine eigene erste Überschrift bleibt bei jedem Schritt stehen, im Skript und in Minimap, auch wenn sich der Titel ändert; es kommt keine zweite darüber (E306). Gleicht sie dem bisherigen Titel, ist sie keine eigene und folgt dem neuen (Folgerung, siehe „Beantwortete Fragen“).
  - Prüfung: review · Test je Schritt durch Skript und Minimap, mit gleichem und mit geändertem Titel, auch mit Text vor der Überschrift und mit einer Überschrift, die dem bisherigen Titel gleicht · manual
- [ ] Ein Abschnitt aus der Beschreibung gehört zur Beschreibung, gleich wie er heißt: Minimap zeigt ihn dort und nicht unter den Kommentaren der Akte, und Skript und Minimap lesen dieselbe Beschreibung (E306).
  - Prüfung: review · Test je Überschrift des dritten Kriteriums, dieselbe Akte mit beiden gelesen · manual

## Comments

26.12.2026 · Aus dem Review des Umbaus der Zielarchitektur (`.scratch/architecture/reviews/m2-akten.md` und `m2-akten-gesamt.md`, Branch `pr-369/reviews-m2`), dort Befund M2-37 (P1). Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) und im Umbau (`pr-369/stand-m3`, `259e0b62d`), beide Male mit demselben Ergebnis: das echte Skript mit Dateien für `--set`, `--sync`, `--triage` und `--migrate`; in Minimap `createPullRequests` mit echter Datei und echtem Git für Formular, Übernehmen und Stufe, ersetzt waren die gemeldete Git-Version und die Antwort der Plattform. Dass Minimap den Text unter dem Spiegel behält, ist mit `parseRecord` und `writeRecord` geprüft. Die Oberfläche ist nicht geprüft.

26.12.2026 · Genauer als der Befund: Der PR-Text verdoppelt sich nicht bei jedem Speichern, sondern bei jedem Schritt, der die Beschreibung neu setzt.

26.12.2026 · In den 66 Akten in `main` steht heute kein eigener Text unter einem der sieben Spiegel, keine abweichende erste Überschrift und kein doppelter Abschnitt `## Kommentare`.

26.12.2026 · Kein Blocker und kein vorhandenes Ticket: 27 und 32 gelten dem Kopf, 29 fehlerhaftem YAML, 31 den Werten von GitHub im Kopf, 33 mehreren Kopien. Der Test „spiegelt GitHub-Kommentare neu und lässt den Spiegel beim Lesen weg“ in `tests/unit/scripts/pr-record.test.ts` hält fest, dass `parseRecord` (im Umbau `parseRecordFile`) den Spiegel nicht zu den behaltenen Abschnitten zählt; wer das Ticket baut, muss ihn beachten.

26.12.2026 · Nach der Prüfung des Tickets ergänzt und nachgestellt, auf `main` (`b7c74b58d`) und im Umbau (`695e52bf1`) mit demselben Ergebnis: `--migrate` mit Umbenennen für die Fassungen 1, 2 und 3 und Text vor der ersten Überschrift über das echte Skript, die längeren Überschriften im Skript mit dreimal `--sync` und in Minimap nur mit `parseRecord` und `writeRecord`. Der Code der Akten ist im Umbau seit `259e0b62d` unverändert; die Aussagen oben gelten dort also weiter. In den 66 Akten in `main` steht keine der längeren Überschriften außer dem Spiegel selbst.

26.12.2026 · Der Nutzer hat die offenen Fragen beantwortet (E306, `akte-eigener-text`; „Empfehlung angenommen“ im Leitstand). Das letzte Kriterium verwies auf die Antworten und ist durch drei eindeutige ersetzt; Kriterium 1 nennt die Überschrift jetzt selbst. Woran Skript und Minimap eigenen Text und Abschnitte der Beschreibung erkennen, legt E306 nicht fest; das entscheidet der Bau. Der Status bleibt, die Freigabe liegt beim Nutzer.

27.12.2026 · Paket 02, E306. Vor der Behebung auf `82bea10a37` unter Linux mit `npx vitest run --maxWorkers=1` für `pr-record-rumpf`, `body-stays` und `pr-record-app` waren 72 von 75 Fällen rot (Exit 1). Auch einzeln waren der Stufenwechsel ohne Kennungszeile, der Abgleich mit eigenen Zeilen im Spiegel und das Übernehmen über `createPullRequests` rot (jeweils Exit 1). Ein weiterer Fall fand zweimal den falschen Vergleich mit dem Dateiende beim Umbenennen.

```text
Tests  72 failed | 3 passed (75)
AssertionError: expected '\n# Titel\n\n`pr-x-1234567` · noch ni…' to match /^\n# Eigenes Thema\n/
AssertionError: expected +0 to be 1 // Object.is equality
AssertionError: expected '\n# CSV\n\n`pr-csv` · [#42](https://g…' to be '\n# CSV\n\n`pr-csv` · [#42](https://g…' // Object.is equality
AssertionError: expected [ 'fremd-0042.md' ] to deeply equal [ '0042.md' ]
```

27.12.2026 · Der erste Nachlauf fand eine wandernde Prüfzeile beim Leeren des Spiegels und unvollständige Testdaten (fehlende Angaben zum Autor und Entwurf, Großschreibung des Zustands in der REST-Liste). Auch einzeln rot, nach Korrektur der Position und der Eingaben grün.

```text
Tests  30 failed | 57 passed (87)
AssertionError: expected undefined to be 'alt oben\n\n## Kommentare\n\nalt daru…' // Object.is equality
AssertionError: expected '#7 separat prüfen\n' to be '' // Object.is equality
+ <!-- minimap: GitHub -->
  Hier beginnt es
- <!-- minimap: GitHub -->
Tests  5 passed | 49 skipped (54)
```

27.12.2026 · Skript und App teilen sich die Regel in `src/shared/record-body.ts`. Die erste Überschrift folgt dem Titel nur, wenn sie ihm bisher entsprach. Bei einer mehrdeutigen Überschrift in der Beschreibung markiert ein Markdown-Kommentar ihr Ende. Der Spiegel merkt sich je Kommentar die Prüfsumme der geschriebenen Zeile. Alte Akten ohne Markierung erkennt der Abgleich am wiederkehrenden Text oder am alten Format mit GitHub-Kommentarlink. Bei unklarer Herkunft bleibt der Text erhalten. Das kann in einer alten Akte auch einen nicht mehr zuordenbaren Teil einer früheren Beschreibung oder eine alte Kommentarzeile ohne Link betreffen. Das Skript benennt auch Dateien um, deren Name bloß auf die ID endet. Die Vergleichstabelle in `pr-record-app.test.ts` fordert jetzt Übereinstimmung auch bei längeren Überschriften und Kennungen ohne `pr-`.

27.12.2026 · Unter Linux bestanden nach der Behebung 347 Tests in 14 Dateien mit `npx vitest run --maxWorkers=1` (Exit 0). Davon prüft `pr-record-rumpf.test.ts` 54 Fälle gegen das echte Skript mit Dateien. `body-stays.test.ts` prüft 21 Fälle über `createPullRequests` mit Dateien und nachgebildetem Git und Plattformdienst. In beiden Richtungen lesen App und Skript dieselbe Akte. Beim Umbenennen mit `--migrate` in Kopien aller 68 vorhandenen Akten blieb der Rumpf vollständig gleich. Zusätzlich bestanden 2.048 Folgen zu je fünf Abgleichen mit den reinen Funktionen im Speicher, mit umsortierten Abschnitten, verschiedenen Zeilenenden und gleichlautenden Kommentaren.

Formatierung, erzeugtes Projekt-Kit und gezielte Prüfungen mit ESLint und Oxlint bestanden. Einen zuerst von ESLint beanstandeten Testimport (`no-restricted-imports`, vier Ebenen) auf `@scripts` umgestellt. Die Paketprüfung und unabhängige Gegenprüfung stehen noch aus. Keine Prüfung am Fenster, gegen echtes GitHub, unter Windows oder macOS in diesem Schritt.

27.12.2026 · Nacharbeit zur Gegenprüfung auf `e4ca9e7651`. Alle sechs Befunde waren mit elf neuen Prüfungen am echten Skript und am Dienst rot. Auch einzeln waren die elf Fälle rot (jeweils Exit 1). Fünf weitere Prüfungen der gemeinsamen Leseregel und eine zur kopierten Spiegelmarke ohne Treffer waren ebenfalls vor der Behebung rot, auch bei der Wiederholung.

```text
Tests  11 failed | 75 skipped (86)
AssertionError: expected 'Text\n\n## Notizen\n\nAus dem PR\n\nE…' not to contain 'Eigene Ergänzung'
AssertionError: expected 'Text\n\n## Kommentare auf GitHub\n\n-…' to be 'Text' // Object.is equality
AssertionError: expected 2 to be 1 // Object.is equality
AssertionError: expected +0 to be 1 // Object.is equality
```

Eine unpassende Endezeile erlaubt keine Aufnahme privater Abschnitte in die Beschreibung. Auch längere Überschriften wie „Kommentare zum Code“ bleiben ohne Herkunftsbeleg lokal. Nach einer Umbenennung mit unklarer Zuordnung steht die von Hand geänderte Passage vollständig bei den eigenen Abschnitten. Dadurch kann ein Satz sowohl in der geholten Beschreibung als auch in der lokalen Fassung stehen. Bei identischen Abschnitten hält der Vermerk `auch lokal` die lokale Herkunft für spätere Änderungen fest. Bei mehreren Spiegelmarken zählt die Liste mit den meisten belegten Zeilen. Eine alte Linkzeile muss zum Projekt und zur Nummer des Pull Requests passen.

Nach der Behebung auf Linux mit einem Worker bestanden 149 Tests in sieben Dateien (Exit 0), darunter die 17 neuen Fälle. Die Hilfen aus der Gegenprüfung liefen ebenfalls erfolgreich, einschließlich aller fünf Dienstfälle und zweier Migrationen von Kopien aller 68 Akten mit unverändertem Rumpf. Format, Kit-Bau und gezieltes ESLint bestanden. Die unabhängige Nachprüfung und Gesamtprüfung folgen im Paket. Keine Prüfung am Fenster, gegen echtes GitHub oder unter Windows oder macOS in diesem Schritt.

27.12.2026 · Zweite Gegenprüfung, auf `ef5883472f` nachvollzogen. Vier zusätzliche Dienstproben zeigten beim Lesen die private Notiz in der Beschreibung. Nach dem Holen fehlte sie in der Akte. Die vier Proben aus dem Prüfbericht und 19 neue Regressionstests waren vor der Änderung auch einzeln mit Exit 1 rot. Fünf der neuen Fälle laufen über das echte Skript, acht über den Dienst mit Holen und Formular, vier über die gemeinsame Leseregel und zwei über die Spiegelregel mit jeweils abweichender Kennung oder abweichendem Projekt.

```text
Tests  13 failed | 3 passed | 84 skipped (100)
AssertionError: expected +0 to be 1 // Object.is equality
AssertionError: expected 'Text\n\n## Kommentare\n\nInterne Kopie' to be 'Text' // Object.is equality
AssertionError: expected 'Text\n\nNotizen\n\nLokaler Zusatz' to be 'Text' // Object.is equality
AssertionError: expected 2 to be 1 // Object.is equality
Tests  4 failed (4)
Tests  2 failed (2)
```

Die erste Korrektur bestand alle 168 Prüfungen in neun Dateien und die 800 Abgleiche der Gegenprüfung. Bei einem weiteren Versuch mit mehrfach erneut geteilter Spiegelüberschrift schlugen neun von 32 Schritten fehl. Zwei zusätzliche Tests waren auch einzeln mit Exit 1 rot. Beim ersten kamen zwei Leerzeilen hinzu, beim zweiten erschien die eigene Zeile zweimal (`AssertionError: expected 2 to be 1`). Neue Kommentare stehen jetzt hinter den vorhandenen lokalen Zeilen. Alle 32 Schritte und die 800 Abgleiche der Gegenprüfung bestanden anschließend.

Eine mehrdeutige Beschreibung trägt jetzt auch am Anfang eine Marke. Sie verbindet die Kennung der Akte mit dem Teil vor der ersten mehrdeutigen Überschrift und dem Teil bis zur Endezeile. Eine fremde Endezeile allein weist keinen Abschnitt als öffentlich aus. Selbst wenn die Überschrift weggefallen ist, bleibt der fragliche Teil lokal. Für den Spiegel gilt die Prüfsumme jeder Zeile nur zur Akte, Adresse und Nummer des Pull Requests. Ein zugleich lokaler Abschnitt und die aktuellen gespiegelten Zeilen erhalten nach dem Ersetzen der Beschreibung eine gemeinsame Überschrift. Alte Zeilen ohne Herkunftsbeleg bleiben vorsorglich in der Akte.

Eine weitere Gegenprobe kopierte den fremden Spiegel mitsamt Überschrift vor den hiesigen. Der eigene Kommentar stand danach zweimal da (`Tests  1 failed | 170 passed (171)`, einzeln wieder `AssertionError: expected 2 to be 1`, Exit 1). Unter mehreren Spiegeln sucht der Abgleich jetzt zuerst den belegten Abschnitt dieser Akte. Erst ohne passenden Herkunftsbeleg zählt eine alte Kommentarzeile mit Link auf denselben Pull Request.

Abschließend bestanden unter Linux mit `npx vitest run --maxWorkers=1` alle 171 Prüfungen in neun Dateien (Exit 0). Darunter sind 67 Fälle über das echte Skript und 33 Dienstfälle mit Dateien. Dazu bestanden die neun Dienstproben der Gegenprüfung. Deren Skripte zeigten die fremden Zeilen nach dem Abgleich weiterhin einmal, die Notiz nur lokal und beim Wechsel der Beschreibung einen aktuellen Spiegel. Zwei Migrationen von Kopien aller 68 Akten ließen die Rümpfe unverändert. Format, gezieltes ESLint, Kit-Bau und Vergleich der Kit-Prüfsumme bestanden. Git und Plattformdienst sind in den Dienstproben nachgebildet. Das Fenster, echtes GitHub, Windows und macOS wurden hier nicht geprüft. Die Gesamtprüfung und unabhängige Nachprüfung gehören zum Paket.

27.12.2026 · Nachprüfung auf `85bab2400a`. Übernimmt die Beschreibung erst die erste von zwei eigenen Zeilen und dann beide, ersetzte der Abgleich den ursprünglichen Umbruch durch eine Leerzeile. Beide Zeilen standen doppelt da. Beim Wechsel zu einer neuen Beschreibung blieb der Absatz getrennt. Das echte Skript meldete in der Gegenprobe zweimal `AssertionError [ERR_ASSERTION]: Fehlender Originalabsatz`. Beide Dienstproben (Holen, Formular) waren zusammen und einzeln rot, ebenso die sechs neuen Fälle zu den Überschriften. Mit Listen, Fließtext, einer folgenden Überschrift und sechs Kombinationen von Umbrüchen, Leerzeichen und Tabulatoren scheiterten 288 von 648 Übergängen.

Eine bereits vorhandene Zeile unter „Mitarbeit“ kam mit `--contributor` nochmals hinzu, wenn die Beschreibung sie inzwischen mitbenutzte. Das echte Skript zeigte den Fehler bei `--set` und `--sync` zusammen und einzeln. Alle genannten Fehler hatten Exit 1.

```text
Tests  2 failed | 9 skipped (11)
AssertionError: expected '---\nschema_version: 3\ncreated_at: 2…' to contain 'Meine Zeile eins\nMeine Zeile zwei'
Tests  6 failed (6)
Tests  2 failed | 5 skipped (7)
AssertionError: expected 2 to be 1 // Object.is equality
```

Der Abstand vor der Endezeile der geteilten Beschreibung bewahrt jetzt den ursprünglichen Trenner. Beim Verlängern und Kürzen werden beide Teile wieder genau damit verbunden. Der Eintrag zur Mitarbeit berücksichtigt die mitbenutzten lokalen Zeilen. Eine Zeile allein im öffentlichen Teil der Beschreibung gilt weiterhin nicht als Eintrag der Akte.

Abschließend bestanden unter Linux alle 180 Tests in zehn Dateien mit `npx vitest run --maxWorkers=1` (Exit 0), einschließlich der 648 Übergänge und beider Wege für die Mitarbeit. Die unabhängigen Prüfhilfen liefen mit allen elf Dienstfällen und allen drei Skriptproben erfolgreich. Die bisherigen 800 und 32 Abgleiche im Speicher bestanden weiterhin. Dieselbe kleine Aufrufprobe für `addLine` und `syncedBody` bestand unter strengem TypeScript gegen die Deklaration und in Node gegen die Implementierung. Format, gezieltes ESLint, Kit-Bau und Kit-Prüfsumme bestanden. Keine Prüfung am Fenster, gegen echtes GitHub oder unter Windows oder macOS in diesem Schritt. Gesamtprüfung und unabhängige Nachprüfung stehen aus.

27.12.2026 · Gegenprüfung 36c auf `10f15ab77d`. Alle acht roten Skriptproben und alle sechs roten Dienstfälle waren auch einzeln mit Exit 1 nachstellbar. Vor dem Ersetzen erschien eine eingerückte lokale Notiz in der Beschreibung, danach fehlte sie in der Datei. Weitere Fehler betrafen die eigene erste Überschrift, den Markdown-Umbruch mit zwei Leerzeichen, die Reihenfolge zweier eigener Abschnitte und das Erneuern kopierter oder unterbrochener Kommentarlisten. Acht neue Regressionstests scheiterten zusammen und einzeln ebenfalls mit Exit 1.

```text
Tests  6 failed | 11 passed (17)
AssertionError: expected 'Export\n\n  ## Kommentare auf GitHub\…' not to contain 'Privat'
Tests  8 failed | 14 skipped (22)
AssertionError: expected 'Text\n\n## Kommentare auf GitHub\n\n-…' to contain '- A  \n'
AssertionError: expected [ '# Neu' ] to deeply equal [ '   # Eigen' ]
```

Der gemeinsame Leser erkennt ATX-Überschriften mit bis zu drei führenden Leerzeichen. Den Abstand vor und hinter einer eigenen Zeile behält die Akte auch dann, wenn die Beschreibung einen Teil des Abschnitts mitbenutzt. Der Abgleich setzt die eigenen Abschnitte vor dem Erneuern des Spiegels wieder zusammen. Er braucht keine Hilfsüberschrift, die mit einer zweiten eigenen Überschrift verwechselt werden könnte. Reicht eine belegte Kommentarliste über eine neu eingefügte Überschrift hinaus, bleiben die eigenen Zeilen dazwischen stehen. Bei einer Kopie der früheren Liste in der Beschreibung gibt eine Länge am Vermerk `auch lokal` an, wie viel Text noch gemeinsam ist.

Die erste Korrektur bestand alle 188 Prüfungen in elf Dateien. Eine zusätzliche Prüfreihe zeigte in 512 von 3.216 Vergleichen eine Verdoppelung, wenn sich die Beschreibung über neue Kommentare hinweg bis zur nächsten eigenen Überschrift verlängerte. Außerdem verlor eine Beschreibung ohne Vorwort die Einrückung ihrer ersten Zeile. Die beiden neuen Prüfungen dazu scheiterten jeweils zweimal einzeln mit Exit 1.

```text
AssertionError: expected 2 to be 1
AssertionError: expected '## Kommentare auf GitHub\n\n  Notiz' to be '  ## Kommentare auf GitHub\n\n  Notiz'
```

Eine eingefügte Liste darf jetzt zwischen den beiden Abschnitten stehen bleiben, wenn die Prüfsumme der Beschreibung den Einschub eindeutig abgrenzt. Beim Lesen und Übernehmen bleibt auch die erste Zeile eingerückt.

Abschließend bestanden mit `npx vitest run --maxWorkers=1` unter Linux 123 Prüfungen in zehn Dateien, alle 17 Dienstproben der Gegenprüfung und die Skriptproben aus 36c. Alle 24 zuvor roten Fälle bestanden nach der jeweiligen Behebung auch einzeln. Dazu kamen die 3.216 Vergleiche, die 648, 800 und 32 früheren Abgleiche und zwei Migrationen mit je 68 unveränderten Rümpfen. Format, gezieltes ESLint, Kit-Bau und Vergleich der Prüfsumme bestanden. Die 67 Fälle in `pr-record-rumpf.test.ts` liefen im ersten Satz von 188 Tests, nach den beiden zusätzlichen Korrekturen nicht nochmals vollständig. Git und Plattformdienst sind in den Dienstproben nachgebildet. Keine Gesamtprüfung, Typprüfung, Prüfung am Fenster, gegen echtes GitHub oder unter Windows oder macOS in diesem Schritt.

27.12.2026 · Gegenprüfung 36d auf `fd3e8a696b`. Die sieben roten Proben zu Überschriften und unterbrochenen Listen, zwei zu Codebeispielen sowie die zehn Dienstfälle mit Holen und Formular waren unter Linux auch einzeln mit Exit 1 rot. Der Leser nahm einen privaten Abschnitt in die Beschreibung auf. Beim Abgleich gingen die Notiz, eine eigene Überschrift oder Zeilen aus dem Codebeispiel verloren. Eine zweite Spiegelüberschrift vor dem zweiten Kommentar ließ den ersten bis zum nächsten Abgleich stehen. Die eigene Notiz im gemeinsam genutzten Abschnitt blieb privat, aber die Folgezeile erschien doppelt. Zusätzlich ließ sich der letzte Fehler mit zwei Leerzeichen vor dem Umbruch nachstellen, der vorletzte mit alten Linkzeilen ohne Prüfmarke.

```text
Tests  10 failed (10)
AssertionError: expected 'Export\n\nKommentare auf GitHub\n----…' not to contain 'Privat'
AssertionError: expected '```\n\n# Eigener Titel\n\nExport' not to contain 'Eigener Titel'
AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
2 !== 1
```

Der gemeinsame Leser von Skript, Minimap und Projekt-Kit erkennt Titel und Abschnitte mit Rauten oder einer Unterstreichung. Bei den Namen zählen Hervorhebungen und verschiedene Leerzeichen gleich. In geschlossenen Codeblöcken bleiben Überschriften, Kennungen, Prüfmarken und Kommentarzeilen Beispiele. Ein offener Codeblock aus der Beschreibung darf die Grenze zu privaten Abschnitten nicht verschlucken. Bei der Suche nach belegten Kommentarzeilen gilt eine weitere eigene Überschrift nicht als Ende des Nachweises. Eine eigene Zeile und eine erneuerte Liste dürfen die gemeinsamen Zeilen an zwei Stellen trennen, wenn der übrige Text wieder die belegte Beschreibung ergibt.

Unter Linux bestanden mit `npx vitest run --maxWorkers=1` alle 217 Prüfungen in 14 Dateien, darunter 67 bisherige Fälle am echten Skript, drei neue dazu und 37 Dienstfälle. Die Skriptproben aus 36d, die 1.134 Varianten der geteilten Abschnitte und die früheren Reihen mit 3.216, 648, 800 und 32 Vergleichen waren grün. Das erzeugte Kit las in allen fünf Markdown-Proben nur „Text“. Formatierung, gezieltes ESLint, Kit-Bau und Vergleich der Prüfsumme bestanden. In einer ersten Prüfreihe bestanden außerdem alle 24 Kit-Tests und zwei Migrationen mit je 68 unveränderten Rümpfen. Danach wurden noch zwei Schleifen vereinfacht.

Die Erkennung folgt dem Aktenformat mit einer ersten H1 und H2 für die Abschnitte. Unterstrichene Überschriften haben eine Textzeile. Bei mehreren nicht eindeutig zuordenbaren Änderungen bleibt eine eigene Fassung vorsorglich lokal erhalten, dadurch können einzelne Zeilen zweimal erscheinen. In den Dienstfällen sind Git und Plattformdienst nachgebildet. Keine Gesamtprüfung, Typprüfung, Prüfung am Fenster, gegen echtes GitHub oder Azure, unter Windows oder macOS in diesem Schritt.

27.12.2026 · Nachprüfung auf `e4923da641`. Ein Beispiel am Ende des PR-Texts ohne schließende Zeile und eine erst später lokal angefügte Logprobe verschoben die Grenze nach unten. Beim nächsten Lesen gehörte die private Notiz zur Beschreibung und kam beim nachgebildeten Anbieter an. Beim nächsten Holen verschwand sie. Skript, Minimap und das erzeugte Kit erkennen die Grenze jetzt schon beim ersten Schreiben des offenen Beispiels.

Eine zweite Spiegelüberschrift zwischen zwei Kommentaren konnte eine selbst bearbeitete Linkzeile beim zweiten Holen verschwinden lassen. Steht die alte Marke erst hinter der zweiten Überschrift, gilt ihr Nachweis auch vor ihr. Verbleibende eigene Linkzeilen sind bei Bedarf mit einer leeren Marke geschützt. Bei weniger Kommentaren bleibt die neue Marke unmittelbar hinter dem letzten erneuerten Eintrag.

Eine geänderte Ticketauswahl löschte weitere Absätze, wenn die nächste Überschrift eingerückt, mit Tabulator geschrieben, hervorgehoben oder unterstrichen war. Auch Codebeispiele und Prüfvermerke gingen verloren. Der Dienst liest die Ticketauswahl über dieselben Abschnittsgrenzen wie die Beschreibung. Beim Abwählen einer reinen Ticketzeile entfällt die Zeile. Bei Verweisen in Sätzen und Prüfvermerken bleibt der Dateiname zur Zuordnung stehen. Ein beibehaltenes Ticket nimmt seinen Prüfvermerk beim Umordnen mit.

Vor der Korrektur scheiterten 24 von 36 Abgleichen mit offenen Codeblöcken und 58 von 84 Abgleichen mit bearbeiteten Links. Die Gegenbeispiele und die roten Dienstfälle wurden einzeln wiederholt. Ein Zwischenstand hängte ein vorangestelltes Ticket hinten an, auch das scheiterte zweimal einzeln. Nach der Korrektur bestanden beide Reihen, 1.620 Vergleiche mit geänderten Beschreibungen, die Nachstellung am Skript, das Lesen im Kit und die Dienstproben mit Dateien. Unter Linux bestanden im ersten Satz 153 Tests in 13 Dateien, nach der Ergänzung zu Prüfvermerken und Reihenfolge nochmals 93 in vier Dateien mit `npx vitest run --maxWorkers=1`. Kit-Bau, gezieltes ESLint, oxlint, Formatierung und `git diff --check` grün. Git und Anbieter waren in den Dienstproben nachgebildet. Noch keine Gesamtprüfung, kein Windows oder macOS in diesem Schritt.
