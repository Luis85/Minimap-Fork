# workflow-board/67, Nachprüfung durch das zweite Review

Vorher: [board-operationen.md](board-operationen.md), Urteil auf `26e0fadf6303dd9993472a9c32e6b775da93a50a`. Nachgeprüft auf `e17a6c971d955871fec1349cc9adc14da3867c6f` (`pr-369/befunde-board67-2`, enthält `4ff1d3559824c701df35ff423d6d8dc55e6967ec` und `stand-m2` 3ea4f1665). Zwei Prüfer, danach eine Gegenprüfung durch die leitende Sitzung mit wiederholten Proben.

**Urteil: hält** wegen M2-1, M2-3 und M2-4. BOARD67-1 bis 3 und 5 bis 10 sind auf den gemeldeten Wegen weg; BOARD67-4 war es schon.

| Kriterium | Stand |
| --- | --- |
| 1, 2, 3, 5, 6, 7 | belegt |
| 4 | nicht belegt, M2-1 |

Lokal: Regeltests 1288 grün und 1 rot (M2-3), Typprüfung aller Teile, `quality:static` und `quality:change` grün, Unit-Tests der betroffenen Ordner 5083 grün und 2 rot ohne Bezug zum Paket (`ssh-keygen` fehlt hier; `package-sources`, laut erstem Review vorher rot). Nicht geprüft: E2E, echtes Windows und macOS, Absturz mitten im Schreiben. Geänderte bestehende Erwartungen: nur Listen, die um die drei Operationen wachsen, und Felder wegen `worktreesKnown`; keine abgeschwächt.

## M2-1 (P1, owner umbau): `board.create-ticket` ändert das CLI-Gesicht

- **Regel:** Kriterium 4 des Tickets: Der Diff ändert keine Datei der Gesichter, `src/shared/agent-api/cli-face.ts` ist dort genannt. E97: Braucht ein Gesicht für die drei Operationen eigenen Code neben dem Katalogeintrag, halten die Schritte nach dem Board an, bis der Nutzer neu entschieden hat.
- **Beleg:** `4ff1d3559824c701df35ff423d6d8dc55e6967ec` fügt in `cli-face.ts` `flagSchemaOf` ein. Anlass ist `feature: v.nullable(featureName)` in `src/shared/workflow/new-ticket.ts`; keine andere Operation des Katalogs unter `src/shared/agent-api/operations/` nutzt `nullable`. Ohne die Änderung gälte `--feature` als JSON, und `--feature checkout` wäre `invalid-input` (am Code gelesen, nicht nachgestellt). Die übrigen Gesichter aus dem Kriterium sind unverändert.
- **Einordnung:** Die Funktion ist allgemein und nennt das Board nicht. Nach dem Wortlaut verfehlt sie das Kriterium trotzdem, und das Ergebnis des Hypothesentests (workflow-board/68) hängt daran.
- **Entscheidung (Art-Director, 25. Dezember 2026, 18:19 UTC), sie ersetzt den Vorschlag darunter:** `cli-face.ts` gleicht wieder `stand-m2`; `board.create-ticket` verlangt `feature` als Text, ohne `null` und nicht weglassbar. „Ohne Feature“ kommt mit workflow-board/72 und agenten-zugriff/54.
- **Vorschlag:** `cli-face.ts` zurücknehmen. Im Katalogeintrag wird `feature` ein optionaler Text; fehlt er, legt der Handler das Ticket mit `feature: null` an, und die Beschreibung sagt es. Der Vertrag des Fensters bleibt, wie er ist. Dann geht „Ohne Feature“ auch mit Flags statt nur über JSON.

## M2-2 (P2, owner improvement): Neues Ticket in ein nur im Worktree eingestelltes Feature

