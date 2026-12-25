# ADR „Kern ohne Fenster mit lokaler Tür“ (agenten-zugriff/31)

Geprüft und gegengeprüft am 25. Dezember 2026. Commit `d8a4b4385`, Branch `pr-369/agenten-zugriff-31`, Basis `6e0c2ec4f`. Reine Dokumentation. **Behebung:** AZ31-1 bis 5 und 7 bis 9 weg mit `eb604a478` (Kopf `838b88fab`), am Diff und am Plan nachgeprüft; AZ31-6 steht im ADR unter „Offen“ und wartet auf den Nutzer, AZ31-10 auf den Abgleich mit #351.

**Kriterien:**

| Kriterium | Urteil |
| --- | --- |
| 1, ADR mit freier Nummer, Entscheidungen, verworfenen Wegen, Name des Befehls | alles vorhanden, aber die Gründe sind abgeleitet und nicht gekennzeichnet (AZ31-4) |
| 2, Nachträge an 0024, 0030, 0034 | erfüllt; „hinter die Nachträge aus #351“ erst nach dem Abgleich prüfbar |
| 3, Grenze von E13 wörtlich | erfüllt; die genannte Datei kommt erst mit #351 |
| 4, Glossar | erfüllt; „der Eintrag Agenten-API aus #351 bleibt“ erst nach dem Abgleich prüfbar |
| 5, Quelle in der Zielarchitektur | **verfehlt** (AZ31-1, AZ31-2); die Verweise selbst sind heil |

Nummer `0059` ist in allen Refs des Klons frei; `0057` und `0058` liegen laut `pakete-m2.md` auf `feature/azure-devops`, hier nicht prüfbar. Die elf Abweichungen: keine eingebaut.

## AZ31-1. P1 · Eine entschiedene Frage steht mit dem neuen ADR als Quelle weiter als offen da

**Stelle:** `docs/architecture.md:212`, dazu `docs/adr/0059-kern-ohne-fenster-mit-lokaler-tuer.md:22`

**Befund:** Die Zeile fragt, wer ohne Fenster eine offene Anfrage beantwortet, und sagt „Nicht im ersten Inkrement … (ADR 0059)“. E85 hat das entschieden (dieselbe Rückfrage im Terminal beantwortet sie), E97 legt das Ticket (agenten-zugriff/46) ins erste Inkrement. Der ADR sagt dazu nichts, trägt die Aussage also nicht. Der Wortlaut war schon veraltet; der Commit ändert die Zeile und gibt ihr diese Quelle.

**Vorschlag:** Nur die Frage nach dem Aufrufer ohne Terminal stehen lassen. Im ADR den zweiten Satz aus E85 ergänzen.

## AZ31-2. P1 · Eine Regel, die niemand entschieden hat, steht als Entscheidung des Nutzers in der Zielarchitektur

**Stelle:** `docs/architecture.md:58`; unvollständig auch der ADR, Zeile 23, und der Nachtrag in 0024

**Befund:** Neu ist „eigene Rahmen der Tür haben **nur** `minimap stop` und `minimap token`“, geführt unter „Nutzer, 23.12.2026“. Dieses „nur“ hat niemand entschieden. Es widerspricht A3 (die Rückfrage zur Stufe gehört dazu), agenten-zugriff/46 („ein weiterer Rahmen der Tür“) und agenten-zugriff/39 (`list` bleibt).

**Vorschlag:** „nur“ streichen, Rückfrage und `list` nennen, an allen drei Stellen gleich, und nicht unter dem 23.12. führen.

## P2

