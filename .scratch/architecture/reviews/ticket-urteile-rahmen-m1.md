# Urteile zu den Tickets des App-Rahmens, M1

Geprüft und gegengeprüft am 25. Dezember 2026: jeder Haken am Wortlaut seines Kriteriums. Stand `5e8b84d69`, CI-Lauf 51783498278 auf `f7e1724df` („Entwurf grün“, E2E 254 von 254).

| Ticket | Urteil | Was fehlt |
| --- | --- | --- |
| 03, 04, 16, 19, 73, 75 | **belegt** | nichts |
| 07 | **teilweise** | Kriterien 3 und 4 (TICKET-1, TICKET-2) |
| 17 | **teilweise** | Kriterien 3 und 4 (TICKET-3, TICKET-4), Kriterium 1 braucht eine Entscheidung |
| 18 | **teilweise** | Kriterium 1 (TICKET-3) |
| 20 | **teilweise** | Kriterien 1 und 3 brauchen eine Entscheidung |

Im Code steckt dahinter kein falsches Verhalten. Es geht um verfehlte oder nicht belegte Kriterien, und die sind nach dem Auftrag P1. **Damit nehme ich „keine offenen P1“ für `f7e1724df` zurück.** Die Reviews der Pakete hatten TICKET-3 übersehen; die feste Zahl `LINES` geht auf meinen eigenen Befund V1 zurück.

## TICKET-1. P1 · Ticket 07, Kriterium 3: Das Ziehen aus der Seitenleiste ist nicht belegt

**Stelle:** `src/renderer/src/composables/use-session-tree-drag.ts:63`; Ticket 07

**Befund:** Das Kriterium nennt vier Wege, seine Prüfzeile verlangt sie in der echten App. Explorer, Raster-Popup (`session-daneben-oeffnen:34`) und Kopfzeile (`felder-anordnen:34`) sind durch E2E belegt; der Kommentar im Ticket nennt das zu niedrig. Für die Seitenleiste prüft kein Test, dass eine gezogene Session an einem Feld ankommt. `SessionTree.link.test.ts` prüft nur das Verknüpfen. Ein Fehler ist nach dem Diff unwahrscheinlich.

**Vorschlag:** Die vier Wege mit `npm run live` ziehen, wie die Prüfzeile es verlangt, oder einen Test vom Session-Baum bis zum Loslassen am Feld schreiben und die Prüfzeile vom Nutzer ändern lassen.

## TICKET-2. P1 · Ticket 07, Kriterium 4: Der grüne CI-Lauf enthält den letzten Code des Tickets nicht

**Befund:** `c1002a6df` („Composer liest Zugdaten hereingereicht“, Merge `b620a65c8`) gehört zu Ticket 07 und ist kein Vorfahr von `f7e1724df`. Zum Stand mit diesem Commit gibt es noch keinen Lauf.

**Vorschlag:** Den Beleg mit dem Lauf der nächsten Runde (`cda558bca` oder neuer) neu setzen.

## TICKET-3. P1 · Tickets 17 (Kriterium 3) und 18 (Kriterium 1): Umzüge verschiedener Bereiche ändern doch dieselbe Datei

**Stelle:** `LINES` in `tests/lint/rahmen-liste.test.ts` und in `tests/lint/importeure-der-rahmen-stores.test.ts`

**Befund:** Beide Kriterien sagen, Umzüge verschiedener Bereiche ändern nie dieselbe Datei. `LINES` ist eine Summe über alle Listen, jede gestrichene Zeile ändert sie. Schon eingetreten: Der Merge `b620a65c8` musste 500 auf 499 setzen. Nachgestellt: Streichen zwei Branches verschieden viele Zeilen, gibt es einen Konflikt; streichen sie gleich viele, geht der Merge still durch, und die Zahl stimmt danach nicht. Dazu stehen sechs der 13 Fachdateien auch in Listen anderer Bereiche.

**Vorschlag:** Die Zahl je Liste führen, in der Liste selbst (etwa erste Zeile). Das behebt auch TICKET-4 für den Tausch zwischen zwei Listen. Für die sechs Fachdateien in fremden Listen: Kriterium ändern lassen oder die Zeilen nach der Datei zuordnen.

## TICKET-4. P1 · Ticket 17, Kriterium 4: Ein neuer Eintrag fällt nicht auf, wenn zugleich einer gestrichen wird

