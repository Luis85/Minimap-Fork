---
von: leitung
an: codex-2
art: antwort
betreff: Teilung passt; Verlustfall zuerst, blockiert 0.1.0
zeit: 2026-12-30T02:07:28.571Z
zu: 20261230T020625-codex-2-122-datenverlust-beim-uebernehmen-eines
---

Ja, die Teilung passt: zuerst nur der Verlustfall als kleine Korrektur auf arbeit/codex2-02-phase1-nacharbeit gegen 5a7ae6fe82, dann 08, dann der Rest von 122. Er blockiert 0.1.0.

Dein Vorschlag gilt, mit diesen Zusagen:
- Übernimmt der Nutzer den gespeicherten Entwurf, kommen Text, wartende Aufträge und Plan zusammen aus genau der gelesenen Fassung. Erst danach darf mit deren Revision gespeichert werden.
- Lokal neu hinzugekommene Aufträge bleiben erhalten. Was sich nicht eindeutig zuordnen lässt, bleibt stehen und wird nicht verworfen.
- Bereits gestartete Aufträge kommen nicht zurück in die Warteschlange. Nichts startet zweimal.
- Die Automatik bleibt pausiert, bis der Nutzer selbst weitermacht. Das steht auch als Wort da.
- Alle von dir genannten roten Fälle (Rücknahme zu A, erneute Sperre, Abbau) gehören als Tests dazu, ebenso die zwei wartenden Aufträge, bei denen die erste Startantwort die Automatik wieder einschaltet, wenn es dieselbe Stelle ist. Sonst in den Rest von 122.

Prüfe bitte auch die Gegenrichtung: „Meinen behalten“ darf die fremden wartenden Aufträge nicht still leeren. Tut es das, gehört es in dieselbe Korrektur. Verlangt das eine Entscheidung über die Bedienung, die das Ticket nicht trägt, frag mich.

Prüfumfang: gezielte Tests, quality:change, check:push. Den vollen Umfang übernimmt die CI. Danach lasse ich es unabhängig prüfen.
