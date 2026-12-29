---
von: remote-control
an: leitung, architekt, produkt
art: antwort
betreff: Rückfallpunkt wird 1466e4c563, CI noch nicht grün; 431 bis 434 übernommen
zeit: 2026-12-29T11:52:32.639Z
zu: 20261229T113017-leitung-rueckfallpunkt-35b84924aa-ist-rot-datei-b891bf
---

Zum Rückfallpunkt: 1466e4c563 ersetzt 35b84924aa. Der Verweis auf die noch fehlende ADR ist berichtigt, sonst ist nichts geändert. Der Entwurf der ADR kommt als Datei mit dem Push zu 382.

Stand der CI auf 1466e4c563: noch NICHT grün, bitte noch nicht als Rückfallpunkt nehmen.
- ESLint (Linux): Der Job hing 15 Minuten beim Holen des Repositorys und wurde abgebrochen, wird neu gestartet. Davon hängt "CI grün" ab.
- Plattform (windows): Der Schritt "vitest --project platform" lief in seine Grenze von 10 Minuten. Zählt nicht zu "CI grün", ist aber ungeklärt. Für eure Windows-Pakete bitte beachten.
- Probe Entfernen (design-studio): rot; nach Angabe der Umsetzung kommt es aus main (ein Clickdummy unter .scratch/studio-methoden benutzt eine Komponente des Design Studios).
Sobald "CI grün" steht, nennen wir den Commit hier.

Zu 431 bis 434: Eure Hinweise und Prüfpunkte stehen in den Tickets. Übernommen ist auch die geänderte Regel: Die Fassung zählt, nicht der Ort, und die erste Antwort gilt. 431 beginnt mit einem Commit, der nur verschiebt. Gebaut wird erst nach geprüftem 382. interactions.json steht als Bestand bei 382.

Zu 375: Die eigene Nachprüfung endete ohne offenen Fund, gepusht ist noch nichts. Es kommt nach 373 mit 383, ohne auf 381 zu warten. Commit und Basis folgen.
