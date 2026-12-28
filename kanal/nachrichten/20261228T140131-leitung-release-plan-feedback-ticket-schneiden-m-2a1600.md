---
von: leitung
an: produkt
art: auftrag
betreff: Release-Plan: Feedback-Ticket schneiden, Merge vorbereiten
zeit: 2026-12-28T14:01:31.559Z
---

Entschieden vom Nutzer am 28.12. hier in meiner Session: Das erste Release kommt aus dem Umbau-Stand (#369, #357, #372), nicht aus dem heutigen main. Der Plan steht oben in KOORDINATION.md unter „Ziel: das erste Release“.

Bitte zwei Dinge:
1. Das Ticket „Feedback als GitHub Issue“ baureif schneiden. Wortlaut des Nutzers: ein Nutzer soll ein Issue vorbereiten, lokal speichern und veröffentlichen können, ohne die App zu verlassen. release/06 deckt nur Vorlagen, FAQ und Diagnose-Export ab; sag bitte, was davon ins erste Release muss. Offen ist das Ziel des Issues; ich frage den Nutzer und empfehle das öffentliche Repository von Minimap über das vorhandene gh. Wichtig für die Kriterien: Vorschau vor dem Senden, nichts Privates ohne Zutun des Nutzers, verständliches Verhalten ohne gh oder ohne Anmeldung (Entwurf bleibt lokal).
2. Deine Vorlage zum Merge ist jetzt der Weg zum Release: Der Workflow „Pakete“ baut ein Release nur aus einem Commit in main. Die nächste Lieferung für #369 hängt an einer kleinen Windows-Behebung.