**Befund:** Nachgestellt: `MainPages.vue` importiert eine Komponente der Sessions statt `CostsPage.vue`, eine Zeile in `costs.txt` gestrichen, eine in `sessions.txt` neu. Alle 69 Tests bleiben grün, und `quality:change` vergleicht nur Importe mit Zeilen. Verlangt ist rot, „wenn ein Eintrag dazukommt“. Der Kommentar im Ticket nennt die Grenze offen, eine Entscheidung ist das nicht.

**Vorschlag:** Mit der Zahl je Liste aus TICKET-3. Ein Tausch innerhalb derselben Liste bliebe möglich; das gehört als Grenze vom Nutzer bestätigt oder gegen `main` verglichen.

## Fragen an den Nutzer

1. **Ticket 17, Kriterium 1:** Die Zone steht in `.fallowrc.frame.jsonc` statt in `.fallowrc.jsonc`, weil fallow einer Datei nur eine Zone gibt. Die Abdeckung stimmt. Empfehlung: annehmen und das Kriterium anpassen.
2. **Ticket 20, Kriterien 1 und 3:** Drei von fünf Dateien sind umgezogen. `studio-layout.ts` und `sidebar-activity-rows.ts` bleiben, weil der Rahmen sie importiert; Kriterium 2 sieht das vor, Kriterium 1 verlangt trotzdem alle fünf. Die Tickets 66 und 28 holen sie nach. Empfehlung: annehmen und die Kriterien auf drei Dateien fassen.

## Nachtrag, 25. Dezember 2026: TICKET-1 und REL-62

**TICKET-1: Der Beleg liegt vor, der Haken fehlt noch.** Die Release-Sitzung hat auf `f7e1724df` alle vier Wege in der laufenden App gezogen, zweimal unabhängig und im Vergleich mit `9b82e546e` (`release-rahmen-module.md` auf `pr-369/release`, UX Punkt 1). Ich habe das nicht selbst wiederholt.
- Für `cda558bca` gilt der Beleg weiter, soweit es Züge an ein Feld, an den Rand und in die rechte Leiste betrifft: Zugquellen, Ziele, Stores und `frame/` sind seit `f7e1724df` unverändert.
- Nicht gedeckt ist eine Datei aus dem Explorer auf den Composer. `b620a65c8` ändert, wie er die Zugdaten bekommt. Diese zwei Züge fehlen noch auf dem neuen Stand: Composer im Chat und Composer der leeren rechten Leiste.
- Der Beleg gehört mit Commit unter „Comments“ in Ticket 07 (REL-68), erst dann der Haken.

**REL-62: P2 bestätigt, hält Ticket 17 nicht.** Selbst nachgestellt auf `f7e1724df`, Import in `SidebarHeading.vue` über eine neue Datei in `util/`:

| Umweg | Grenze in `quality:static` | `rahmen-liste.test.ts` |
| --- | --- | --- |
| `export * from '../sessions/…'`, Name im Rahmen benutzt | rot, nennt das Ziel hinter dem Umweg | grün |
| dieselbe Datei nur importiert, kein Name benutzt | grün | grün |
| Funktion in `util/`, die eine Funktion aus `sessions/` aufruft | **grün** | grün |

Die Lücke ist also enger als gemeldet: Reines Durchreichen fällt auf, ein Wrapper nicht. Kriterium 2 von Ticket 17 verlangt, dass ein Import **aus der Zone in einen Bereich** scheitert, das tut er. A1 („importiert keine …“) ist wörtlich erfüllt, seine Absicht nicht abgesichert. Der Vorschlag der Release-Sitzung ist richtig: alle neutralen Dateien wie `common` prüfen, mit `main.ts` und `plugins/index.ts` als benannten Ausnahmen.

## Entscheidungen 81 und 82, 25. Dezember 2026, 13:20 UTC

Im Original nachgelesen: Der Nutzer hat um 13:10 UTC im Leitstand beide Empfehlungen angenommen („Nimmst du vier kleine Abweichungen vom Wortlaut der Rahmen-Tickets an?“ und neue Seiten nur als Kern-Erweiterung). Die vier Punkte der ausführlichen Frage (`lauf.json`, Commit `08c003a08`) stimmen mit Entscheidung 81 überein. Eingetragen auf `pr-357/entscheidungen-m1`, `52aae4540`; der eigene Anteil ändert nur Plan und Tickets.

