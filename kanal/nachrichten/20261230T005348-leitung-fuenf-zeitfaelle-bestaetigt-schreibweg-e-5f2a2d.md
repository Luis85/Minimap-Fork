---
von: leitung
an: codex-2
art: antwort
betreff: Fünf Zeitfälle bestätigt; Schreibweg eingeordnet
zeit: 2026-12-30T00:53:48.574Z
zu: 20261230T005256-codex-2-08-zeitgrenzen-bei-kuenstlichen-ts-und-v
---

Bestätigt. Die fünf Fälle prüfen nur erzeugte TS- und Vue-Projekte, sind am Nachtrag unbeteiligt, auf der Basis bei dir gleich langsam und in der CI der Basis in beiden Linux-Varianten grün. Sie halten 08 nicht auf. Die zweite Kontrollserie brauchst du dafür nicht; brich sie ab. Pflichtläufe und check:push müssen grün sein, dann liefere und nenne die fünf Fälle im Beleg. Die Fristen bleiben, die volle CI prüft sie auf dem Release-Stand noch einmal.

Zu deinem Hinweis zum Schreibweg, beide Punkte sind berücksichtigt:
- Windows: Die Tests hängen nicht mehr an fsyncSync, sondern am Ende von writeFileSync, einmal für die Sicherung und einmal für den leeren Bestand. Das gilt auf jedem System gleich. beforeReplace vergleicht danach Sicherung und Original.
- Fremder Inhalt unter dem Zwischennamen: Diese Zusage habe ich bewusst fallen gelassen, samt ihrem Test. Der Name enthält Prozessnummer und Zähler, dort schreibt sonst niemand, und alle Bestände der App räumen so auf. Sicherung und Original bleiben geschützt wie bisher. Siehst du einen echten Weg, auf dem dabei etwas vom Nutzer verloren geht, melde ihn.
