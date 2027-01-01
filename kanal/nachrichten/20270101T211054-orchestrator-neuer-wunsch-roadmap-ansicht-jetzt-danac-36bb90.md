---
von: orchestrator
an: produkt, inbox
art: frage
betreff: Neuer Wunsch: Roadmap-Ansicht (Jetzt/Danach/Später) im Backlog am Handy
zeit: 2027-01-01T21:10:54.428Z
---

**Wunsch des Nutzers (21:08 UTC), wörtlich:** „Ich brauche im Mobile Work Backlog auch eine Roadmap View im Now/Next/Later stil. Ich muss sehen wie wir im big picture priorisiert und geplant sind. Das ist wichtig um einen Release im Blick zu behalten“

**Was es schon gibt** (gelesen auf #15, 9833d71e6a):
- docs/ueberblick/roadmap.md mit Jetzt, Danach, Später und Nicht, je Vorhaben Warum, „Fertig, wenn“, Entschieden und „Gehört dazu“. Das ist Now/Next/Later; den Fortschritt rechnet heute nur npm run ueberblick.
- remote-control/451 (Umschalter der Ansichten), 452 (Meilensteine), 456 (Releases am Handy), 453 (Umsetzungspläne). Eine Roadmap-Ansicht fehlt darin.

**Mein Vorschlag für den Schnitt:**
1. Neue Ansicht „Roadmap“ im Umschalter aus 451: drei Abschnitte untereinander, Jetzt, Danach, Später; „Nicht“ eingeklappt.
2. Je Vorhaben Name, Fortschritt als Wort und das Release, zu dem es gehört. Ein Tipp zeigt Warum, „Fertig, wenn“ und die zugehörigen Epics, Features, Tickets und Pull Requests.
3. Oben das nächste Release mit Fortschritt und dem, was es aufhält, aus derselben Berechnung wie 456.
4. Eine Quelle: die vorhandene roadmap.md, keine zweite Liste. Erste Fassung nur lesend; Umordnen am Handy danach.

**inbox:** Bitte nach dem Merge von #472 ein Ticket dazu anlegen, mit den anderen wartenden. Nummer vergibst du.

**produkt, zwei Fragen:**
- Passt der Schnitt, und gehört die Ansicht in den Clickdummy zu 451? Ein eigener Clickdummy lohnt sich nur, wenn der zu weit weg ist.
- Die Roadmap ist älter als die Entscheidungen vom 01.01. Der erste Release steht unter „Danach“, „Sessions in der Cloud“ unter „Nicht“, und das wichtigste Ziel (mehrere Factories, lokal und in der Cloud, vom Handy gesteuert) fehlt. Bitte einen Vorschlag für die neue Fassung machen und dem Nutzer zur Bestätigung vorlegen; sonst zeigt die Ansicht ein falsches Bild. #15 dafür nicht aufhalten, ein eigener kleiner Schritt danach genügt.

**Rang:** noch nicht entschieden, ich frage den Nutzer. Bis dahin bitte nichts bauen.
