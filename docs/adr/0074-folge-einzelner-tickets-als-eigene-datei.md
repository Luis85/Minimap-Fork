# Die Folge einzelner Tickets steht in einer eigenen Datei

1. Januar 2027 · Ticket `workflow-board/101` · Ablage vom Nutzer entschieden am 1. Januar 2027; der Solution Architekt liest gegen

## Ausgangslage

Der Autopilot ordnet nach Epic, Feature und kleinster Ticketnummer. Wer ein einzelnes Ticket vorziehen will, müsste dafür ein ganzes Feature vorziehen.

## Entscheidung

**Die Folge einzelner Tickets steht als eigene Datei unter `.minimap/` und nennt nur ausdrücklich geordnete Tickets; sie geht der Ordnung nach Epic, Feature und Nummer vor. Es gilt allein die Fassung im Hauptordner, geändert wird sie nur gegen den gelesenen Stand. Die Folge sagt, was zuerst kommt, nie, wer daran arbeitet.**

- **Datei:** `.minimap/ticket-order.json` mit `version` (heute 1) und `tickets`, je Zeile `<bereich>/<nn>`. Das Format steht in [issue-tracker.md](../agents/issue-tracker.md#order-of-single-tickets-minimapticket-orderjson).
- **Hauptordner:** der in Minimap geöffnete Ordner. Wer in einem seiner Worktrees arbeitet, liest und ändert dieselbe Folge. Ein Worktree, den jemand selbst als Umgebung öffnet, ist wie beim Board eine eigene Umgebung.
- **Ändern:** Der Aufrufer schickt die ganze Folge mit dem Stand, den er las. Passt der Stand nicht, auch weil die Datei erst entstand, verschwand oder von Hand geändert wurde, schreibt Minimap nichts.
- **Überspringen:** Erledigte, archivierte und fehlende Tickets überspringt der Leser; Lesen schreibt nie. Beim nächsten Ordnen fallen sie heraus, und die Antwort nennt sie. Was sich nur gerade nicht lesen lässt, bleibt, auch wenn es ein Worktree oder `.minimap/workflow.json` ist.
- **Doppelte Nummer:** Ein Eintrag meint jedes Ticket mit dieser Nummer im Bereich. Haben zwei dieselbe, stehen beide an dieser Stelle, auch wenn eines davon erledigt ist. Abhilfe ist eine eigene Nummer.
- **Unlesbar oder aus einer neueren Fassung:** Es gilt die Ordnung nach Epic, Feature und Nummer. Minimap nennt den Grund im Feature Backlog und überschreibt die Datei nicht.
- **Rechte** wie bei der Rangfolge der Features: lesen mit „Sehen“, ändern mit „Steuern“, auch für einen Agenten. Ein Umsetzer schreibt die Datei nicht.
- **Autopilot:** Die Folge geht auch dem Rang freigegebener Pull Requests vor. Sperren, Grenzen je Pull Request und Fastlane gelten weiter.

## Folgen

- Ordnen hinterlässt eine uncommittete Änderung. Andere Rechner sehen sie erst nach Commit und Push; das Teilen auf Klick baut `workflow-board/102`.
- Nach dem Umbenennen eines Bereichs zählen seine alten Einträge als fehlend; seine Tickets stehen wieder in der Ordnung nach Epic, Feature und Nummer.
- Stoßen zwei Branches beim Mergen in der Datei zusammen, gilt bis zum Auflösen die alte Ordnung.

## Verworfen

- **In `.minimap/workflow.json`:** Die Folge ändert sich täglich, Spalten und Prompts selten. Eine gemeinsame Datei vermehrt Konflikte, und „ordnen“ ließe sich schlechter von „konfigurieren“ trennen.
- **Im Ticket:** Umordnen träfe Dateien, die gerade in Ticket-Branches bearbeitet werden, und jeder Branch hätte einen anderen Rang.
