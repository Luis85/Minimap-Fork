# 375: Jeder Chat wird einzeln gespeichert

**What to build:** Chats liegen einzeln vor. Ein großer Chat macht keinen anderen langsam, und beim Öffnen lädt Minimap zuerst nur das Ende.

**Type:** task

**Status:** ready-for-agent

**Blocked by:** 371

Verwandt: agent-providers/08 (Speicher mit SQLite) und 09 (Übernahme), daten-und-persistenz/07 (Wachstum)

Plan: [Eigene Daten zuerst](../specs/eigene-daten-zuerst.md)

## Befund

Alle Chats stehen in einer Datei und ganz im Speicher. Der Umfang wächst mit jeder Antwort, ohne Grenze. Für die Ablösung gibt es schon Vorarbeit: Ein Speicher mit SQLite und die rücksetzbare Übernahme sind laut agent-providers/08 und 09 gebaut und an künstlichen Profilen geprüft, normale Profile bleiben bei JSON.

## Vorher zu klären

- Passt die Vorarbeit noch zum heutigen Stand der Chats, und wer führt den Bereich: Remote Control oder die Zielarchitektur der Cloud?
- Ausgaben von Werkzeugen und Ziele von Dateiänderungen belegen zusammen rund 12 MB. Was davon braucht der Verlauf, was genügt gekürzt oder auf Abruf?
- Grenze für alte Chats: nichts ohne Zustimmung des Nutzers löschen.

## Abnahmekriterien

- [x] Eine Änderung in einem Chat liest und schreibt keinen anderen.
  - Prüfung: critical · Vertragstest · standard
- [ ] Ein Chat mit 15 MB öffnet am Handy mit seinem Ende in höchstens einer Sekunde; Älteres lädt beim Hochscrollen nach.
  - Prüfung: critical · Messung mit nachgebautem Bestand · Nutzer
- [x] Die Übernahme sichert zuerst den alten Bestand, prüft danach Zahl der Chats, Runden und Ereignisse und schaltet erst dann um. Ein Abbruch an jeder Stufe lässt den alten Bestand gültig.
  - Prüfung: critical · Tests mit Abbruch an jeder Stufe, Probelauf mit einer Kopie des echten Bestands · standard
- [x] Es gibt einen geprüften Rückweg auf die vorige App, der auch seitdem geschriebene Nachrichten mitnimmt.
  - Prüfung: critical · Test · standard
- [x] Ein beschädigter Chat ist als solcher benannt und hält keinen anderen auf.
  - Prüfung: critical · Test
- [x] Gelöscht wird nichts ohne Zustimmung des Nutzers, auch die Sicherung nicht.
  - Prüfung: critical · review

## Comments

