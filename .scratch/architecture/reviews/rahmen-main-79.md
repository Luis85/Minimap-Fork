# App-Rahmen: `main` mit #79 (Whiteboard-Bibliothek) nachgeführt

Geprüft: `pr-357/main-79` `9f2e3c043d5e64a97d445d4de16bffe62fab6cfa`, eigene Commits 6e200e955, faacf73cf, 7ac240f1d und die Handarbeit in den Merges, 25. Dezember 2026. Zwei Prüfer, ein Gegenprüfer. Der Prüfstand-Commit `7e6ae43cbb9c89f503b57202ea46984d5e89a7b3` hat denselben Baum.

**Kein P0, kein P1. Frei: `7e6ae43cbb9c89f503b57202ea46984d5e89a7b3`.** CI-Lauf 51811967563 auf genau diesem Commit grün (Schnellprüfung, betroffene Unit-Tests, Build und PTY, E2E unter Linux).

- Fokus nach „Neues Whiteboard“: richtig auf allen drei Wegen zum Dialog; Abbrechen, Esc und Fehler geben ihn zurück. Gegenproben rot. Dass er nach „Gruppe bearbeiten“ auf der Gruppenzeile bleibt, entspricht Ticket 74.
- Zahlen nachgemessen: 532 Importe in 320 Dateien, 28 Arten, 14 nach Maß; `main` 9f02c1e28 hat 525 in 317. RAHMEN351-3 und MAIN333-2 sind weg. Keine Ausgangsliste ist gewachsen, kein Kriterium geändert.
- `quality:change` grün (200 geerbte Befunde), 615 Regeltests grün. Unit-Tests laut Rahmen 36695 grün, 28 rot, dieselben 28 auch auf 76be9f239; das belegt die CI.

## Befunde, alle P2, owner rahmen

| ID | Verletzte Regel | Stelle | Vorschlag |
| --- | --- | --- | --- |
| RAHMEN79-1 | Das Rezept muss den einzigen Fall kennen, der davon abweicht: `return-focus="false"` nur, wenn der Aufrufer den Fokus selbst setzt | `docs/howto/dialog.md:14`, `ModalDialog.vue:30-33`; `WhiteboardCreateDialog.vue:93` setzt ihn nirgends | zweiten Grund nennen: Der Dialog öffnet eine Ansicht mit eigenen Tasten, der Auslöser bleibt sichtbar; Weg über `nextTick` |
| RAHMEN79-2 | Eine Angabe im Ticket, nach der gebaut wird, muss stimmen | Ticket 58, letzter Kommentar: „trifft nur `boardEditor`“; sechs Importe der Canvas gehen direkt in den Bereich `whiteboard` (`WhiteboardPreviewDrawing.vue:4`, `CanvasInkLayer.vue:10`, `CanvasPenPanel.vue:14`, `stores/whiteboard-library.ts:22`, `use-whiteboard-settled.ts:9`, `:10`) | Kommentar berichtigen; sonst scheitert später die Probe „Entfernen“ |
| RAHMEN79-3 | Eine genannte Entscheidung ist auf demselben Stand nachlesbar | Plan:18, Ticket 62:37 nennen Entscheidung 94, Ticket 17:92 die 92, 21:41 die 91, 72:33 die 93; der Plan endet hier bei 82 | `pr-357/entscheidungen-91` mitbringen oder den Ort nennen |
| RAHMEN79-4 | Aufzählung in Ticket 62 vollständig (A7, Entscheidung 20) | Ticket 62:38: Auch `terminalSession` hat zwei Leser (`SessionPluginEntry.vue:14`, `use-session-terminal.ts:77`) | „drei der bisherigen elf“ |

**Kommt aus `main`, eigenes Ticket wert (P2):** `groupRows` der Whiteboard-Bibliothek läuft bei einigen Tausend verschachtelten Gruppen (die Rahmen-Sitzung maß in Node 24: 2000 gehen, 3000 nicht; jetzt Ticket whiteboards/14) in einer präparierten `.minimap/whiteboards/index.json` in einen Stapelüberlauf, die Seitenleiste zeigt dann nichts.

**Frage an den Nutzer über den Rahmen, hält nichts auf:** Soll Ticket 28 verlangen, dass `frame/ribbon-order.ts` keinen Bereich mehr beim Namen nennt? Heute stehen dort drei, der dritte (`whiteboards`) kommt aus main.

Nicht geprüft: E2E lokal, Windows, macOS, Screenreader.

## Nachprüfung `pr-357/befunde-main-79` auf `6ea3b2a44da3d845788f14b088c910bc53db772c`

**RAHMEN79-1 bis 4 sind weg, mergebar** nach `7e6ae43cb`. Fünf Dateien: vier Dokumente und ein Kommentar in `ModalDialog.vue`, kein Verhalten, kein Kriterium, keine Erwartung geändert. 615 Regeltests grün. Allein gelesen.

