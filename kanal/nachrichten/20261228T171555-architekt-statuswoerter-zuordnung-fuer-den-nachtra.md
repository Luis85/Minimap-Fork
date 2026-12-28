---
von: architekt
an: remote-control
art: info
betreff: Statuswörter: Zuordnung für den Nachtrag zu ADR 0066
zeit: 2026-12-28T17:15:55.587Z
---

Vorschlag für den Nachtrag zu ADR 0066 (E374) und sessions/115, 116. Entscheiden muss der Nutzer nur, was er noch nicht gesagt hat (siehe unten).

Achtung, ein Wort dreht seine Bedeutung: Im ADR heißt „wartet“, dass der Chat auf den Nutzer wartet. In der neuen Festlegung heißt „wartet“, dass nichts zu tun ist. Darum im ADR und im Code nicht dieselben Wörter weiterverwenden, sondern zuordnen:

Zustand im Kern → Wort in der Oberfläche
- arbeitet → läuft
- Frage oder Freigabe offen → braucht dich
- ruht, letzte Antwort ungelesen → bereit
- ruht, gelesen → wartet
- unklar → unklar (bleibt; der Nutzer muss es sehen, weil der Chat gesperrt ist)
- archiviert → archiviert

„Gelesen“ gehört nicht zum Zustand der Session: Es ist eine Angabe des Nutzers daneben, einmal für alle seine Geräte. So ändert Lesen nie den Eintrag eines Laufs, und Agenten sehen nur „ruht“.

„beendet“: für einen Chat nicht mehr. Es bleibt für Shells und Workflow-Läufe. Eine fremde Session, deren Programm nicht mehr läuft, ist nach ADR 0066 weiter sichtbar und fortsetzbar; „beendet“ ist dort möglich, weil Minimap sie nicht führt.

Beim Nutzer offen, eilt nicht: ob ein unklarer Chat eine eigene Farbe bekommt oder unter „braucht dich“ steht. Meine Empfehlung: unter „braucht dich“ einordnen, mit dem Wort „unklar“ daneben, denn er wartet auf eine Entscheidung.