- 29.12.2026, Projektleitung: Vorschlag: nach 0.1.0. Ein Wechsel des Speichers fasst alle Gespräche des Nutzers an; das gehört nicht kurz vor ein Release. 371 nimmt bis dahin den spürbaren Teil weg.
- 29.12.2026, Projektleitung: **Kommt in #372, Entscheidung des Nutzers:** „wir machen die besseren ladeansichten und die getrennten chats vor dem merge. UX/UI ist wichtig und blockiert, genau wie performance“ Mein Vorschlag „nach 0.1.0“ gilt nicht mehr.
- 29.12.2026, Projektleitung: **Zuerst ein kurzer Vergleich,** hier festzuhalten: die Vorarbeit mit SQLite (agent-providers/08, 09) oder eine Datei je Chat hinter demselben Speicherport. Maßstab: Sicherheit der Übernahme, Rückweg, Aufwand; nur ein Weg bleibt übrig. Die Antwort der Cloud zum Zielweg steht noch aus. Am Bestand des Nutzers wird erst umgeschaltet, wenn er in der Session, die einspielt, Ja gesagt hat.
- 29.12.2026, Projektleitung: **Antwort der Cloud** (Kanal, `20261229T003201-architekt-…` und `20261229T003038-leitung-…`), geschrieben vor der Entscheidung des Nutzers: SQLite bleibt der Zielweg, aber nicht wie in 08 und 09 gebaut, denn die führen ein zweites Register. Empfohlen ist der Umbau nach 0.1.0, geführt vom Session-Kern. Der Zeitpunkt ist durch den Nutzer entschieden: vor dem Merge.
- 29.12.2026, Projektleitung: **Mein Vorschlag für #372:** Der Port `NativeHistory` bekommt „diesen Chat speichern“ statt „alle ersetzen“ (Schritt 2 des Architekten), dahinter eine Datei je Chat im heutigen Format. Gründe: Das Format der Chats bleibt gleich, der Rückweg ist einfach (wieder zu einer Datei zusammenfügen), und SQLite kann später hinter denselben Port. Einwand des Architekten: viele Dateien, kein seitenweises Lesen, und später zieht der Bestand noch einmal um. Die Umsetzung prüft das und hält das Ergebnis hier fest, bevor sie baut.
- 29.12.2026, Projektleitung: **Bedingungen des Architekten, übernommen:** Ein Lauf startet erst, wenn die Nachricht bestätigt gespeichert ist. Nie überholt ein älterer Stand einen neueren. Beenden, Abmelden, Update und Absturz verlieren höchstens, was heute auch verloren ginge (250 ms). Das Register bleibt, wo es ist.
- 29.12.2026, Projektleitung: **Architekt und Leitung tragen den Weg mit** (eine Datei je Chat hinter dem Port, kein SQLite in #372). Verbindlich ist seine Nachricht `20261229T003643-architekt-375-…` im Kanal, vor dem Bau ganz lesen. Das Wichtigste: `save` nennt immer den Chat, `saveLinks()` ohne Angabe entfällt. Zurückgenommen wird nach Kennung, nicht das letzte Element. Nach dem Speichern Schreibrecht, Verbindung und Beenden noch einmal prüfen, bevor ein Lauf startet. Beenden wartet auf offenes Schreiben. Eine kaputte Datei betrifft nur ihren Chat und wird nie überschrieben. Umgezogen ist erst, was zurückgelesen und verglichen ist. Gelöschte Chats und vergessene Ordner verschwinden auch aus der alten Datei.
- 29.12.2026, Projektleitung: 371 und 375 als getrennte Commits. Die Cloud prüft 375 unabhängig vor dem Merge; dafür Commit und Basis nennen. An `ports/native-history.ts`, `sessions/native-*.ts` und `native-history*.ts` arbeitet dort niemand.
- 29.12.2026, Umsetzung: **Vergleich vor dem Bau.** Gemessen am Bestand des Nutzers, nur Zahlen: 26 Chats, 51,5 MB in einer Datei, der größte 15,3 MB, die nächsten 8,8 und 5,2 MB. Jede vollständige Sicherung liest die Datei vorher auch noch einmal ganz.

  | | Eine Datei je Chat | SQLite aus 08 und 09 |
  | --- | --- | --- |
  | Übernahme | Format der Chats bleibt; zurücklesen und vergleichen | zweites Format, zweites Register |
  | Rückweg | Dateien wieder zusammenfügen | eigener Export |
  | Seitenweise lesen | nein, ein Chat ganz | ja |
  | Aufwand vor dem Merge | überschaubar | Umbau des Registers |

  **Ergebnis: eine Datei je Chat,** wie von Architekt und Projektleitung vorgeschlagen. SQLite kann später hinter denselben Port.
- 29.12.2026, Umsetzung: **Zuschnitt, mit einer Abweichung zum Rat des Architekten:**
  - **Speichern bleibt synchron.** `save(eintrag)` und `remove(kennungen)` antworten, wenn die Datei liegt, ohne dazwischen zu warten. Damit gibt es die Stellen 2 bis 4 seiner Liste (Zurücknehmen, Prüfen vor dem Start, Beenden wartet) gar nicht erst. Zurückgenommen wird trotzdem nach Kennung. Der Preis: Schreiben hält den Hauptthread an. Darum schreibt eine laufende Antwort nur das neue Ende ihres Chats, wie heute, und der ganze Chat ist nur ab und zu dran. Die Dauer am 15-MB-Chat messe ich; liegt sie über 0,1 s, kommt sie hier zur Entscheidung.
  - **Je Chat** `native-chats/<Hash der Kennung>.json` und das Ende daneben. Letzte Wahl des Besitzers und Gerät stehen darin; deren eigene Dateien braucht nur noch der Rückweg.
  - **Kein Verzeichnis mit Zustand:** Welche Chats es gibt, sagt der Ordner. Daneben liegt nur die Marke des Umzugs.
  - **Die alte Datei ist die Sicherung.** Minimap schreibt sie nicht mehr, außer um gelöschte Chats und vergessene Ordner auch dort zu entfernen.
- 29.12.2026, Projektleitung: Vergleich angenommen: eine Datei je Chat. **Synchron speichern ist vorerst in Ordnung,** weil es drei Fehlerquellen spart; Maßstab bleibt A4 aus dem Plan, kein Stillstand über 0,1 s. Bitte mit dem Warten auf die Platte messen (`flush`) und auch, während die Platte beschäftigt ist, etwa bei der stündlichen Systemsicherung: Dort entscheidet nicht die Rechenzeit. Liegt ein Wert darüber, kommt das Schreiben des ganzen Chats aus dem Hauptthread, das kleine Ende darf synchron bleiben. Der Architekt bekommt die Abweichung vor dem Bau zu sehen.
- 29.12.2026, Projektleitung: **Leitung und Architekt stimmen dem synchronen Speichern zu.** Vor dem Bau lesen: Kanal, `20261229T030801-leitung-…` und `20261229T030849-architekt-…`. Verbindlich sind vor allem die Punkte zum Ende des Chats:
  - Jeder Eintrag im Ende trägt seine Nummer; was der ganze Chat schon kennt, wird beim Laden übergangen. Nichts erscheint doppelt.
  - Nach einem Absturz fällt höchstens die abgeschnittene letzte Zeile weg. Passt das Ende nicht zum Chat, wird es beiseitegelegt, nicht gelöscht.
  - Die Nachricht des Nutzers liegt auf der Platte, bevor sie an den Anbieter geht.
  - Gelöscht wird zuerst aus der alten Datei, dann Ende und Chat.
  - Der ganze Chat wird nach dem Ende eines Laufs geschrieben, nicht vor dem Senden.
  - Es zählt der schlechteste Wert. Dauert ein Schreiben im Betrieb über 0,1 s, steht das ohne Inhalt im Protokoll. Windows mit Virenschutz messen oder hinschreiben, dass es nicht gemessen ist.
  - „Synchron“ gilt für diese Ablage und ist keine Zusage des Ports; ein Satz dazu in `native-turns.ts`.
- 29.12.2026, Umsetzung: **Gemessen, mit Warten auf die Platte** (erfundene Chats, 12 bis 15 Durchgänge, ext4; „beschäftigt“: daneben schreibt ein zweiter Prozess ständig 400-MB-Dateien). Jeweils Mitte / längster Wert für das Schreiben, dazu das Umwandeln in Text:

  | Größe | Umwandeln | Schreiben, ruhig | Schreiben, beschäftigt |
  | --- | --- | --- | --- |
  | 0,1 MB | 0 / 9 ms | 6 / 6 ms | 17 / 25 ms |
  | 1 MB | 2 / 5 ms | 10 / 14 ms | 12 / 21 ms |
  | 5 MB | 9 / 22 ms | 20 / 30 ms | 37 / 59 ms |
  | 16 MB | 22 / 47 ms | 33 / 45 ms | 67 / 118 ms |

  Der ganze 16-MB-Chat hält damit bei beschäftigter Platte bis rund 165 ms an, zu viel. **Darum geändert:** Das kleine Ende bleibt synchron und ist die Zusage „gespeichert“. Den ganzen Chat schreibt Minimap danach außerhalb des Hauptthreads; dort bleibt nur das Umwandeln, bis 47 ms. Einen neuen, noch kleinen Chat schreibt es gleich ganz.
- 29.12.2026, Umsetzung: **Für den Architekten, vor dem Bau:**
  - **Kein Verlust beim Wechsel:** Bevor der ganze Chat hinausgeht, schreibt Minimap das Ende so, dass es zum alten und zum neuen Stand passt (es nennt beide Fassungen). Bricht Minimap vor, während oder nach dem Umbenennen ab, passt das Ende immer. Beenden muss auf nichts warten.
  - **Kein Überholen:** je Chat höchstens ein ganzes Schreiben zugleich; was inzwischen dazukommt, steht im Ende.
  - **Name und Ordner stehen vorn in der Datei.** So lässt sich auch ein abgeschnittener Chat benennen, ohne ein zweites Verzeichnis.
  - **Gelöschte Chats** merkt sich die Marke des Umzugs mit ihrer Kennung. Darum kehren sie auch dann nicht zurück, wenn das Bereinigen der alten Datei scheitert oder eine ältere App sie noch hat.
- 29.12.2026, Umsetzung: **Angehalten bis zur Antwort des Architekten.** Ich hatte schon begonnen, bevor ich die Bitte las, zu warten. Der Stand liegt nur örtlich (`halt/372-375`, `95616daf6f`), ist nicht gepusht und lief nie an echten Chats. Von 22 neuen Tests sind 4 noch rot und ungeklärt; Anzeige, Rückweg und Probe an einer Kopie fehlen. Beim Schreiben wurde der Entwurf an vier Stellen genauer, bitte mit prüfen:
  - **Zwei Plätze für das Ende** statt eines Endes mit zwei Fassungen (`<Name>.1.json`, `<Name>.2.json`). Jedes nennt die eine ganze Fassung, auf die es folgt. Das Ende zur neuen Fassung liegt auf dem anderen Platz, bevor sie die vorige ersetzt. So gibt es bei einem Abbruch immer ein gültiges Paar.
  - **Der ganze Chat entsteht in Teilen** von etwa 0,5 MB, dazwischen kommt anderes an die Reihe. Auch das Umwandeln hält so nicht am Stück auf.
  - **Der Stand des Umzugs** liegt als `stand.json` im Ordner `native-chats/`, nicht daneben, damit eine Kopie des Ordners vollständig ist. Er nennt vor dem Umzug, dass er läuft. Fehlt er oder ist er kaputt, gelten die vorhandenen Chatdateien, und nichts gilt als gelöscht.
  - **Hat eine ältere App einen Chat gelöscht,** an dem hier niemand weitergearbeitet hat, verschwindet er auch hier. Ging er hier weiter, bleibt er. Das steht so nicht im Zuschnitt.
- 29.12.2026, Projektleitung: Die vier Punkte liegen beim Architekten. Zum letzten gilt bis zu seiner Antwort: Fehlt ein Chat nur in der alten Datei, bleibt er hier erhalten. Im Zweifel behält Minimap einen Chat.
- 29.12.2026, Projektleitung: **Architekt und Leitung stimmen zu, der Bau kann weitergehen.** Wortlaut im Kanal: `20261229T033940-leitung-…`, `20261229T034013-leitung-…`, `20261229T034019-architekt-…`, `20261229T034131-architekt-…`. Verbindlich:
  - **Laden als Kette:** ganzer Chat, dann beide Enden nach fortlaufender Nummer; übergangen wird, was der Chat schon enthält. Der ganze Chat nennt vorn seine letzte Nummer. Fehlt eine Nummer: beiseitelegen, Chat bis dahin zeigen, nichts überschreiben.
  - **Zwei Plätze, nie ein drittes Ende.** Der alte Platz wird erst wieder benutzt, wenn der neue Chat samt Umbenennen sicher liegt, auch nach mehreren Fehlversuchen.
  - **Festgehaltener Stand:** Der ganze Chat beginnt nur, wenn dort kein Lauf arbeitet. Fertiges wird nie an Ort und Stelle geändert. Titel, Archiv, Post, Übergaben, Verdichtung, Rechte, Rückfragen und eine zurückgenommene Nachricht bekommen eigene Einträge im Ende.
  - **Löschen während des Schreibens:** Der Hintergrund schreibt nur eine vorläufige Datei. Umbenennen macht der Hauptthread, und nur, wenn der Chat noch besteht. Dasselbe gilt für „Ordner vergessen“, Umbenennen und Archivieren. Test: genau vor dem Umbenennen anhalten.
  - **Test mit zufälligen Änderungen,** Abbruch an jeder Stelle, danach laden und mit dem Stand im Speicher vergleichen.
  - **Halbe Zeile:** Nach einem gescheiterten Anhängen kommt nichts hinter sie. Den Weg ohne drittes Ende im Ticket festhalten.
  - **Dauerhaftes Scheitern:** Das Ende nie kürzen, mit wachsendem Abstand erneut versuchen, einmal ohne Inhalt ins Protokoll. Der Nutzer erfährt es, wenn auch das Ende nicht mehr geht: Die neue Nachricht wird nicht gesendet, mit Grund, der Text bleibt stehen.
  - **Höchstens ein ganzes Schreiben zugleich über alle Chats.** Ein eigener Thread nur, wenn die Messung ihn verlangt; dann endet er mit Minimap.
  - **`stand.json`:** „läuft“ steht darin vor der ersten Chatdatei, dann gilt die alte Datei und der Umzug wird wiederholt. Fehlt sie oder ist sie kaputt und sind Chatdateien da, gelten diese; nichts wird von selbst übernommen, Minimap sagt es, Übernehmen auf Klick. Chats öffnen sich erst nach dem Umzug.
  - **Gelöscht:** Fehlt ein Chat nur in der alten Datei, bleibt er hier. Was hier gelöscht ist, kommt nie zurück; gemerkt werden nur Kennungen, die in der alten Datei standen.
  - **Unbekannte Art von Eintrag oder neueres Format:** nicht überschreiben, Grund nennen.
  - **Messen:** Laden mit einem Ende aus einem sehr langen Lauf; ab welcher Größe die 0,1 s reißen. Windows mit Virenschutz ist nicht gemessen; dort das Umbenennen bei kurzer Sperre wiederholen.
  - **Abbruchstelle:** Bleibt der Test mit zufälligen Änderungen rot oder wächst der Bau noch einmal, anhalten und melden. Dann wählt der Nutzer: 371 allein vor dem Merge und 375 später mit SQLite, oder weiter.
- 29.12.2026, Umsetzung: **Entscheidung des Nutzers** (über die Session „Remote Control Neustart nach Absturz“, auf die Frage „Soll der neue Chatspeicher (375) mit in #372, bevor es nach main geht?“): „ja, 375 soll mit in #372“. Das Umschalten des echten Bestands ist damit nicht freigegeben.
- 29.12.2026, Umsetzung: **Funde der ersten unabhängigen Prüfung.** Der Bau war angehalten, gepusht ist nichts davon. Zu beheben vor der zweiten Prüfung:
  - [x] **P0-1** Halb geschriebene Datei: `chat-files.ts` prüft nicht, wie viel geschrieben wurde. Bei fast voller Platte ersetzt eine halbe Datei die heile, das Ende wird gelöscht.
  - [x] **P0-2** Ein kürzerer alter Bestand überschreibt einen längeren Chat ohne Kopie und Hinweis (`chat-move.ts`).
  - [x] **P0-3** Der Rückweg leert das Ende vor der großen Datei; ein Abbruch hinterlässt eine Lücke, die dann übernommen wird (`chats-zurueck-command.ts`).
  - [x] **P0-4** Der Rückweg verwirft, was die ältere App weitergeschrieben hat, und meldet „verglichen“.
  - [x] **P1** Ergebnis des Beiseitelegens wird ignoriert; verschiedene Stände gelten als gleich; der Rückweg erkennt ein laufendes Minimap unter Windows nie und hält keine Sperre; er löscht „Übernehmen“; der Zufallstest ist rot (155 unbehandelte Fehler trotz 13 bestandener Fälle); Zeitfenster ohne `native-chats` beim Start des Dienstes.
  - [x] **P2** Fremde `.neu`-Entwürfe werden gelöscht; unlesbares altes Ende und kaputte `stand.json` werden ohne Kopie überschrieben; „nur zählen“ schreibt; der Vergleich zählt keine Ereignisse; Sicherungen und Ordnereintrag ohne `fsync`; Fehler nach dem Umbenennen; Gelöschtes bleibt in `.vor-rueckweg-…`; ein ungültiger Eintrag verwirft alle Zeilen; ein gescheiterter Umzug steht nur im Protokoll; falsche Texte; der Satz zu „synchron“ in `native-turns.ts` fehlt.
  - In Ordnung laut Prüfung: Umzug mit Abbruch, Löschen gegen Neuschreiben, beschädigter Chat, Start nur nach Sicherung, zwei Plätze, halbe Zeile.
- 29.12.2026, Umsetzung: **Die Funde der ersten Prüfung sind behoben,** jeder zuerst mit einem roten Test. Noch nicht gepusht; die zweite unabhängige Prüfung läuft.
  - **Halb geschriebene Datei:** Der Test nimmt ein echtes Größenlimit des Systems. Vorher ersetzte die halbe Datei die heile und hieß „gelungen“, jetzt bleibt die heile.
  - **Nach einer älteren App:** Verglichen wird der Inhalt (`chat-compare.ts`), nicht mehr die Anzahl. Ihr Stand gilt nur, wenn er den hiesigen fortsetzt. Wer unterliegt, liegt immer als Abschrift daneben; gelingt die nicht, wird nichts ersetzt.
  - **Rückweg:** große Datei zuerst, bei einem Fehler wieder der alte Stand. Er bricht ab, wenn eine ältere App weitergearbeitet hat oder „Übernehmen“ noch offen ist, und prüft vor dem Schreiben ein zweites Mal, ob Minimap läuft.
  - **Zufallstest:** ohne unbehandelte Fehler grün, dazu einmalig 60 weitere Folgen mit Abbruch an jeder Stelle und 300 mit einzeln scheiternden Schritten.
  - **Bewusst so gelassen:** Der Rückweg hält keine eigene Sperre; startet jemand Minimap genau während des Schreibens, merkt er es nicht. Scheitert der Umzug, sagt Minimap es erst beim Senden der nächsten Nachricht, nicht schon beim Start; der alte Bestand gilt dann unverändert.
  - **Messwerte (nachgebauter Bestand):** Laden nach einem sehr langen Lauf mit 20.000, 80.000 und 200.000 Sicherungen: 166, 561 und 1.372 ms; das Ende ist dann 10,6, 42,5 und 106,7 MB groß. Sichern dauert in der Mitte 6 bis 7 ms, am längsten 54 ms, auf beschäftigter Platte 16 und 30 ms. Der Umzug dauert einmalig rund 1,4 s. Gemessen vor diesen Behebungen.
  - **Nicht gemessen:** Windows mit Virenschutz. Das Umbenennen wiederholt dort bis zu 50-mal; ob das reicht, ist vermutet.
- 29.12.2026, Projektleitung: **Neue Bedingungen vor dem Push,** aus dem Entwurf zu 382 (Kanal: `20261229T101431-architekt-…`, `20261229T101553-architekt-…`, `20261229T101949-architekt-…`, `20261229T102035-leitung-…`):
  - `stand.json` kennt neben `entfernt` schon jetzt eine Liste `loeschen`; unbekannte Angaben bleiben erhalten. `native-owner-options` und `native-allowed-by` gehören in die Chat-Datei. Ein zweiter Umzug ist dann nicht nötig.
  - **Ein beschädigter oder unlesbarer Chat hat einen eigenen Grund und zählt als vorhanden** (`exists()` in `native-archive.ts`). Keine Stelle löscht etwas, nur weil ein Chat fehlt oder nicht lesbar ist; betroffen sind auch `forget-messages.ts` und `native-automations.ts`. Der Cloud bitte eine Liste aller solcher Stellen mitgeben, je mit Entscheidung und Test. Das ist Freigabebedingung.
  - Vor dem Umzug beim Nutzer: Profil sichern, danach nachzählen (Chats, Favoriten, Gruppen, wartende Nachrichten).
- 29.12.2026, Projektleitung: **Der Nutzer stimmt dem Umzug seiner echten Chats zu.** Auf die Bitte um sein Ja, „bevor deine echten Chats umziehen (dein Profil wird vorher gesichert)“, antwortete er: „zu deinen fragen, beides ja“. Das Ja gilt für den fertigen Stand, also erst, wenn alles davon erfüllt ist:
  - zweite unabhängige Prüfung und die Prüfung der Cloud ohne offenen P0, P1 oder P2, volle CI grün
  - Probe an einer Kopie seines jetzigen Bestands, mit gleicher Zahl an Chats und Nachrichten
  - Sicherung des Profils unmittelbar vorher, danach nachgezählt; weicht etwas ab, zurück auf die Sicherung und melden
  - Den Neustart des Servers gibt er wie immer eigens frei. Ändert sich der Zuschnitt des Umzugs wesentlich, wird er neu gefragt.
- 29.12.2026, Umsetzung: **Zweite und dritte unabhängige Prüfung.** Alles Gefundene ist behoben, jeder Fund mit eigenem Test; die abschließende Nachprüfung läuft, gepusht ist nichts.
  - **P0:** Ein Löschen, das als gescheitert galt, wirkte nach dem Neustart doch und nahm danach bestätigte Nachrichten mit. Jetzt stellt Minimap den geltenden Stand sofort wieder her; gelingt das nicht, wird nichts gesichert oder gelöscht, mit Grund.
  - **P1:** Der Rückweg verwarf den Stand eines wartenden Chats, und über einen dort unlesbaren Chat kehrte Gelöschtes zurück.
  - **P2, dritte Runde:** Automationen eines gelöschten Chats konnten für immer liegen bleiben; eine Prüfung oder Nachricht an einen beschädigten Chat blieb für immer „läuft“; ein kaputter Stand konnte ohne Abschrift überschrieben werden.
  - **Zu den Bedingungen aus 382:** Die Liste heißt `leaving` („wird gelöscht“), getrennt von `gone` („gelöscht“, bleibt gemerkt). Unbekannte Angaben bleiben stehen. `native-owner-options` und `native-allowed-by` stehen in der Chat-Datei. Ein zweiter Umzug ist nicht nötig.
- 29.12.2026, Umsetzung: **„Fehlt ist nicht gelöscht“: alle Stellen, für die Cloud.** Regel in `native-registry.ts`: `find` nennt einen beschädigten oder verschwundenen Chat `corrupt`, `exists` ist nur nach ausdrücklichem Löschen nein, `holds` ist ja für alles im Register und für Beschädigtes.

  | Stelle | Entscheidung | Test |
  | --- | --- | --- |
  | `device-sessions/forget-messages.ts`, wartende Nachrichten | löscht nur nach ausdrücklichem Löschen | `damaged-chat.test.ts` |
  | `sessions/native-automations.ts`, Automationen | ebenso | `damaged-chat.test.ts` |
  | `sessions/automation-run.ts`, Lauf an einem beschädigten Chat | wird `uncertain`, bleibt stehen, lässt sich entfernen | `native-automations.test.ts` |
  | `sessions/mail-queue.ts`, Auftrag an einen beschädigten Chat | laufend wird `unclear`, wartend wartet weiter; nichts wird gelöscht | `mail-account.test.ts` |
  | Interaktionsseiten, Aufbewahrung (`retention.ts`, `interaction-records.ts`) | beschädigter Chat zählt als vorhanden; fremde Sessions wie bisher nach Frist | `interactions/retention.test.ts` |
  | `stores/right-sidebar.ts`, `layout-memory.ts`, `use-view-history.ts`, `use-workspace-restore.ts` | behalten Unbekanntes, solange ein Chat nicht lesbar ist | `right-sidebar-memory.test.ts`, `layout-memory.test.ts`; die letzten beiden ohne eigenen Test |
  | `device-sessions/order.ts` | vergisst nur über 2000 Plätzen, bleibt so | – |
  | `phone-ids.ts`, `wakes.ts`, `use-session.ts` am Handy | nur im Arbeitsspeicher, bleibt so | – |

- 29.12.2026, Umsetzung: **Bekannte Grenzen, bewusst so:**
  - Gilt die Sicherung von „Alles erlauben“ als gescheitert und wird danach nichts mehr gesichert, kann die Erlaubnis nach dem Neustart trotzdem gelten. Der Nutzer hatte sie gerade selbst erteilt.
  - Ist `native-allowed-by.json` beim Umzug unlesbar, gilt eine Erlaubnis als am Rechner erteilt.
  - Ein fremd geformtes altes Ende lässt sich nicht bereinigen; Minimap sagt dann, dass im alten Bestand eine Kopie blieb.
  - Nicht gemessen: Windows mit Virenschutz und echter Stromausfall.
- 29.12.2026, Projektleitung: Danke, die Liste ist genau, was die Cloud braucht. Eine Grenze bitte ändern: Ist `native-allowed-by.json` beim Umzug unlesbar, soll die Erlaubnis **nicht** als am Rechner erteilt gelten. Sonst fehlt sie in der Liste des Geräts, und niemand nimmt sie dort zurück. Im Zweifel gilt keine Erlaubnis, Minimap fragt dann einfach wieder. Die erste Grenze („Alles erlauben“ trotz gescheiterter Sicherung) bitte der Cloud ausdrücklich nennen.
- 29.12.2026, Umsetzung: **Nachprüfung abgeschlossen: kein P0, P1 oder P2 offen** (Stand `6f422b302e`; 268 zufällige Folgen mit Lese- und Schreibfehlern, 166 Tests). Typen, Lint, E2E und CI waren nicht Teil davon.
  - **Unlesbare Erlaubnisse, wie von der Projektleitung verlangt:** Lässt sich `native-allowed-by.json` beim Umzug nicht lesen, gilt „Alles erlauben“ in keinem Chat weiter. Fehlt die Datei nur, bleibt es wie bisher. Diese Änderung kam nach der Nachprüfung; 403 Tests sind grün.
  - **Der Cloud ausdrücklich zu nennen:** Scheitert die Sicherung von „Alles erlauben“ und wird danach nichts mehr gesichert, kann die Erlaubnis nach dem Neustart trotzdem gelten.
  - **Seltener Fall, in dem Gelöschtes zurückkehrt:** Der Chat ließ sich nicht aus dem alten Bestand entfernen, danach geht der Stand kaputt, und der Nutzer wählt trotz Hinweis „übernehmen“. Von selbst geschieht das nicht.
  - **Ein beschädigter Chat lässt sich nicht löschen.** Das passt zum Löschweg aus 382.
- 29.12.2026, Umsetzung: **Probe an einer Kopie des echten Bestands des Nutzers,** danach gelöscht; ausgegeben wurden nur Zahlen.

  | | Chats | Runden | Einträge | Unverändert |
  | --- | --- | --- | --- | --- |
  | vorher | 27 | 1242 | 32.752 | |
  | nach dem Umzug | 27 | 1242 | 32.752 | 27 von 27 |
  | neu gelesen nach einem Neustart | | | | 27 von 27 |
  | Rückweg in den alten Bestand | | | | 27 von 27 |

  Umzug 1,3 bis 1,4 s, jeder weitere Start 0,5 s. „Alles erlauben“, Gerät und Wahl des Modells stimmen überein. Die alten Dateien blieben beim Umzug unverändert. 28 Dateien, zusammen 27,3 MB, die größte 10,6 MB. Favoriten, Gruppen und wartende Nachrichten liegen in eigenen Dateien, die der Umzug nicht anfasst; gezählt werden sie beim echten Umzug.
- 29.12.2026, Projektleitung: **Rückweg auf Beta 9, zwei Bedingungen (Architekt, Produkt):** Vor dem Umzug schreibt Minimap nichts in die alte Chat-Datei, auch nicht beim Lesen oder Aufräumen. Löscht der Nutzer später einen Chat, verschwindet dort nur dieser Eintrag; alle anderen bleiben Zeichen für Zeichen, ohne neue Felder wie `allowsAll` oder `contextUsage.current`. Bitte am gepushten Stand prüfen und hier festhalten. Test: Profil in der Form von Beta 9 umziehen, einen Chat löschen, mit dem Leseweg von Beta 9 lesen, dazu `chats:zurueck`. Beispiele kommen im Fork auf `arbeit/leitung-umzugsprobe`. Grund: Beta 9 zeigt nach einem Lauf mit #372 keine Chats mehr.
- 29.12.2026, Umsetzung: **Rückweg auf Beta 9 geprüft, mit dem Leser von Beta 9 selbst** (`v0.1.0-beta.9`) und dem Beispielprofil aus dem Fork (4 Chats). (1) Vor und bei dem Umzug schreibt Minimap nichts in die alte Chat-Datei; sie war danach Zeichen für Zeichen gleich. (2) Nach dem Löschen eines Chats liest Beta 9 die übrigen drei, jeder Eintrag unverändert. **Eine Lücke gefunden und behoben:** Lag noch ein neues Ende daneben (`native-sessions-tail.json`), faltete das Löschen es in die alte Datei, und damit auch neue Felder anderer Chats. Jetzt bleibt das Ende für sich. **Grenze:** Nach `chats:zurueck --einspielen` liest Beta 9 keine Chats, weil jedes Laden `contextUsage.current` ergänzt. Für Beta 9 gilt darum: den Befehl nicht benutzen, der unberührte alte Bestand genügt; Befehl und `docs/breaking-changes.md` sagen es. Das Zurück auf eine Fassung aus #372 vor 375 ist davon nicht betroffen.
- 29.12.2026, Projektleitung: **Prüfung der Cloud an `9d4c743689`: kein P1, vier P2, neun P3. Noch nicht merge-reif, nichts davon ans Profil des Nutzers.** Umzug und Löschen hielten 102 harte Abbrüche aus, alle drei Ausgangsformen ziehen ohne Verlust um. Wortlaut im Kanal: `20261229T124903-leitung-…`, `20261229T125006-architekt-…`, `20261229T125155-leitung-…`, `20261229T125207-leitung-…`. Vor dem Merge:
  - [x] **P2-1, abgelehnte Zeile gilt nach dem Neustart, bestätigte kann verschwinden** (`chat-writer.ts`). Eine Regel an einer Stelle: Nach einem gescheiterten Schreiben ist das Ende offen; solange es offen ist, antwortet nichts „gesichert“, beginnt kein Zusammenfassen und wechselt kein Platz. Nach dem Zurücknehmen von Erlaubnis, Nachricht oder Post einmal sichern. Zwei verschiedene Zeilen mit derselben Nummer gelten beim Laden als Lücke und werden gemeldet. Die bisher bekannte Grenze zu „Alles erlauben“ entfällt damit, außer die Platte lässt sich gar nicht mehr beschreiben.
  - [x] **P2-2, `chats:zurueck` meldet Erfolg, Beta 9 liest danach nichts.** Mein Vorschlag an die Leitung: Der Befehl sagt vor dem Schreiben, welche Fassungen das Ergebnis lesen, schreibt nur nach ausdrücklicher Bestätigung und verweist für Beta 9 auf den unberührten alten Bestand. **Leitung, Architekt und Produkt stimmen zu.** Geschlossen ist der P2, wenn:
    1. Zählen und Einspielen beide sagen, welche Fassungen das Ergebnis lesen, und zwar aus einer Prüfung des Ergebnisses. Beta 9 liest es nicht; `90a470280c` nicht, sobald „Alles erlauben“ oder ein Zweig vorkommt.
    2. Ohne `--einspielen` wird nur gezählt und nichts geschrieben. `--einspielen` genügt als Bestätigung.
    3. Der alte Bestand vorher beiseiteliegt, der Ort dasteht und nach dem Einspielen auch, wie man mit diesen Kopien zu Beta 9 zurückkommt. Ein Test spielt das durch und liest mit dem Leseweg von Beta 9.
    4. `docs/breaking-changes.md` beide Wege getrennt beschreibt: zu Beta 9 ohne Befehl, zu älteren Ständen aus #372 mit Befehl.
  - [x] **P2-3, gescheiterter Umzug hält jede Sicherung 1,4 bis 1,6 s an** (`chat-history.ts:240-251`). Mit wachsendem Abstand neu versuchen, dazwischen sofort ablehnen, Hinweis mit Grund. Test: Chats bleiben lesbar, getippter Text bleibt stehen.
  - [x] **P2-4, Löschen mit altem Ende** (`old-chats.ts:68`): Der älteren Fassung fehlen danach die letzten Minuten anderer Chats. Bitte prüfen, ob `bd3946d21c` das schon behebt; roter Test im Fork, `arbeit/leitung-umzugsprobe-375`, `05b3ddcda6`.
  - **P3:** 1 bis 6 mit den P2, soweit klein (fremder Unterordner blockiert den Umzug, Lesefehler beim Stempel, verschwundener neuer Chat ohne Hinweis, erster Start zeigt nichts vom Umzug, zwei Testlücken); 7 bis 9 spätestens mit 382.
  - **Tests:** die 19 Umzugstests der Cloud übernehmen. Der Zufallstest bekommt: Zeile geschrieben, aber Warten auf die Platte scheitert; Zurücknehmen; Lesefehler; Umzug; Neustart mitten in der Folge.
  - **Abbruchstelle:** nicht erreicht, da sind sich Architekt, Leitung und Projektleitung einig. Findet die nächste Prüfung wieder einen P1 oder P2 in `chat-writer`, `chat-line` oder `chat-text`, anhalten; dann wählt der Nutzer.
- 29.12.2026, Umsetzung: **Die vier P2 sind behoben, dazu P3 1, 2, 3, 5 und 6.**
  - **P2-1:** Das Heilen steht an einer Stelle, `put` in `chat-writer.ts`; jede Sicherung kommt dort vorbei, auch eine ohne Neues, und das Zusammenfassen beginnt mit einer Sicherung. Das gilt auch für die erste Zeile eines Endes und die erste Sicherung eines neuen Chats. Nach jedem Scheitern sichert der Kern von selbst noch einmal (`native-persistence.ts`, nach 250 ms, dann mit wachsendem Abstand bis 1 Minute): Damit ist jedes Zurücknehmen erfasst, ohne dass eine Stelle daran denken muss. Zwei verschiedene Zeilen mit derselben Nummer gelten als Lücke und werden gemeldet. **Die Grenze zu „Alles erlauben“ entfällt,** außer die Platte lässt sich bis zum Ende von Minimap nicht mehr beschreiben.
  - **P2-2:** Die vier Punkte sind gebaut. Welche Fassung das Ergebnis liest, sagt ihr eigener Leseweg, eingefroren unter `scripts/dev/older-readers/`.
  - **P2-3:** Der Umzug hat wachsenden Abstand (10 s bis 10 min), dazwischen lehnt jede Sicherung sofort ab. Neuer Hinweis „Chats lassen sich gerade nicht speichern …“ am Rechner und am Handy. Test: Chats lesbar, 20 Sicherungen lesen den Bestand nicht noch einmal.
  - **P2-4:** War mit `bd3946d21c` behoben, aber anders als im Vorschlag: Das Ende wird nicht eingearbeitet, weil es Felder trägt, die Beta 9 nicht kennt, sondern gehört danach zum kürzeren Stand. Euer roter Test erwartete ein leeres Ende; er prüft jetzt mit dem alten Leser, dass jeder andere Chat ganz da ist, und ist für alle drei Ausgangsformen grün.
  - **P3:** Der Umzug räumt nur eigene Dateien (1); ein Lesefehler beim Stempel ist ein Ergebnis statt eines Wurfs (2); auch neue Chats stehen im Stand, verschwinden alle Dateien, sagt Minimap es (3); Textvergleich, Zählung, die Marke „läuft“ und das Räumen der Reste haben Tests (5, 6). **Offen:** 4, der erste Start zeigt nichts vom Umzug; das Laden geschieht in einem Zug, ein Hinweis vorher verlangte einen Umbau. 7 bis 9 mit 382.
  - **Tests:** Eure Umzugstests samt Beispielen sind übernommen. Der Zufallstest kennt jetzt den Umzug, Neustarts mitten in der Folge, Lesefehler und das Zurücknehmen. Er fand zwei weitere Fehler, wenn ein gelöschter Chat neu entsteht: Seine Löschung war schon aufgehoben, bevor er gesichert war. Jetzt gilt sie, bis er gesichert ist.
- 29.12.2026, Projektleitung: **P3 4 ist eine bekannte Grenze,** eigenes Ticket 385; Architekt, Leitung und Produkt sind einverstanden. **Weitere Grenze (Architekt):** Stürzt Minimap zwischen einer Ablehnung und dem Nachsichern ab, höchstens 250 ms, länger nur bei weiter scheiternder Platte, kann das Abgelehnte nach dem Neustart noch dastehen.
- 29.12.2026, Projektleitung: **Nachprüfung der Cloud an `5138710b80`: kein P1, kein P2, alle vier P2 geschlossen, auch die andere Lösung zu P2-4.** Merge-reif mit grüner CI und B und C. Wortlaut im Kanal: `20261229T135740-leitung-…`, rote Tests zu A bis D im Fork auf `arbeit/leitung-umzugsprobe-3`.
  - [x] **B:** `chats-zurueck-command.ts:243` und `:265`: „Zurück zu Beta 9 …“ nur zeigen, wenn Beta 9 die Kopie lesen kann (`isReadBy`).
  - [x] **C:** Dieselbe Stelle und die Doku: nach einem zweiten `--einspielen` die älteste Kopie nennen, die Beta 9 liest, nicht die jüngste.
  - [x] **D, vorgezogen, weil es Rechte betrifft:** `chat-move.ts:102-105`: Eine inzwischen zurückgenommene Erlaubnis darf über eine zurückgelegte Kopie nicht unbemerkt wieder gelten. Im Zweifel gilt keine Erlaubnis. Dazu ein Hinweis, dass ein älterer Stand übernommen wurde.
  - [x] **P3 1:** Test für den Schutz gegen späte Sicherungen gelöschter Chats (`native-registry.ts`, `write`).
  - [x] **„Probe Entfernen (canvas)“ ist rot:** `tests/unit/main/app/profile-inventory-later.testutil.ts:16` holt `canvas/library/index-file`. Die Datei beim Entfernen von Canvas berücksichtigen (`scripts/quality/plugin-removal.json`) oder ohne diesen Import auskommen.
  - Mit 382: A, E und P3 2 bis 6.
- 29.12.2026, Umsetzung: **Der kleine Abschluss-Push, Basis `5138710b80`, dazu `main` bis `29965edfef`.** B und C: Der Befehl sucht unter allen Kopien die älteste, die der Leser von Beta 9 selbst annimmt; nimmt sie keine, steht der Satz nicht da. D: „Alles erlauben“ gilt nach dem Übernehmen nur, wenn es auf beiden Seiten galt, vom selben Gerät; also auch dann nicht, wenn es erst in der älteren App erteilt wurde. Kam dort nichts dazu und steht ein Chat trotzdem anders da, sagt Minimap es einmal (`older-state`). P3 1: `native-registry.test.ts`. „canvas“: Der Test liest den Index der Whiteboards ohne die Erweiterung.
- 29.12.2026, Projektleitung: **Abschluss-Prüfung der Cloud an `1e87533448`: kein P1, kein P2, fünf P3.** Wortlaut im Kanal: `20261229T141950-leitung-…`. „CI grün“ auf `de0e95974f`. Vor dem Umzug beim Nutzer:
  - [x] **P3 1, betrifft Rechte:** `chat-move.ts:143-147`: Fehlt der Chat hier, `allowsAll` und `allowedBy` aus dem alten Bestand immer weglassen, auch das Profil „full“. Test für beide Auslöser: alle Dateien weg; `stand.json` verloren und „Übernehmen“ geklickt.
  - [x] **P3 4:** `native-chat.ts`, `older-state`: Der Text soll sagen, dass der Chat Angaben aus einer älteren Version übernommen hat, deutsch und englisch.
  - Mit 382: P3 2, 3 und 5.
- 29.12.2026, Umsetzung: **P3 1 und 4 behoben, Basis `de0e95974f`.** P3 1: Fehlt ein Chat hier, kommt er ohne „Alles erlauben“ und ohne Gerät zurück, und statt „full“ gilt „Nur lesen“ bis zur nächsten Wahl, auch wenn „full“ nur am letzten Lauf stand. Eine engere Wahl bleibt. Tests für beide Auslöser. **Grenze:** Fehlt der ganze Ordner `native-chats/` samt `stand.json`, ist das vom ersten Umzug nicht zu unterscheiden; dann gelten die Rechte aus dem alten Bestand.
- 29.12.2026, Umsetzung: **Probe an einer frischen Kopie des Bestands, kurz nach 16 Uhr,** mit diesem Stand. Kopiert wurden nur die elf Dateien der Chats, in sich stimmig, danach gelöscht; ausgegeben wurden nur Zahlen.

  | | Chats | Runden | Einträge | Archiviert | „Alles erlauben“ | Unverändert | Laden |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | vorher | 27 | 1304 | 35.802 | 10 | 19 | | |
  | Umzug, erster Start | 27 | 1304 | 35.802 | 10 | 19 | 27 von 27 | 1,3 bis 1,7 s |
  | zweiter und dritter Start | 27 | 1304 | 35.802 | 10 | 19 | 27 von 27 | 0,3 bis 0,7 s |
  | Rückweg in den alten Bestand | | | | | | 27 von 27 | |
  | danach wieder vor | | | | | | 27 von 27 | |

  Keine Hinweise. Alle elf alten Dateien, auch Reihenfolge, Favoriten, Gelesen, Verknüpfungen, Weckungen und wartende Nachrichten, blieben beim Umzug Byte für Byte gleich. Geprüft ist der Speicher der Chats, nicht die laufende App.
- 29.12.2026, Projektleitung: **Freigabe der Cloud für den Umzug: `dd7ac0669f`,** kein P1, kein P2 (Kanal `20261229T150651-leitung-…`). Zwei neue P3 mit 382: (1) `chat-move.ts:51-55`: „workspace“ beim Zurückholen wie „full“ behandeln (`isUnattended`) und die Einstellung eines laufenden Chats mitprüfen; (2) `chat-move.ts:160`: „das engere Profil gilt“ auch nach einem Abbruch zwischen Chat und Stand, das behebt P3 2 von vorhin mit. Später: eine Marke „ist umgezogen“ außerhalb des Ordners.
- 29.12.2026, Projektleitung: **Ablauf beim Umzug des Nutzers,** für die Session „Remote Control Neustart nach Absturz“. Beginn erst mit seinem Ja in jenem Chat und „CI grün“ auf `dd7ac0669f`.
  1. Zählen, solange der Server läuft: Chats, archivierte, Favoriten, Gruppen, wartende Nachrichten, gekoppelte Geräte. Nur Zahlen festhalten.
  2. Genau `dd7ac0669f` bereitstellen, nicht den neuesten Stand des Branches, und vor dem Stopp fertig bauen.
  3. Server beenden und prüfen, dass kein Prozess von Minimap mehr läuft.
  4. Das ganze Profil kopieren (rund 1 GB, Platz ist da), neben das Profil, nur für den Nutzer lesbar, nicht ins Repository. Kopie prüfen: gleiche Zahl an Dateien, gleiche Prüfsummen der Chatdateien.
  5. Starten. Der erste Start dauert einmal 1,3 bis 1,7 s länger.
  6. Nachzählen wie in 1. Dazu: Verbindung vom Handy, ein alter und ein neuer Chat öffnen sich, keine Meldung zu Chats im Protokoll.
  7. **Weicht etwas ab:** nichts weiter schreiben, Server beenden, den neuen Stand beiseitelegen statt löschen, Sicherung zurückspielen, `c2d9553dcd` starten, melden.
  8. Die Sicherung bleibt, bis der Nutzer sagt, dass sie weg kann. Ab jetzt gehört `native-chats/` samt `stand.json` in jede Sicherung.
- 29.12.2026, Projektleitung: „CI grün“ auf `dd7ac0669f`, Lauf 52547498942, auch Windows samt Paket und alle Proben; nur macOS ohne Läufer. Alle Bedingungen vor dem Umzug sind erfüllt bis auf sein Ja zum Neustart und die Sicherung unmittelbar vorher.
- 29.12.2026, Umsetzung: **Die Chats des Nutzers sind umgezogen,** berichtet von der Session „Remote Control Neustart nach Absturz“; der Nutzer hatte dort zugestimmt. Der Server läuft seit 17:31:49 Uhr auf `dd7ac0669f`.
  - Nachgezählt gegen die Sicherung unmittelbar vorher, vorher und nachher gleich: 27 Chats, 1323 Runden, 10 archivierte, 2 Geräte. Keine Runde fehlt (verglichen nach `commandId`); die einzelnen Einträge der Verläufe sind nicht gezählt.
  - Prüfsummen gleich: `native-sessions.json`, `native-sessions-tail.json`, `session-favorites.json`, `workspace-library.json`, `held-messages.json`, `chat-links.json`, `chat-order.json`.
  - Erster Start: bereit nach 9 s, ein Halt von 1,6 s mit `chats.load` (erwartet waren 1,3 bis 1,7 s) und einer von 1,1 s mit `board.read`.
  - Offen am Handy: Verbindung, ein alter und ein neuer Chat öffnen sich. Danach folgt die Messung mit Pull Requests.
- 29.12.2026, Umsetzung: Fünf Kriterien abgehakt, belegt durch die Tests in „CI grün“ auf `dd7ac0669f`, die Probe an der Kopie und die Freigabe der Cloud ohne P1 und P2. Offen bleibt der Chat mit 15 MB am Handy.
- 29.12.2026, Umsetzung: Rückmeldung des Nutzers vom Handy zu `dd7ac0669f`, berichtet von der Session „Remote Control Neustart nach Absturz“: In einem alten Chat ist der Verlauf vollständig da, auch weiter oben; im neuen Chat kam eine Antwort an; Pull Requests öffnen sich schneller, vor allem #372. Schritt 6 des Ablaufs ist damit erfüllt. Die Sicherung bleibt liegen, bis der Nutzer sie freigibt. Ein Chat mit 15 MB ist dabei nicht eigens gemessen, das Kriterium bleibt offen.