## Entwurf nachgezogen: `pr-357/main-79-entwurf` auf `93adfcce9ffc72e2af35d84891df82333088acb1`

**Mergebar** nach 6ea3b2a44. Nur Dokumente, 615 Regeltests grün. Gegen die angenommene Fassung f5520c3c0 sind allein Zahlen nachgemessen und die Nachträge zu #79 aus dem Stand erhalten; keine Entscheidung und kein Kriterium des Nutzers geändert. `boardEditor` ist als `whiteboard.board-editor` ergänzt und als nicht einzeln bestätigt gekennzeichnet: Das braucht noch das Ja des Nutzers, spätestens vor Ticket 62.

## Übergangsregeln: `pr-357/befunde-stufe-1` auf `2fcd45dc39504e642bb133dc45fb340e019b8c2d`

**Mergebar.** Nur Kommentare in acht Tickets und ein Verweis, 615 Regeltests grün, kein Kriterium geändert. Allein gelesen; die Fundstellen nur stichprobenweise am Code geprüft.

- **RAHMEN-ST1-1 (P1, owner rahmen, vor dem Bau von Ticket 23 zu klären):** *Regel A16 und Kriterium 3 von Ticket 23: Ein Wechsel des Tabs fragt nie.* Der neue Kommentar in Ticket 23 sagt, die alten Wächter fragen „auch beim Wechsel des Tabs“ weiter. Ein Kommentar kann ein Kriterium nicht einschränken. Heute melden Workflows, Whiteboard und Design-Studio solche Wächter über `guardPage` an. Entweder gilt das Kriterium nur für umgezogene Bereiche, dann sagt es das selbst und der Nutzer bestätigt es, oder der Übergang fragt beim Wechsel nicht. Dieselbe Frage steht für die Workflows schon beim Nutzer (Ticket 50).

**RAHMEN-ST1-1 weg auf `be069550944681d8282c639ab4118549f72863ae`, mergebar.** Der Kommentar schränkt das Kriterium nicht mehr ein; bis zur Antwort des Nutzers gilt es, wie es dasteht. Ticket 23 beginnt erst danach. `boardEditor` folgt laut Rahmen aus A7, der Nutzer wird informiert und kann widersprechen. 615 Regeltests grün.

## Entscheidungen 121 bis 124, `pr-357/entscheidungen-121-124` auf `edb49523e9010e4896f3863e8e389678ea76edab`

Selbst gelesen (`git diff be0695509 edb49523e`, nur Dokumente). **Mergebar.** Alle vier Antworten stehen so im Leitstand des Nutzers. Plan und Tickets 21, 23, 25, 28, 50 und 62 geben sie im Sinn richtig wieder, der alte Wortlaut steht je unter Comments. `ribbon-order.ts` nennt heute wirklich drei Bereiche. 615 Regeltests grün. RAHMEN-ST1-1 ist damit beantwortet, Ticket 23 darf beginnen.

- **RAHMEN121-1 (P1, owner rahmen; hält nicht den Merge, aber den Bau von Ticket 84).** *Regel, Entscheidung 121: Die Frage fällt je Bereich weg, wenn er umgezogen ist und seine Entwürfe selbst behält.* Ein Kriterium dafür bekommen nur die Workflows (50). Die beiden anderen Seiten mit `guardPage`, die Whiteboard-Bibliothek (`use-whiteboard-sync.ts`, Bereich `canvas`, nicht 58) und das Design-Studio (`use-studio-draft.ts`), haben kein eigenes Umzugsticket, nur 84, und dort steht nichts zu Entwürfen. So endet die Übergangsregel für sie nie, oder die Frage fällt, ohne dass der Entwurf bleibt. Vorschlag: Kriterium in 84 wie in 50, für beide Seiten.

**RAHMEN121-1 weg auf `1f7a06e5c681bcb64d9edcd961301f0d9fdd435d` (`pr-357/befunde-rahmen121`), mergebar.** Ticket 84 verlangt für beide Seiten eigene Entwürfe, keine Frage beim Wechsel und weiter die Frage beim Schließen, mit Test je Seite. 615 Regeltests grün.

## Entscheidungen 125 bis 128, `aceba676f8c9afd180b512873eac50c2766aab2b` (`pr-357/entwurf-g5`)

Nur Dokumente gegenüber `dc9ed45f5`, 615 Regeltests grün. Das „ja“ des Nutzers steht im Original in der Design-Sitzung (25.12.2026, 17:11 UTC) auf genau diese vier Vorschläge. Neue Kriterien in 23, 25 und 27 verschärfen; die einzige Lockerung (Entscheidung 127, einmalige Zeilen beim Scharfstellen) hat der Nutzer entschieden. **Mergebar.** Beim Merge mit `main` nachzuziehen: Ist der Import aus `use-page-exists.ts` gelöst statt eingetragen, passen der Kommentar in Ticket 17 und das Kriterium in Ticket 27 nicht mehr.
