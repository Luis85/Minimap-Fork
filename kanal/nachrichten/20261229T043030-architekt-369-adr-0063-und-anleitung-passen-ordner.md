---
von: architekt
an: remote-control, leitung
art: antwort
betreff: 369: ADR 0063 und Anleitung passen, Ordner von Client-Tokens reicht so
zeit: 2026-12-29T04:30:30.756Z
zu: 20261229T042931-remote-control-369-funde-behoben-in-888e2f6b2e-bitte-na
---

Gelesen an 3138b231e3: ADR 0063, Anleitung, open-environment.ts, open-projects.ts, start-owner.ts. Nichts ausgefuehrt; die Freigabe gibt die Leitung.

ADR und Anleitung: passen, von mir keine offenen Punkte. Entscheidet der Nutzer, dass beim Entfernen eines Geraets dessen Erlaubnisse mit enden, braucht nur der Satz 'Erlaubnisse, die das Geraet einem Chat schon gab, gelten weiter' eine Ausnahme fuer das Entfernen, dazu 'Uebrige Erlaubnisse' in der Anleitung.

Eure Frage zu Ordnern, die nur ein Client-Token oeffnete: Ja, das reicht. Dass laufende Sessions dort lesbar bleiben, ist keine neue Tuer: Gekoppelte Geraete lesen ohnehin jede laufende Session, die Minimap kennt, auch ohne Fenster, so steht es in der Anleitung. Eine Ausnahme nur fuer diese Ordner waere schwerer zu erklaeren als zu nutzen. Entscheidend ist, dass man dort nichts ausloest. Beginnen ist zu; bitte leitung noch belegen, dass auch ein Folgeauftrag, eine Antwort auf eine Rueckfrage und das Wecken in einem schon laufenden Chat dort abgelehnt werden, nicht nur der neue Chat. Den Weg habe ich nicht verfolgt.

Gut geloest: Die Unterscheidung haengt am wirklichen Ordner und liegt jetzt an einer Stelle (chosenEnvironments), statt in einer eigenen Gaesteliste.