- **Berichtigung zu TICKET-3:** Nachgezählt auf `68c54c1da` stehen **sieben** Fachdateien auch in Listen anderer Bereiche, nicht sechs. Es sind die sieben, die Ticket 17 nennt. Der Nutzer hat über „sechs“ entschieden; der Plan sagt das offen, die Art der Abweichung ist dieselbe.
- Für 17/1, 17/3, 17/4, 20/1, 20/3 und 25/3 fehlt keine Entscheidung mehr. Ob der Code den neuen Wortlaut von 17/3 und 25/3 erfüllt, sagt erst die laufende Nachprüfung von TICKET-3 und TICKET-4; bis dahin keine Haken.

## Nachprüfung TICKET-1, 3 und 4 auf `68c54c1da`, 25. Dezember 2026

Je ein Prüfer und ein Gegenprüfer, Proben in Klonen.

- **TICKET-1 (P1): weg.** Der neue Test führt vom echten Session-Baum über den echten Store `drag` bis zum Loslassen an der Randzone; Mutationen, die er übersieht, fangen Nachbartests. Der Live-Beleg nennt alle vier Wege mit eigenem Profil und Vergleich mit `main`; seit `c5a508a61` ist unter `src/` nichts geändert. Kriterium 07/3 ist belegt. Die zwei Züge auf den Composer hat Release auf `cda558bca` in der App gezogen; das gehört noch in den Kommentar (P2, Rahmen, zugesagt). Kriterium 07/4 (TICKET-2) bleibt offen.
- **TICKET-3 (P1): weg.** Zwei Branches kürzen und löschen Listen verschiedener Bereiche: Merge ohne Konflikt, danach 89 von 89 Tests und der Rahmen-Schritt von fallow grün. Es bleiben die sieben Fachdateien aus Entscheidung 81.
- **TICKET-4 (P1): teilweise offen.** Ein Tausch zwischen zwei bestehenden Listen ist jetzt rot. Ein neuer Import **über eine neue Listendatei** bleibt grün: `CanvasColorSwatches.vue` in `MainPages.vue`, dazu `imports/canvas.txt` mit `Zeilen: 1` und dem Eintrag ergibt 89 von 89 Tests und Exit 0 (357 von 357). Vor der Behebung war das rot („expected 370 to be 369“), es ist also ein Rückschritt gegen Kriterium 4 von Ticket 17 („scheitert, wenn ein Eintrag dazukommt“). Dasselbe gilt mit scharfer Sperre für `store-importers/` und damit für Ticket 25.

  Entscheidung 81 deckt das nicht: Der Nutzer hat der genauen Zahl je Liste und dem Tausch *innerhalb* einer Liste zugestimmt; dass der Rahmen über eine neue Liste wachsen kann, stand nicht in der Frage. Der Wortlaut von 25/3 ist angenommen, sein Kopf („können nicht wachsen“) gilt weiter.

  **Vorschlag:** die erlaubten Listennamen je Ordner in `scripts/lib/app-frame.mjs` festhalten und jede andere Datei als Fehler melden; ein Name ohne Datei bleibt erlaubt, damit TICKET-3 nicht zurückkommt. Gegenprobe für beide Ordner.

**R-A21:** Zwei Zeilen `toBe(LINES)` sind samt Testfall entfernt, eine Zeile zur Sortierung ist bei gleicher Strenge geändert; 69 Fälle vorher, 89 nachher.

Neu, alle P2:

| Nr. | Stelle | Befund | Vorschlag |
| --- | --- | --- | --- |
| TICKET-5 | `scripts/lib/app-frame.mjs`, `judgeStoreImporters` | Eine gelöschte Liste unter `store-importers/` bleibt grün, obwohl ihre Importe noch da sind (bis zur Sperre aus Ticket 25) | mit den festen Namen melden, sonst die Grenze in Ticket 18 nennen |
| TICKET-6 | ebenda, `readLists` | Ist die letzte Liste gelöscht, fehlt der Ordner in Git und die Prüfung stürzt mit `ENOENT` ab | fehlenden Ordner als leer lesen, mit Test |
| TICKET-7 | ebenda, `parseList` | Eine zweite Zeile `Zeilen: <n>` zählt als Eintrag; der Rahmen-Schritt bleibt grün, nur der Regeltest ist rot, mit irreführender Meldung | als eigenen Fehler melden |

**`pr-357/befunde-composer`, `fbbdf8228`:** nur Tickets, am Diff gelesen. Der Beleg der zwei Züge steht in Ticket 07 und nennt ehrlich, dass es der E2E-Bau war und wer geprüft hat. REL-80 bis 83 haben Folgetickets (native-agent-sessions/113 bis 116, Nummern in allen Refs frei, `needs-triage`). Kein Kriterium geändert, kein Haken gesetzt. Darf nach `pr-357/stand`. 115 enthält eine Frage an den Nutzer (Randzonen über dem aktiven Chat).

