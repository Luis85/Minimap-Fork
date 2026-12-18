# Anforderungen importieren ausprobieren

Clickdummy zu [workflow-board/61](../../issues/61-clickdummy-import-dialog.md) auf der Clickdummy-Werkbank. Er zeigt das echte Fenster der App (`App.vue`) mit dem Feature Backlog und den Beispieldaten aus `tests/web/` (Umgebung „Nordlicht“). Neu sind:

- [`BacklogMoreMenu.vue`](BacklogMoreMenu.vue): „⋯“ in der Kopfzeile des Feature Backlogs mit „Anforderungen importieren …“ (Spec Entscheidung 12).
- [`ImportRequirementsDialog.vue`](ImportRequirementsDialog.vue) mit [`ImportSource.vue`](ImportSource.vue), [`ImportFields.vue`](ImportFields.vue), [`ImportTypes.vue`](ImportTypes.vue), [`ImportStatuses.vue`](ImportStatuses.vue), [`ImportPreview.vue`](ImportPreview.vue), [`ImportResult.vue`](ImportResult.vue) und [`import-dialog.css`](import-dialog.css): der Dialog. Er bekommt alles als View-Model ([`modell.ts`](modell.ts), `ImportDialogView`) und meldet jede Wahl als Ereignis; so kann er beim Bau (62) nach `src/renderer/src/components/workflow/` umziehen.
- [`Entwurf.vue`](Entwurf.vue): nur für den Clickdummy. Er hängt „⋯“ per Teleport in die Kopfzeile und steht für das, was der Browser nicht hat: Ordnerdialog, Lesen der Quelle und Schreiben, als Zeitgeber über erfundene Daten aus [`zustaende.ts`](zustaende.ts).

Echt sind Rahmen und Tasten des Dialogs (`WorkflowDialog`, `DialogCancelButton`), das Menü (`usePopupMenu`), die Statuswörter (`statusWords`), die Ticket-Arten (`types`), die Gründe gescheiterter Dateien (`fileReasonText`) und alle Texte aus dem Katalog (`workflow.requirementsImport` in `src/shared/i18n/de|en/workflow/requirements-import.ts`). Erfunden sind die Quelle (`~/Vaults/Tischplaner/Anforderungen`, ein ausgedachtes Tischreservierungs-Produkt), ihre Typen, Status, Dateinamen und die Zählung der Vorschau.

## Öffnen

- Mit Neuladen: `npm run clickdummy -- workflow-board/anforderungen-importieren`, dann die Adresse aus der Ausgabe.
- Ohne Server: `npm run clickdummy:build -- workflow-board/anforderungen-importieren` schreibt `dist/clickdummy.html` (nicht im Repo); sie öffnet über `file:///…/dist/clickdummy.html#zuordnung`.

## Durchklicken

1. Im Feature Backlog „⋯“ rechts in der Kopfzeile, dann „Anforderungen importieren …“.
2. „Ordner wählen …“ steht für den Ordnerdialog des Systems: „Dateien werden gelesen …“, danach „683 Dateien gelesen“.
3. „Felder“ klappt auf; zugeklappt stehen die gewählten Schlüssel in der Zeile. Typen und Status sind nach Spec Entscheidung 3 und 4 vorbelegt; „Art“ gibt es nur bei „Ticket“.
4. „Vorschau“ (Strg/Cmd+Enter) zählt und rollt die Vorschau in den Blick. Problemzeilen klappen ihre Dateien auf. Jede Änderung an Feldern, Typen oder Status verwirft die Vorschau, „Importieren“ ist dann wieder aus.
5. „Importieren“ schreibt scheinbar: Fortschritt im Fuß („312 von 667 Dateien“), Abbrechen und Esc sind gesperrt. Danach das Ergebnis und „Zum Feature Backlog“.

Der Knopf **Prototyp** unten rechts (gestrichelt, nicht Teil der App) öffnet das Panel: Zustände, Randfälle, System, Sprache und Zurücksetzen.

## Hash-Links

| Link | Was |
|---|---|
| `#backlog` | Feature Backlog, Dialog zu (ohne Hash) |
| `#quelle` | Dialog offen, keine Quelle |
| `#liest` | Quelle wird gelesen, geht nach einer knappen Sekunde zu `#zuordnung` |
| `#zuordnung` | gelesen: Typen und Status zugeordnet, „Vorschau“ hell |
| `#felder` | wie `#zuordnung`, „Felder“ aufgeklappt |
| `#vorschau` | Vorschau berechnet, „Importieren“ hell |
| `#probleme` | Vorschau mit aufgeklappten Problemzeilen |
| `#schreibt` | schreibt, steht bei 312 von 667 Dateien |
| `#ergebnis` | Ergebnis, alles angelegt |
| `#zuordnung&leere-quelle` | 0 Dateien gelesen, keine Abschnitte, „Vorschau“ aus |
| `#zuordnung&keine-typen` | nur „ohne Typ“: „Keine Typen gefunden“, Felder offen, Status „Keine Tickets“ |
| `#zuordnung&viele-typen` | 20 Typen, die Tabelle scrollt mit stehendem Kopf |
| `#ergebnis&teilfehler` | 664 angelegt, 3 gescheitert mit Grund |
| `#vorschau&zweiter-import` | alles schon importiert: 0 neu, 9 Epics wiederverwendet, „Importieren“ aus |
| `&lang=en`, `&host=win32` | Englisch, Windows |
| `&panel` | öffnet das Panel |