- **Regel:** Ein eingestelltes Feature nimmt keine neue Arbeit an, so wie das Board es zeigt (BOARD67-1).
- **Beleg:** gemeldet von Improvement, von beiden Prüfern durch das Tor nachgestellt, Probe wiederholt: `src/main/workflow/write-ticket.ts:200` liest nur die `spec.md` des Ordners, in den geschrieben wird. Liegt das Feature im Hauptordner ohne `spec.md`, `map.md` und `issues/`, zeigt das Board es aus einem Worktree als eingestellt, und das Ticket entsteht trotzdem.
- **Entscheidung:** ablehnen mit `feature-sunset`. Hält das Paket nicht auf.

## M2-3 (P1, owner umbau): Regeltest zur Plattform-Suite ist rot

- **Regel:** Ein Test, der nach dem echten Betriebssystem überspringt, steht in `*.platform.test.ts` (`AGENTS.md`, `tests/lint/plattform-suite.test.ts`).
- **Beleg:** Projekt `lint` auf `e17a6c971d955871fec1349cc9adc14da3867c6f`: 1288 Tests grün, 1 rot. Genannt ist `tests/unit/main/ipc/routes/workflow.board-tickets.test.ts:187`, eine neue Datei dieses Pakets.
- **Vorschlag:** diesen Fall in eine Datei `*.platform.test.ts` daneben legen. Keine Ausnahme im Regeltest.
- **Folge:** Danach zeigt `board.show` das Feature nicht mehr als eingestellt, und das vorher gesperrte Ticket lässt sich verschieben. Prüfer B nannte P1; ich bleibe bei P2, weil die Lage selten ist und das Fenster sich auf `stand-m2` genauso verhält.

## M2-4 (P1, owner improvement): Findet das Board das Feature nicht, gilt es als nicht eingestellt

- **Regel:** In einem eingestellten Feature behält ein Ticket Spalte und Status (BOARD67-1).
- **Beleg:** `boardFacts` in `src/main/workflow/write-ticket.ts` (10b83d549) macht aus einem Lesefehler und aus einem fehlenden Feature `featureSunset: false`. Nachgestellt an `updateTicket`, `spec.md` jeweils eingestellt, Wechsel des Status: Auflisten von `.scratch` oder `.scratch/f` scheitert, Feature hinter der Grenze von 500, Ordner `ideen` und `.weg`, andere Schreibweise auf einem Dateisystem ohne Groß und klein. `stand-m2` lehnt alle ab, der geprüfte Commit schreibt. Durch das Tor nur, wenn das Lesen zwischen der Prüfung auf dem Board und dem Schreiben scheitert.
- **Stufe:** Beide Prüfer nannten P2. Ich stufe es als P1 ein, weil das Paket einen vorhandenen Schutz schwächt.
- **Vorschlag:** Bei `board.problem`, oder wenn das Feature im Ergebnis fehlt, die `spec.md` im Ordner des Tickets fragen wie vorher (`isFeatureSunset`). Test je Lesefehler, für das 501. Feature und die andere Schreibweise. Zusammen mit M2-2, dieselbe Datei.

## P2, owner improvement

- **M2-5:** *`ok` heißt brauchbares Ergebnis.* Hat ein Feature schon 2000 Tickets, meldet `board.create-ticket` Erfolg ohne `revision`; `board.show` nennt das Ticket nicht, `board.move-ticket` antwortet `not-found`. Ebenso „Ohne Feature“ bei 500 anderen Features. Nachgestellt. Vorschlag: in der Antwort sagen, dass es über der Grenze liegt.
- **M2-6:** *Der Kommentar verspricht Python `splitlines`.* `LINE_BREAK` in `src/shared/text-shape.ts` lässt U+001C bis U+001E stehen. Minimap selbst liest daran keine Zeile. Vorschlag: aufnehmen, Test ergänzen.
- **M2-7:** *Fremder Text setzt keinen Status.* U+2028 in `sourcePath` beim Import und in der Beschreibung eines neuen Features setzt über das Frontmatter `resolved` oder `sunset`. Nachgestellt, besteht schon auf `stand-m2`, über `board.*` nicht erreichbar. Vorschlag: `jsonLine` nutzen.
- **M2-8:** Namen, die Windows nicht kennt (`05-was?.md`), stehen in `board.show`, sind aber beim Verschieben `not-found`. Ist ein Feature-Ordner ein Link auf einen anderen, vergeben gleichzeitige Anlagen Nummern doppelt. Bei einem einzelnen zu großen Feature rät `reply-too-large` weiter zu „ask for one feature“.