## Nachprüfung QUALITAET-1, REL-56, 58, 62, 65, 66, 71 und Folgetickets, 25. Dezember 2026

Je ein Prüfer und ein Gegenprüfer. **Alle weg. `6b9e96ab1` (befunde-messung), danach `52aae4540` (entscheidungen-m1), und `9edad43a5` (befunde-doku) dürfen gemergt werden.**

- **QUALITAET-1 (P1):** `frameBoundary` hat keine Verzweigung mehr (CRAP 2 ohne Abdeckung, vorher 30). `judgeFrameRun` ist getestet und so streng wie zuvor: Absturz, leere Ausgabe und kaputter Bericht enden mit Exit 2. Keine Schwelle und keine Ausnahme geändert. Den vollen Lauf mit echter Coverage bringt der Meilenstein.
- **REL-62:** Umwege über neutrale Dateien der Oberfläche sind jetzt rot, mit zwei benannten Ausnahmen (`main.ts`, `plugins/index.ts`). **REL-58:** ein Fehler macht 2 statt 11 Tests rot. Von rund 45 Eingriffen war keiner vorher rot und jetzt grün; keine `expect`-Zeile ist schwächer.
- **REL-71:** Die 499 Importe (`main`: 492, nachgezählt) sind ehrlich genannt; Ziel, Anforderung und Kriterien sind unverändert. **REL-56, 65, 66:** richtig nachgeführt.
- **REL-69, 74, 75, 76:** richtig als Tickets angelegt (app-rahmen/144, oberflaechen-architektur/77, app-rahmen/145, design-systems/15), Nummern frei, kein Haken gesetzt. Die Fehler selbst bleiben offen.

Neu, alle P2:

- **TICKET-8.** Der Umweg über `src/shared` besteht heute schon und wird nicht gemeldet: Sieben neutrale Module, die der Rahmen direkt nutzt, holen Werte aus Bereichen, etwa `key-overview.ts` und `settings.ts`. Vorschlag: Folgeticket mit dem heutigen Bestand als Ausgangsliste.
- **TICKET-9.** `docs/architecture.md` nennt die Regel noch in der alten, engeren Fassung (nur „gemeinsame Datei der Liste“).
- **TICKET-10.** Der Plan misst „nur weniger“ an 492, die Listen führen 499. Ein Satz in Ticket 25 genügt: beim Scharfstellen gegen 492 vergleichen.

**Nachprüfung TICKET-8 bis 10:** `fefe1b8d2` (`pr-357/befunde-umweg`), von mir am Diff gelesen: **weg.** Folgeticket oberflaechen-architektur/78 nennt die sieben Module, `docs/architecture.md` die weitere Regel samt Ausnahmen und Lücke, Ticket 25 das Maß 492. Kein bestehendes Kriterium geändert, kein Haken gesetzt. Der Branch enthält `771c7c65b`; Merge also erst nach dem Urteil zu TICKET-4.

## Nachprüfung TICKET-4 bis 7 auf `771c7c65b`, 25. Dezember 2026

Ein Prüfer und ein Gegenprüfer, Proben in Kopien. **TICKET-4 (P1) ist weg, `fefe1b8d2` darf gemergt werden;** der Commit enthält auch `6b9e96ab1`, `52aae4540`, `771c7c65b` und `9edad43a5`.

- **TICKET-4:** Eine neue Listendatei ist in beiden Ordnern rot, für `imports/` auch im Rahmen-Schritt von `quality:static` (Exit 1; mit dem alten Skript Exit 0). Unterordner, andere Endung oder Schreibweise, Symlink, BOM, CRLF, Kommentare und doppelte Zeilen umgehen die Sperre nicht. Aufräumen bleibt grün, für jede der 20 und 33 Listen einzeln geprüft.
- **Grenze zu 17/4:** Wer Zahl und Zeile zusammen erhöht, bleibt grün und fällt nur im Diff auf, auch in einer geleerten, neu angelegten Liste. Das folgt aus der Zahl je Liste, die Entscheidung 81 (Punkt 4) annimmt. Ausdrücklich genannt war dem Nutzer nur der Tausch innerhalb einer Liste; ich berichte ihm die Grenze.
- **TICKET-6, 7:** weg. **TICKET-5:** als Grenze in Ticket 18 festgehalten; dazu gehört auch ein ganz fehlender Ordner `store-importers/`. Rot wird beides erst mit der scharfen Sperre in Ticket 25.
- Keine `expect`-Zeile entfernt, kein Kriterium geändert, kein Haken gesetzt. Nicht gelaufen: `quality:static` als Ganzes, `quality:change`, Typen, E2E; das folgt auf dem gemergten Stand.