## Bilder

Aus dem statischen Build mit `impeccable shot`, je 1280 und 1030 px Breite, unter [`shots/`](shots/):

| Zustand | 1280 px | 1030 px |
|---|---|---|
| `#backlog`, ⋯ offen | ![menue, 1280 px](shots/menue-1280.png) | ![menue, 1030 px](shots/menue-1030.png) |
| `#zuordnung` | ![zuordnung, 1280 px](shots/zuordnung-1280.png) | ![zuordnung, 1030 px](shots/zuordnung-1030.png) |
| `#probleme` | ![probleme, 1280 px](shots/probleme-1280.png) | ![probleme, 1030 px](shots/probleme-1030.png) |
| `#schreibt` | ![schreibt, 1280 px](shots/schreibt-1280.png) | ![schreibt, 1030 px](shots/schreibt-1030.png) |
| `#ergebnis&teilfehler` | ![ergebnis-teilfehler, 1280 px](shots/ergebnis-teilfehler-1280.png) | ![ergebnis-teilfehler, 1030 px](shots/ergebnis-teilfehler-1030.png) |
| `#zuordnung&viele-typen&lang=en` | ![viele-typen-en, 1280 px](shots/viele-typen-en-1280.png) | ![viele-typen-en, 1030 px](shots/viele-typen-en-1030.png) |
| `#vorschau&zweiter-import` | ![zweiter-import, 1280 px](shots/zweiter-import-1280.png) | ![zweiter-import, 1030 px](shots/zweiter-import-1030.png) |

Durchgeklickt (Playwright über den statischen Build, 1030 px, macOS): ⋯ → „Anforderungen importieren …“ → „Ordner wählen …“ → „683 Dateien gelesen“ (Fokus auf „Vorschau“) → Cmd+Enter → Vorschau → einen Typ auf „Ticket“ gestellt (Vorschau weg, „Importieren“ aus) → „Vorschau“ mit der Maus → Cmd+Enter → Fortschritt, Esc schließt nicht → Ergebnis (Fokus auf „Zum Feature Backlog“) → Cmd+Enter schließt. Die übrigen Zustände und Randfälle sind nur in den Bildern gesehen. Im Bild `#schreibt` liegt ein Fokusrahmen um den Bereich, der rollt: Direkt über den Hash geöffnet, ist dort kein Knopf frei; beim Durchklicken tritt das nicht auf.

Bei 1030 px steht die Reihe der Aktionen unter dem Titel; das tut sie auch ohne ⋯ (gemessen: gleiche Lage mit und ohne den Knopf).

## Abweichungen und offene Punkte

- **Menü der Kopfzeile:** Das Feature Backlog hat heute kein Menü in der Kopfzeile. „⋯“ ist ein Entwurf, den der Clickdummy per Teleport einhängt; beim Bau (62) gehört er in `FeatureBacklogHeader.vue` und der Eintrag ins Befehls-Register.
- **Vorschau als Schritt:** Die Spec sagt „erst Vorschau, dann schreiben“. Der Dialog hat dafür einen Knopf „Vorschau“; erst danach ist „Importieren“ hell. Jede Änderung verwirft die Vorschau.
- **Dateilisten schon in der Vorschau:** Spec Entscheidung 6 nennt die Dateien erst im Ergebnis; der Clickdummy zeigt sie aufklappbar schon in der Vorschau (höchstens zehn, dann „und n weitere“). Das Ergebnis listet nur die gescheiterten.
- **Zusätzliche Zeilen der Vorschau:** „schon importiert“ (Entscheidung 1) und „ohne Feature“ (Entscheidung 6) stehen als eigene Zeilen, „nicht gefunden“ heißt „Elternteil nicht gefunden“.
- **Zählung:** Die Typen ergeben 683 Dateien: 9 Epics, 99 Features, 567 Tickets und 8 übersprungen. Geschrieben werden 99 `spec.md`, eine für „Ohne Feature“ und 567 Tickets, zusammen 667. Die vorgegebenen Status-Zahlen ergeben 679, nicht 567 (Spec Entscheidung 4 meint die Status der Tickets); sie stehen wie vorgegeben. Die Problemzeilen sind Teilmengen, nicht Teil der Summe.
- **Ticket-Art:** Die Auswahl zeigt die Wörter des Boards („Bau-Ticket“, „Bug“, „Recherche“ …), nicht „Aufgabe“.
- **Status-Wörter:** Die Auswahl zeigt die Statuswörter des Boards („ungeklärt“, „in Arbeit“ …) in der Reihenfolge von `triageStatuses`.
- **Gründe:** Gescheiterte Dateien nennen die Sätze des Datei-Ports (`FileReason`), etwa „Dort gibt es schon etwas.“
- Die Vorbelegung und die Zählung in `modell.ts` stehen nur für den Clickdummy; beim Bau rechnet der Plan aus 59 (`src/shared/workflow/import/`).