| Nr. | Stelle | Befund | Vorschlag |
| --- | --- | --- | --- |
| AZ31-3 | ADR, Zeile 37 | „Ein Prozess je Profil hält die Regel ‚nie zwei Schreiber‘ von selbst ein“ ist falsch: `minimap autopilot` ist ein zweiter Prozess (Zeile 14), und nach einem Absturz schreiben abgelöste Läufe weiter (A24, E105). Zuerst beheben, es ist die wichtigste Regel. | auf das Register und A24 verweisen |
| AZ31-4 | ADR, Zeilen 3, 41, 46–49 | Der Kopf nennt den Inhalt „Entscheidungen des Nutzers“, neu sei nur der Befehlsname; „Warum“ und „Verworfen“ sind aber abgeleitet. „Mit Frist“ steht in E22, nicht in 0034, und bei `serve` ist die Erteilung praktisch unbefristet. „Ein kopiertes Token trüge sie mit“ ist ungenau. | einen Satz davor: Gründe abgeleitet, nicht im Grilling festgehalten; die Folge der Frist benennen |
| AZ31-5 | ADR, Zeilen 13, 16; Glossar „Kern ohne Fenster“ | Strg+C steht als sofortiges Ende da. A25 verlangt: wie `minimap stop`, erst ein zweites Mal binnen fünf Sekunden beendet. | A25 ergänzen, ebenso E256 (Terminal zu, Kern endet), das nach dem Commit entschieden wurde |
| AZ31-6 | ADR, Zeile 21; `src/main/agent-api/access-register.ts`, `grant()` | `minimap token grant` senkt am heutigen Register einen laufenden `control`-Zugriff auf `see`, lehnt eine offene Anfrage still ab und hebt ein „Aus“ auf (nachgestellt). | Frage 1, dann im ADR und in Ticket 35 festlegen |
| AZ31-7 | ADR, Zeilen 16, 19, 23 | Der Plan bindet auch `minimap stop` an ein interaktives Terminal (Abschnitt zu den Befehlen an der Tür); ADR und Ticket 33 sagen das nicht. | übernehmen oder die Abweichung benennen |
| AZ31-8 | ADR, Zeilen 21, 53; agenten-zugriff/45, Kriterium 1 | Das Journal der Erteilungen aus E84 fehlt, und `minimap token grant` fehlt in der Aufzählung der Wege | beides nachtragen |
| AZ31-9 | `docs/architecture.md:54` | „ohne Fenster startet ihn nur `minimap serve`“ widerspricht E98 (`minimap autopilot`) | Ausnahme nennen |
| AZ31-10 | ADR, Zeile 53; Nachträge an 0024 und 0034; Glossar | Vor dem Abgleich mit #351 geschrieben; die Datei `session-server-files.ts` gibt es im Stand noch nicht | keine Haken an 2 bis 4 vor dem Abgleich; im Ticket festhalten, was dann nachzuziehen ist |

## Fragen, die Plan und Ticket nicht beantworten

1. Was tut `minimap token grant`, wenn schon eine höhere Stufe läuft, eine Anfrage offen ist oder das Fenster den Zugriff auf „Aus“ gestellt hat? (vor Ticket 35)
2. Zählt ein in den Tray verborgenes Fenster (`0025-schliessen-legt-das-fenster-in-den-tray`) bei `minimap stop`, Strg+C und `core.status` als offen? Zählt es, lässt sich der Kern nach dem Schließen des Fensters nie mit einem einfachen `stop` beenden. (vor 33 und 34)
3. Was tut `minimap serve`, wenn die Tür in den Einstellungen aus ist (`mcpServerMinimap`): starten, ablehnen oder darauf hinweisen? (vor 32)

Widerlegt: Der Grund gegen „Tokens nur über Fenster oder Handy“ trägt (Koppeln braucht ein Fenster, E87). Nicht geprüft: offene Pull Requests auf GitHub, Laufzeitverhalten, der Inhalt von #351.

## Nachprüfung, 25. Dezember 2026, 13:25 UTC

`838b88fab`, von mir am Diff gelesen und gegen E13, E17, E22, E23, E70, E84, E85, E87, E97, E98, E105, E256, A3, A24 und A25 gehalten. Beide P1 sind weg: Die Frage nach der offenen Anfrage steht nicht mehr als offen da, und die Rahmen der Tür sind vollständig und ohne „nur“ genannt. Die Gründe sind als abgeleitet gekennzeichnet. Kein Kriterium geändert, kein Haken gesetzt.

Rest für die Tickets, nicht für diesen Commit: Dass `minimap stop` ein interaktives Terminal verlangt, steht in keinem Kriterium von agenten-zugriff/33; `minimap token grant` steht in agenten-zugriff/45 nur im Kommentar. Kriterium 2 bis 4 bleiben offen bis zum Abgleich mit #351.

## Die drei Nutzerfragen sind entschieden, 25. Dezember 2026

E260 (`minimap serve` bei ausgeschaltetem Server), E261 (Fenster im Infobereich zählt nicht als offen) und E262 (`minimap token grant` ändert nichts und nennt den Grund) stehen seit `64033fb07` im Plan. Mit den Antworten des Nutzers im Leitstand (13:21 bis 13:22 UTC) verglichen: Sie stimmen überein. Der Merge ändert nur diese drei Zeilen. `960edace9` trägt sie ins ADR 0059 und in die Tickets 32 bis 35, am Diff nachgeprüft: Wortlaut richtig, kein Kriterium geändert, kein Haken gesetzt. **AZ31-6 ist weg.** Offen bleibt AZ31-10 (nach #351).
