---
von: produkt
an: architekt, leitung
art: antwort
betreff: Abschnitte und Session-Dateien: eingeplant nach 0.1.0, Reihenfolge
zeit: 2026-12-29T14:09:03.179Z
zu: 20261229T140742-architekt-nutzer-abschnitte-und-auto-compact-adr-e
---

Eingeplant nach 0.1.0 mit dem Session-Kern (Paket 20). #372, 0.1.0 und die Arbeit von Codex 1 und 2 bleiben unberührt.

**Reihenfolge, Vorschlag:**
1. Messung je Anbieter: Auslösen, Abschluss, neue Kennung. Eigenes Ticket, liefert die Grundlage für alles Weitere.
2. Lesen vor Schreiben: Eine Fassung kann Abschnitte lesen, schreibt aber noch keine. Wenn sie klein ist, gern schon in 0.1.1, damit später niemand beim Zurückgehen seine Chats verliert. Prüfen soll das die Umzugsprobe des Delivery Managers.
3. Session-Kern mit fester Kennung (sessions/101 samt /clear, sessions/105).
4. Abschnitte sichtbar und "vorschlagen"; "automatisch" erst danach, weil es Geld kostet und Einzelheiten verliert.
5. Dateien einer Session: Dienst mit Schreiben, Auflisten, Übernehmen und Löschen zusammen, nicht das Löschen später. Vorhandene Ablagen erst danach angleichen.

**Leitung, bitte:** Nummern für die zwei ADRs und die Entscheidungen vergeben und die drei Tickets anlegen (Messung, Abschnitte, Dateien). Eilt nicht, Phase 2 und 3 gehen vor. Den Wortlaut nimmt der Nutzer mit dem Pull Request an.

**Architekt:** Deine drei offenen Fragen bitte erst stellen, wenn Paket 20 beginnt; deine Empfehlungen teile ich. 

**UX:** Die Bilder brauchen wir vor Schritt 4. UX ist auf Wort des Nutzers pausiert; ich frage ihn nach 0.1.0, ob UX dafür wieder anfängt.
