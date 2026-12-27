# 37: Zahlen im Kopf einer PR-Akte ändern beim Speichern ihre Schreibweise

**What to build:** Steht im Kopf eines Datensatzes unter `.minimap/pull-requests/` ein Wert ohne Anführungszeichen, der wie eine Zahl aussieht, schreibt ihn der nächste Schritt anders zurück: Aus `0042` wird `42`, aus `1.10` wird `1.1`. Im Skript trifft es auch bekannte Felder wie Branch und Titel; die Akte nennt danach einen anderen Branch.

**Type:** bug

**Status:** needs-triage

**Blocked by:** 27

## Was passiert

Steht im Kopf eines Datensatzes unter `.minimap/pull-requests/` ein Wert ohne Anführungszeichen, der wie eine Zahl aussieht, schreibt ihn der nächste Schritt anders zurück: Aus `0042` wird `42`, aus `1.10` wird `1.1`. Im Skript trifft es auch bekannte Felder wie Branch und Titel; die Akte nennt danach einen anderen Branch.

Die Schritte melden Erfolg, und die alte Schreibweise steht nirgends mehr; nur eine Zahl in einer Zuweisung bricht das Skript ab (siehe unten). Nachgestellt sind:

| In der Akte | Danach |
| --- | --- |
| `0042` | `42` |
| `1.10` | `1.1` |
| `1234e5` | `123400000` |
| `0x2A` | `42` |
| `+5` | `5` |
| `1e-3` | `0.001` |
| `12345678901234567890` | `12345678901234567000`, im Umbau (PR #369) stattdessen abgelehnt |
| `.inf` | im Skript auf `main` `Infinity`, für YAML ein Text statt einer Zahl; Minimap und der Umbau behalten `.inf` |
| `-0` | im Skript auf `main` `0`; Minimap und der Umbau behalten `-0` |

- **Skript:** `pr-record.mjs` ändert so jedes Feld, das ein Schritt behält, mit `--set`, `--sync`, `--triage` und `--migrate`. Aus `branch: 0042` wird mit `--set --stage design` `branch: 42`, aus `title: 1.10` wird `title: 1.1` und die Überschrift `# 1.1`. Ebenso geht es `base`, `worktree`, `arbeitsstand`, `created_at`, `collaborators` und dem Verweis `ref` eines Blockers, der ID mit `--migrate`.
- **Absturz bei Zuweisungen:** Steht in `assignees` oder in `pending_assignees` unter `claim` eine Zahl, etwa `- 0042`, bricht `--set` mit `TypeError: value?.toLowerCase is not a function` ab (Exit 1). Die Datei bleibt unverändert, die Meldung nennt weder sie noch das Feld. Im Umbau nennt sie die Datei.
- **Minimap:** Betroffen sind Felder, die Minimap beim Lesen nicht prüft: unbekannte, auch in `claim` und in einem Blocker, dazu `worktree` und `created_at`. Steht in `id`, `title`, `branch`, `base`, `arbeitsstand`, `assignees`, `collaborators` oder im `ref` eines Blockers eine Zahl, liest Minimap die Akte nicht und schreibt sie deshalb auch nicht.
- **Feldnamen:** Ein Feldname, der wie eine Zahl aussieht, ändert sich ebenso. Aus `1.10: "a"` und `0042: "b"` unter einem Feld werden `42` und `1.1`, im Skript wie in Minimap, und `42` rückt an die erste Stelle. Der Umbau lehnt eine solche Akte ab.

Minimap und das Skript setzen Texte selbst so, dass sie Text bleiben. Die Form entsteht von Hand, durch einen Agenten oder einen Formatierer.

Ursache: Beide lesen den Kopf mit `parse` als einfache Werte und schreiben ihn aus ihnen neu. Aus `0042` wird dabei die Zahl 42, und wie sie dastand, ist nicht mehr bekannt (`parseRecord`, `yaml` und `replaceFrontmatter` in `scripts/lib/pr-record.mjs`, `parseRecord` und `writeRecord` in `src/main/pull-requests/records.ts`). Im Umbau erkennt `readYamlHead` in `src/shared/yaml-head.ts` nur Zahlen, die JavaScript nicht genau hält; `0042` und `1.10` gelten dort als unverändert.

## Was passieren sollte

Ein Schritt ändert in der Akte nur, was er setzt (so auch [27](27-skript-verliert-felder-der-akte.md) und [31](31-stufenwechsel-stellt-alte-github-werte-her.md)). Eine Zahl, die er nicht setzt, steht danach Zeichen für Zeichen da wie vorher, ob als Wert oder als Feldname. Ein Text darf dabei Anführungszeichen bekommen, solange er derselbe Text bleibt; das gilt auch für `1_000`, das YAML als Text liest.

## Beantwortete Frage

Was bedeutet eine Zahl ohne Anführungszeichen in einem bekannten Textfeld, etwa `branch: 0042`? Der Nutzer hat das am 26. Dezember 2026 beantwortet (E307 im Plan `.scratch/architecture/specs/zielarchitektur.md`, `akte-zahl-als-text`): **Ein Wert nur aus Ziffern gilt als Text.** Der Branch heißt `0042`, Skript und Minimap finden die Akte darüber. Folgerung, nicht eigens gefragt: Für den Wert gelten dann dieselben Regeln wie für `"0042"` in Anführungszeichen, und Minimap zeigt die Akte.

Heute liest das Skript den Branch als Zahl 42. Ein `--sync` für den Branch `0042` findet die Akte deshalb nicht und legt daneben eine zweite an, auf `main` und im Umbau.

## Offene Frage

Für andere Schreibweisen einer Zahl in einem bekannten Textfeld, etwa `title: 1.10`, `arbeitsstand: 1.10` oder `branch: 1234e5`, hat der Nutzer am 27. Dezember 2026 dasselbe entschieden (E335): Sie gelten als Text, in Skript und Minimap gleich, und kein Schritt ändert ihre Schreibweise.

## Schritte zum Nachstellen

1. In einem leeren Ordner eine gültige Akte `.minimap/pull-requests/pr-x-1234567.md` der Fassung 3 mit `github: null` und `branch: 0042` anlegen, ohne Anführungszeichen.
2. `node .claude/skills/claim-pr/pr-record.mjs --set --id pr-x-1234567 --stage design --dir <ordner>` ausführen: Exit 0, in der Akte steht `branch: 42`.
3. In einem in Minimap geöffneten Ordner eine gültige Akte um das Feld `eigen: 1.10` ergänzen und in Minimap die Stufe ändern: Danach steht dort `eigen: 1.1`.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler nach (vor dem Fix rot) und ist nach dem Fix grün; die Schritte oben zeigen ihn nicht mehr.
  - Prüfung: standard · Je ein Test über das echte Skript und über `createPullRequests` mit echter Datei · manual
- [ ] Nach jedem Schritt, der eine vorhandene Akte schreibt, steht jede Zahl, die er nicht setzt, in derselben Schreibweise da: in einem unbekannten Feld auf jeder Ebene, auch in `claim`, in einem Blocker, in einer Liste und in `github`. Für bekannte Textfelder gilt das nächste Kriterium. Im Skript gilt das für `--set` mit jedem seiner Schalter, `--sync`, den Aufruf mit PR ohne Schalter, `--triage` und `--migrate`, in Minimap für jeden Schritt, der die Akte speichert.
  - Prüfung: review · Test je Schritt mit allen Schreibweisen der Tabelle, auch `-0` und `.inf`; für `12345678901234567890` gilt das eigene Kriterium unten · manual
- [ ] Kein Schritt macht aus einer Zahl in einem bekannten Textfeld, das er nicht setzt, einen anderen Wert, und keiner stürzt daran ab. Das gilt für `id`, `title`, `branch`, `base`, `worktree`, `arbeitsstand` und `created_at`, für die Einträge von `assignees`, `collaborators` und `pending_assignees` und für `ref` eines Blockers. Ein Wert nur aus Ziffern bleibt als Text mit denselben Ziffern stehen (E307), auch `12345678901234567890`. Bei jeder anderen Zahl bleibt entweder die Schreibweise stehen, oder die Datei bleibt bytegleich und die Meldung nennt sie.
  - Prüfung: review · Test je Feld mit `0042` und `1.10`, durch Skript und Minimap · manual
- [ ] Auch ein Feldname, der wie eine Zahl aussieht, ändert weder Schreibweise noch Platz. Entweder bleibt er stehen, oder die Datei bleibt bytegleich und die Meldung nennt sie.
  - Prüfung: standard · Test mit `1.10: "a"` und `0042: "b"` unter einem unbekannten Feld, durch Skript und Minimap · manual
- [ ] Skript und Minimap lesen einen Wert nur aus Ziffern in einem bekannten Textfeld als Text (E307): Mit `branch: 0042` heißt der Branch in beiden `0042`, beide finden die Akte darüber, und ein `--sync` für diesen Branch legt neben ihr keine zweite an. Jede andere Zahl in einem solchen Feld behandeln beide gleich.
  - Prüfung: review · Dieselbe Akte mit beiden gelesen, danach `--sync` für ihren Branch; dazu eine Akte mit `title: 1.10` · manual
- [ ] Eine Zahl, die JavaScript nicht genau hält, verändert kein Schritt; in einem bekannten Textfeld gilt sie als Text, wenn sie nur aus Ziffern besteht (E307).
  - Prüfung: standard · Test mit `12345678901234567890`; in einem unbekannten Feld ist behalten oder ablehnen beides recht · manual
- [ ] Was in Anführungszeichen steht, bleibt Text, und wiederholtes Speichern ändert keine Schreibweise.
  - Prüfung: standard · `"0042"` und `"1.10"` durch jeden Schritt, zweimal gespeichert · manual

## Comments

26.12.2026 · Aus dem Review des Umbaus der Zielarchitektur (`.scratch/architecture/reviews/m2-akten.md` und `m2-akten-gesamt.md`, Branch `pr-369/reviews-m2`), dort Befund M2-38 (P1). Der Fehler steckt schon in `main` und bekommt nach Entscheidung E279 ein eigenes Ticket. Die Freigabe des Tickets bleibt beim Nutzer.

26.12.2026 · Selbst nachgestellt auf `main` (`b7c74b58d`) und im Umbau (`pr-369/stand-m3`, `259e0b62d`). Skript, mit echten Dateien: die Schreibweisen der Tabelle von `0042` bis `1e-3` mit `--migrate`, `0042` und `1.10` auch mit `--set`, `--sync` und `--triage`, `12345678901234567890` mit `--triage`. Minimap: `0042`, `1.10` und `1234e5` nach einem Stufenwechsel über `createPullRequests` mit echter Datei und echtem Git, die übrigen und `claim` und Blocker nur mit `parseRecord` und `writeRecord`. Ersetzt war dabei die gemeldete Git-Version, die Oberfläche ist nicht geprüft.

26.12.2026 · Mit `branch: 0042` fehlt die Akte auf `main` in der Liste und zählt nur als nicht lesbar; im Umbau steht sie dort als ungültig mit Datei und Feld `branch`.

26.12.2026 · In den 66 Akten in `main` steht heute keine Zahl, die beim Speichern ihre Schreibweise änderte.

26.12.2026 · Blockiert durch 27: Auf `main` entfernen `--set` und `--sync` unbekannte Felder noch ganz, ihre Schreibweise lässt sich dort erst danach prüfen. Im Umbau ist 27 gebaut und steht in der Prüfspalte. Kein vorhandenes Ticket deckt den Fehler ab: 27 verlangt denselben Wert, nicht dieselbe Schreibweise, und 42 ist derselbe Wert wie `0042`. Verwandt ist [32](32-kommentare-im-kopf-der-akte-gehen-verloren.md): Auch die Kommentare gehen verloren, weil der Kopf aus einfachen Werten neu entsteht. Wer eines baut, prüft die Kriterien des anderen mit.

26.12.2026 · Nach der Prüfung des Tickets ergänzt und nachgestellt, auf `main` (`b7c74b58d`) und im Umbau (`695e52bf1`): die bekannten Textfelder mit `--set`, die ID mit `--migrate`, Zuweisungen mit `--set`, `.inf`, `-0`, `1_000` und die Feldnamen mit `--migrate`; Minimap durchweg nur mit `parseRecord` und `writeRecord`. `1_000` ist aus der Prüfzeile gestrichen: Der YAML-Leser hält es für Text, das Skript setzt es wie jeden Text in Anführungszeichen, der Wert bleibt gleich. Der Code der Akten ist im Umbau seit `259e0b62d` unverändert, und Ticket 27 steht dort weiter in der Prüfspalte.

26.12.2026 · Der Nutzer hat die offene Frage für Werte aus Ziffern beantwortet (E307, `akte-zahl-als-text`; „Empfehlung angenommen“ im Leitstand): Sie gelten als Text. Die Kriterien sind angepasst. Für Zahlen wie `1.10` in einem Textfeld bleibt sie offen. Der Status bleibt, die Freigabe liegt beim Nutzer.

27.12.2026 · Umsetzung E307 nach /36. Skript und Minimap lesen reine Ziffern in bekannten Textfeldern aus der YAML-Quelle und schreiben denselben Text zurück, auch bei mehr Stellen als JavaScript genau als Zahl hält. Andere Zahlenschreibweisen in diesen Feldern werden mit Datei und Feld bytegleich abgelehnt, solange die offene Frage nicht entschieden ist. Beim Schreiben fremde Zahlen und erhaltene Zahlenschlüssel in ihrer Schreibweise belassen. Würde sich der Platz eines Zahlenschlüssels ändern, bleibt die Akte bytegleich. Die bestehende Sperre für beschädigte Akten berücksichtigt auch einen weiterhin lesbaren Ziffernbranch.

27.12.2026 · Angepasste Testdaten nach E307: `tests/unit/main/pull-requests/files.test.ts` erwartet nun die ursprünglichen `1.10`, `1e3`, `0x1F` statt `1.1`, `1000`, `31`. `numbered-records.test.ts` prüft zusätzlich nach erneutem Lesen die numerischen Typen fremder Werte einschließlich `-0` und `.inf`. `tests/unit/scripts/pr-record-einzeln.test.ts` prüft die Ablehnung mit einem Abschnitt in `pending_assignees` statt mit `5`. Den Erfolg mit `5` und führenden Nullen prüft `pr-record-numeric-fields.test.ts`. Die entsprechenden Identitätstests `second-record.test.ts` und `pr-record-zweite.test.ts` erwarten für `branch: 12` nun den Text `12` statt eines fehlenden Branchs. `0012` belegt zusätzlich die genaue Schreibweise.

27.12.2026 · Nachprüfung auf dem zusammengeführten Stand. Die App prüft den geplanten Kopf vor Veröffentlichung oder Kopplung. Eine unzulässige Verschiebung eines Zahlenschlüssels nennt das Feld und die relative Akte am ausgelösten Vorgang. Die Position und Schreibweise zitierter Zahlenschlüssel bleiben ebenfalls erhalten. Verschachtelte Zahlenschlüssel, die sich beim Neuschreiben verändern würden, sperren die Akte mit Feld und Datei. Bekannte Textfelder werden nur in der beschriebenen Form gelesen, darunter die Identität einer Review in Fassung 1 und 3 und der Merge-Zeitpunkt bei der Migration. Ziffern in einer unerwarteten Liste bleiben Zahlen. Die Sperre einer beschädigten Akte erkennt den Branch auch im einzeiligen YAML-Kopf.

27.12.2026 · Gegenprüfung zum Lösen der Azure-Kopplung, Kriterium 4. Auf `8a40cbb637` unter Linux fehlten bei einem verschobenen Schlüssel `"1.10"` die Angaben zur Akte und zum Feld (`expected { reason: 'damaged' } to deeply equal { reason: 'damaged', damage: { …(3) } }`). Die Vorprüfung berücksichtigt jetzt das Entfernen von `azure_devops` und einen schon bekannten Merge. Sie stoppt vor der Interaktion, nennt Datei und Schlüssel und lässt die Bytes der Akte unverändert. Bleibt der Schlüssel an seinem Platz, gelingt der Wechsel von Fassung 4 auf 3. Bei einem zusammengesetzten Schlüssel auf oberster Ebene bezeichnet `$` die Wurzel des Kopfs in beiden Sprachen. Vorher stand auch im englischen Hinweis `(Kopf)`.

27.12.2026 · Nach einem Listenabruf oder Abgleich während der Veröffentlichung zeigte das Fenster fälschlich „Eine andere Aktion läuft.“. Bei derselben Auswahl und Revision bleiben Datei und Feld am Vorgang sichtbar. Nach einer anderen Revision meldet das Fenster den veralteten Prüfstand. Nach einem Wechsel des Pull Requests verwirft es die verspätete Angabe auch bei der Rückkehr zur ersten Auswahl. Alle sechs Fehler waren vor der Änderung auch einzeln reproduzierbar. Geprüft mit echten Akten und simuliertem Plattformzugang sowie im eingebundenen Formular mit gesteuerten Antworten über den Vertrag. Vollständige Paketprüfung, echtes IPC, Windows und macOS sind in dieser Nacharbeit offen.

27.12.2026 · Weitere Gegenprüfung zu Kriterium 4 auf `b67b80939b` unter Linux. Nach einem Stufenwechsel mit `!!str 42` las eine YAML-Map in beiden Schreibern die Zahl 42 statt des Texts „42“. Bei `!!str 0042` und `!!str 1.10` verweigerte die App das Speichern mit `{ reason: 'invalid' }`, das Skript mit „die Kommentare oder Zahlenschreibweisen im Kopf ließen sich nicht mitnehmen“. Beide setzen nun Anführungszeichen um solche Textschlüssel. Zwei Stufenwechsel erhalten Schreibweise, Typ und Kommentar. Eine ausdrücklich als Ganzzahl gesetzte Kennung wie `branch: !!int 0042` fällt weiterhin nicht unter E307. Beide lassen die Akte bytegleich und nennen Datei und Feld. Die Sperre gilt für 0042, die Kennung 42 bleibt frei.

27.12.2026 · Stand ein Zahlenschlüssel vor der Zuordnung zu Azure, blieb der Merge in der Datei aus. Beim erneuten Lesen ergaben direkter Merge und Abgleich jeweils `expected false to be true`. Vor `ref` verhinderte der Schlüssel bei einem weiteren Blocker das Speichern mit `{ reason: 'damaged' }`, beim Ersetzen des Grundes im Skript mit „Der Zahlenschlüssel blocked_by.1.10 würde beim Schreiben seinen Platz ändern“. Die Schreiber erhalten jetzt die Reihenfolge aus der Datei, auch mit bekanntem Merge-Zeitpunkt und doppeltem Blockerverweis. Geprüft mit echten Akten und simuliertem Plattformzugang.

27.12.2026 · Kam ein schon laufender Listenabruf oder Abgleich nach der Ablehnung zurück, zeigte das Fenster beim neuen Titel noch die Datei und das Feld der alten Revision. Alle vier Fälle waren einzeln rot, im Formular und nach dem Wechsel in den Detailkopf. Jetzt steht dort bei einer anderen Revision „Prüfstand veraltet. Bitte neu laden.“. Bei derselben Revision bleiben die Angaben zur Akte sichtbar. Im ersten Testversuch fehlten Konto und Repository in der simulierten Antwort, wodurch der Knopf gesperrt war (`Unable to get .pr-panel .primary`). Mit den ergänzten Prüfdaten war der Fehler nachstellbar. Die 59 gezielten Fenstertests sind grün. Gesamtprüfung des Pakets, echte Plattformaufrufe und Electron-IPC sowie Windows und macOS sind in dieser Nacharbeit offen.

27.12.2026 · Nachprüfung der Kriterien 2, 4 und 5 auf `7a396417f9` unter Linux. Die App schrieb gültige explizite Schlüssel mit Zeilenumbruch oder 300-mal `\x39` als ungültige implizite Schlüssel. Der Leser meldete „Implicit keys need to be on a single line“ beziehungsweise die Grenze von 1024 Zeichen. Das Skript verweigerte den Stufenwechsel. Beide schreiben in diesen Fällen den gelesenen Schlüsseltext in einer Zeile mit Anführungszeichen. Die Prüfung vor dem Speichern weist einen beschädigten Kopf auch dann zurück, wenn er noch dieselben Werte zeigt.

27.12.2026 · Beim ersten von zwei gleichwertigen Blockern mit demselben Verweis stand der neue Grund nach `--block` beim Kommentar des zweiten. Das Skript übergibt jetzt die alten Listenplätze beim Schreiben. So bleiben auch `42` und `"42"` als Schlüssel unterscheidbar. Bei doppeltem Titel und `branch: !!int 0042` oder `!!int "0042"` erlaubte der Dienst für 0042 eine zweite Akte (`expected { value: true } to match object { reason: 'damaged', … }`). Das Skript hielt sie erst durch die Textsuche auf. Beide erkennen beim einzelnen Lesen des Felds 0042 als möglichen Namen. 42 bleibt für das ausdrückliche Anlegen frei. Der Abgleich legt bei unklarem Namen weiter keine neue Akte an (E296). Die 14 neuen Fehlerfälle waren einzeln rot, alle 91 Tests der drei geänderten Testdateien sind grün. Die offene Frage zu anderen Zahlenschreibweisen bleibt bestehen.

27.12.2026 · Die Nachprüfung umfasst zusätzlich 582 bestehende Tests für App und YAML, 299 Skripttests und 59 unabhängige Proben mit echten Dateien und simulierten Plattformantworten, alle grün. Der erste ESLint-Lauf mit 1200 MiB Heap scheiterte mit „Reached heap limit“ (Exit 134). Getrennt und mit 3072 MiB Heap für die Hauptprozessdatei war ESLint grün, ebenso oxlint, oxfmt und der Bau der unveränderten Kit-Vorlage. Gesamtprüfung des Pakets, echte Plattformaufrufe, Electron-IPC, Windows und macOS sind in dieser Nacharbeit offen.

27.12.2026 · Der Nutzer hat die offene Frage beantwortet (E335): Auch `1.10` und `1234e5` gelten in einem bekannten Textfeld als Text. Die vorläufige Ablehnung mit Datei und Feld entfällt. Wo ein Kriterium oben die Wahl zwischen gleicher Schreibweise und Ablehnung lässt, gilt jetzt die gleiche Schreibweise.