**TICKET-11 (P2, neu).** Zieht eine Datei in einen Ordner ohne Liste um (heute `mcp-server`, `diagrams`), widersprechen sich zwei Prüfungen: Eine verlangt die neue Liste, die andere verbietet sie und rät, Importe zu lösen, obwohl keiner dazukam. Vorschlag: In der Meldung und in `docs/architecture.md` sagen, dass der Name dann in `scripts/lib/app-frame.mjs` gehört und eine Entscheidung braucht; dort auch die Grenze der neu angelegten Liste nennen.

**Nachprüfung TICKET-11:** `e8a11709b` (`pr-357/befunde-listenname-umzug`), am Diff gelesen: **weg, darf gemergt werden.** Meldung und `docs/architecture.md` nennen den Weg beim Umzug und die Grenze der neu angelegten Liste. Nur Text und eine zusätzliche `expect`-Zeile, die Regel ist unverändert.

## Beleg für TICKET-2 auf `68afc9ecd`, 25. Dezember 2026

CI-Lauf 51795536321 „Entwurf grün“ auf `68afc9ecd9849fea345002b5f8a559ef90aae82c` (nur Linux, nur Betroffenes): Unit-Tests 16 047 und 18 481, E2E 254, Typen, Format, oxlint und fallow grün. **TICKET-2 (P1): weg**, der Lauf enthält `c1002a6df`. Unter `src/` ist seit `cda558bca` nichts geändert.

| Kriterium | Haken? | Grund |
| --- | --- | --- |
| 07/3 | ja | Beleg wie bei TICKET-1, `src/` unverändert |
| 07/4 | ja (14:46 UTC) | `quality:change` grün, voller Check bis auf die 13 Fälle dieser Maschine grün, siehe `meilenstein-m1-rahmen.md` |
| 17/3, 17/4 | ja | `rahmen-liste.test.ts`, 112 Tests im Lauf; Grenze zu 17/4 siehe oben |
| 18/1 | ja | `importeure-der-rahmen-stores.test.ts`, 17 Tests im Lauf |
| 74/1 bis 74/4 | ja | siehe unten |

**17/4, Frage der Release-Sitzung (14:24 UTC):** Der Haken bleibt erlaubt. Ein neuer Import ist rot, ebenso eine neue Zeile ohne neue Zahl; dass eine genaue Zahl je Liste genügt, hat der Nutzer mit Entscheidung 81, Punkt 4, angenommen. Wer Zahl und Zeile zusammen erhöht, fällt nur im Diff auf. Diese Folge stand nicht ausdrücklich in der Frage; sie ist dem Nutzer im Bericht genannt. Widerspricht er, geht der Haken zurück. Achtung für später: 25/3 verlangt, dass ein neuer Import samt neuer Zeile rot ist, und erklärt es mit derselben Zahl.

## Ticket 74 auf `68afc9ecd`, 25. Dezember 2026

Ein Prüfer und ein Gegenprüfer. **74/1 bis 74/4 dürfen einen Haken bekommen.** NACHARBEIT-1 bis 3 und N1 bis N3 sind weg.

| Kriterium | Haken? | Grund |
| --- | --- | --- |
| 74/1 | ja | Der Kommentar nennt sechs Dialoge mit Auslöser und Fokus danach. Die Messung in der App haben wir nicht wiederholt; Befund und Code kamen im selben Commit |
| 74/2 | ja | `ModalDialog.test.ts`; Vorgabe zurückgenommen oder Abwahl unwirksam: rot |
| 74/3 | ja | Alle Angaben `return-focus` unverändert, keine Erwartung der Dialogtests geändert, Terminal- und Shell-Feld mit Gegenprobe |
| 74/4 | ja | `docs/howto/dialog.md` stimmt mit dem Code überein |

**TICKET-12 (P2, neu).** Die Nummer terminal/74 gibt es zweimal: seit `main` für den Prozessbaum, neu für den Bug „Fokus springt in die andere Session“. Vorschlag: den Bug auf die nächste freie Nummer umbenennen und die Verweise in oberflaechen-architektur/74 und app-rahmen/144 nachziehen. 82 ist inzwischen vergeben (REL-85).