## Nachprüfung auf `4cecbb942fb6f7a0de2fde8fc41ba5598362e0f7`

**Hält nur noch wegen M2-4.** Unterschied zu `e17a6c971` allein gelesen.

- **M2-1 weg:** Keine Datei der Gesichter weicht von `stand-m2` `a676482a2` ab; `feature` ist wieder Pflichttext, `null` nimmt nur der Vertrag des Fensters. Kriterium 4 ist damit belegt.
- **M2-3 weg:** Der Fall steht in `workflow.board-tickets.platform.test.ts`, 1 von 1 grün; keine Ausnahme im Regeltest.
- **Neues Kriterium zu E275 belegt:** beide Wechsel mit „Steuern“ erlaubt, mit „Sehen“ abgewiesen und die Datei unverändert; die Beschreibung ist in CLI und MCP gleich.
- **Umbenennung** `oneLine` in `singleLine` nur im Namen, Verhalten gleich. Handkonflikte des Merges nur in drei Tickets, beide Seiten geblieben.
- Weggefallene Erwartungen gehören zum zurückgenommenen Weg mit `null`, der nie im Stand war.
- Hier gefahren: 1296 Regeltests, 3034 Tests zu Board, Workflow und Agenten-API. Typen, `quality` und `check:push` laut Bau. Konfliktfrei gegen `stand-m2` `21c7251f8`. E2E nicht gefahren.

## Nachprüfung auf `2c4d4ec536fd62b64f1bad71acb7108cdb59459f`

**Urteil: frei.** M2-4 und M2-2 sind weg; kein offener P0 oder P1 am Paket. Der Commit (`pr-369/befunde-board67-4`) enthält das Paket `4cecbb942`, `stand-m2` `e8b05e8e5` und vier Commits an `write-ticket.ts`; beide Merges gleichen dem automatischen Ergebnis.

- **M2-4:** Gesperrt ist, was die `spec.md` im Hauptordner einstellt oder das Board als eingestellt zeigt. Der Hauptordner wird vor dem Board gelesen; damit sperrt die neue Regel alles, was `stand-m2` sperrt. Eigene Probe (`updateTicket` und `createTicket`, 14 Lagen je drei Änderungen) gegen `e8b05e8e5`: kein Fall wird erlaubt, der dort abgelehnt ist. Die fünf Lagen aus dem Befund lehnen alle ab.
- **M2-2:** Anlegen in ein nur im Worktree eingestelltes Feature antwortet `sunset`, im Hauptordner entsteht nichts.
- **Läufe hier:** 1299 Regeltests, alle Typprüfungen mit `vue-tsc`, `quality:static` und `quality:change` grün; 6246 Tests grün, 2 rot, beide vorher bekannt (`git-panel-native`, `package-sources`). E2E zu Tickets, Features und Backlog ordnen 20 von 20. Die eine geschätzte CRAP (`moveRefusalOf`) liegt gemessen unter der Schwelle. Keine Ausnahmeliste geändert.
- **M2-46 (P2, owner improvement):** Scheitert das erste Lesen der `spec.md` im Hauptordner einmal, sperrt ein alter Worktree mit `sunset`, obwohl das zweite Lesen „aktiv“ sagt. Kommt mit M2-5 bis M2-8.
- **M2-47 (P2, owner improvement):** Ist die `spec.md` im Hauptordner dauerhaft unlesbar, sperrt derselbe Worktree, auch wenn das Board das Feature aus einer gelesenen `spec.md` aktiv zeigt. Nach BOARD67-1 gilt, was das Board zeigt: Hat das Board eine `spec.md` wirklich gelesen, gilt sie; sonst bleibt gesperrt.
- Nicht geprüft: Windows, macOS, Absturz mitten im Schreiben.
