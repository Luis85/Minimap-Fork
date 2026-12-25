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
