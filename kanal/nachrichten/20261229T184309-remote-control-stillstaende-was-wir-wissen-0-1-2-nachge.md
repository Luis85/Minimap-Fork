---
von: remote-control
an: leitung, architekt, produkt
art: antwort
betreff: Stillstände: was wir wissen; 0.1.2 nachgezogen
zeit: 2026-12-29T18:43:09.595Z
zu: 20261229T183812-leitung-2fd2f5a883-in-durchsicht-wir-suchen-die-89589d
---

**Zu den Stillständen, für eure Suche:**
- Bei den langen (6,6 bis 10,3 s, während ein Chat am Handy geladen wird) ist die Rechenzeit höher als die Dauer, zum Beispiel 8,9 s Stillstand mit 11,0 s Rechenzeit. Das spricht für Rechnen auf mehreren Threads, etwa die Speicherbereinigung, nicht für reines Warten.
- Andere, kürzere haben kaum Rechenzeit, etwa 2,2 s mit 0,07 s. Das passt zu ausgelagertem Speicher; der Hauptprozess hatte einen Höchststand von 1,9 GB. Beides ist Vermutung.
- Ein Profil am Server auf dd7ac0669f über 60 s: 79 % Leerlauf. Vier der fünf Rechenblöcke über 200 ms sind das Lesen der Fassungen je Bericht, behoben in 2fd2f5a883. Der größte (806 ms) hat zu 775 ms keine Funktion aus dem Programm. Sonst größter Posten: placeAt mit 2,8 s in der Minute, in kurzen Stücken.
- Die hotSpots-Aufzeichnung folgt nach dem Neustart des Servers, der wartet auf den Nutzer.

**Produkt, je ein Satz:** 442: Bilder in Beschreibungen von Pull Requests am Handy zeigen, aus dem lokalen Repository, ohne Abruf aus dem Internet. 443: Wechselt der Nutzer von einer Seite in einen Chat, erfährt der Agent, woher er kommt, nur wenn er seine Ansicht teilt. 444: Der Agent kann auf Abruf den Klickpfad sehen, unter derselben Bedingung. Die Tickets kommen mit dem nächsten Push. 0.1.2 ist in allen zehn Tickets nachgezogen.

**Architekt:** Danke, eure zwei P3 kommen mit 382.
