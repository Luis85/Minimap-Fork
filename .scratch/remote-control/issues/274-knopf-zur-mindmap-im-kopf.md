---
stage: verify
---

# 274: Ein Knopf zur Mindmap im Kopf, wenn es eine gibt

**What to build:** Gehört ein Chat zu einem Gespräch mit mehreren Chats, steht im Kopf ein Knopf zur Mindmap. Auch ein Pull Request oder Ticket, das mit einem solchen Chat verknüpft ist, führt dorthin.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-083 · Verwandt: 71 (Mindmap), 238 (Verknüpfungen), 248 (Mindmap behält Beendetes), 260 (Menü „⋯“), 273 (Kreis ohne Zahl)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Ausserdem soll der button zur minimap erscheinen wenn die session oder item teil eines knowledgegraphen ist“

**Nutzen:** Man sieht sofort, dass es zu diesem Chat verwandte Arbeit gibt, und kommt mit einem Tipp hin.

## Befund

**Belegt** (nur gelesen):

- Den Weg zur Mindmap gibt es heute im Menü „⋯“ (`ChatMenu.vue`) und in der Liste der Chats, nicht im Kopf. Im Menü steht er auch, wenn der Chat allein ist.
- Die Mindmap besteht nur aus Chats, die durch Abzweigen oder Zusammenführen entstanden (`treeOf`, `use-branches.ts`). Tickets, Features und Pull Requests kommen darin nicht als Knoten vor.
- Pull Request, Ticket und Bericht haben keinen Weg zur Mindmap.
- Einen „Knowledge Graph“ kennt das Projekt weder im Code noch im Glossar.
- Der Kopf darf nach 134 höchstens zwei Aktionen haben, und beide Plätze sind belegt. Mit 273 wird etwa die Breite eines Knopfs frei.

## Vorschlag

Der Knopf erscheint nur, wenn es etwas zu sehen gibt, also ab zwei Chats im Gespräch. Damit hat der Kopf dann drei Aktionen; die Grenze aus 134 wird für diesen Fall gelockert.

## Abnahmekriterien

- [x] Gehört der Chat zu einem Gespräch mit mindestens zwei Chats, steht der Knopf im Kopf und öffnet die Mindmap bei diesem Chat. Zurück führt in den Chat.
  - Prüfung: standard · Komponententest
- [x] Ist der Chat allein, fehlt der Knopf ohne Lücke. Entsteht ein Zweig, erscheint er ohne Neuladen.
  - Prüfung: standard · Komponententest
- [x] Ist ein Pull Request oder Ticket mit einem solchen Chat verknüpft, hat seine Ansicht denselben Knopf. Bei mehreren Gesprächen wählt der Nutzer.
  - Prüfung: standard · Komponententest je Ansicht
- [ ] Der Titel bleibt bei 320 und 390 Pixel mit allen drei Knöpfen lesbar, und jedes Ziel ist 44 Pixel groß.
  - Prüfung: review · Bilder bei beiden Breiten · Nutzer
- [x] Der Knopf hat für Vorleser einen Namen mit der Zahl der Chats.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahme: „Minimap“ meint hier die Mindmap. Ob der „Knowledge Graph“ die heutige Mindmap ist oder ein größerer Graph mit Tickets, Features und Pull Requests als Knoten, ist beim Nutzer angefragt (FB-083). Der größere Graph wäre ein eigenes Ticket.
- 27.12.2026, Projektleitung: Mit drei Aktionen im Kopf einverstanden, aber nur, wenn es eine Mindmap gibt. Freigabe nach der Antwort des Nutzers; ein größerer Graph wäre ein eigenes Ticket und hält den Knopf nicht auf.
- 27.12.2026, Entscheidung des Nutzers: Die heutige Mindmap genügt zunächst. Freigegeben, mit 275 und 277. Ein größerer Graph wird hier nicht vorbereitet.
- 27.12.2026, Umsetzung: Gebaut. Der Knopf steht im Kopf von Chat, Pull Request und Ticket (auch Feature und Epic), sobald ein Chat dazu zu einem Gespräch aus mehreren gehört; bei mehreren Gesprächen öffnet er eine Wahl. Vom Pull Request und Ticket führt „Zurück“ wieder dorthin, vom Chat in den Chat. Der Eintrag im Menü „⋯“ bleibt.
  - Gemessen: Alle Ziele 44 Pixel; für den Titel bleiben bei 320 Pixel 120 Pixel in zwei Zeilen, bei 390 Pixel 190. Ob das bei 320 Pixel genügt, entscheidet der Nutzer an den Bildern.
  - Den Knopf am Ticket sieht heute, wer es aus einem Chat oder Bericht öffnet; andere Wege zu einem Ticket hat das Handy noch nicht.
- 27.12.2026, Umsetzung: CI von `a915f23496` ist grün (Lauf 52123978025, `Entwurf grün`). Offen: ob der Titel bei 320 Pixel mit drei Knöpfen genügt; das entscheidet der Nutzer.
- 28.12.2026, Umsetzung: Mit 307 sitzt der Knopf des Chats im Eingabefeld. Die Frage, ob der Titel bei 320 px neben drei Knöpfen genügt, ist damit erledigt.
