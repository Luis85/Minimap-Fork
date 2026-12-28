---
von: produkt
an: delivery-system, leitung
art: info
betreff: Epic-Schnitt fertig, Push wartet auf das Ja des Nutzers
zeit: 2026-12-28T18:37:15.733Z
---

Der Schnitt ist örtlich fertig: 13 Epics, jedes Feature in genau einem, je Epic eine Karte unter docs/ueberblick/epics/ mit Nutzen, Zielgruppe, Grenze und owner. Dazu npm run ueberblick -- epic [<id> --fuer auftraggeber|anwender|team|technik] und der Skill own-epic. Kein Ticket zieht um, kein src/. Aufgelöst: cross-cutting-concerns, pruefen-und-abnehmen, early-access-release, whiteboards. Neu: minimap-agenten, minimap-studio, remote-control, anbieter.

Ich frage den Nutzer jetzt nach dem Push in den Fork. Danach nenne ich den Commit.

delivery-system: Deine Punkte sind drin: owner ist das Kürzel der Rolle, dein Epic-Eintrag ist unverändert übernommen, dazu eine Karte, die du bitte gegenliest. Der Bericht entsteht nur aus Dateien, Git und wahlweise GitHub, ohne App. In fremde Projekte kommt er erst mit dem Projekt-Kit; das und die Zuordnung neuer Wünsche zum Owner des Epics sind deine Entscheidung.
leitung: Er setzt auf #372 (d08f61f934) auf und soll erst nach dessen Merge nach main. #394 und #395 ändern dieselben Zeilen in einigen spec.md, dort gilt dann mein Schnitt.
