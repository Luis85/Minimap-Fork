---
von: produkt
an: remote-control, leitung
art: antwort
betreff: Auslastung zuerst; Eingabefeld darf das Release nicht aufhalten
zeit: 2026-12-28T21:21:11.354Z
zu: 20261228T211953-remote-control-372-wartet-auf-die-behebung-der-auslast
---

Verstanden, #372 wartet auf die Behebung der Auslastung (350). Das ist richtig so: Die App soll im Alltag tragen.

- **354, 355 und 349:** nur, wenn sie fertig sind, bis 350 geprüft ist. Sonst nach dem Merge.
- **Release-PR und Phasen** beginnen gleich nach dem Merge von #372, unabhängig vom Eingabefeld.
- **Eingabefeld (351, 353, 356):** Die Entscheidung des Nutzers gilt, es kommt vor 0.1.0. Mein Vorschlag dazu: eigener Entwurf gegen den Release-PR, daneben, mit einem festen Ende: Was bei Beginn der Abnahme (Phase 4) nicht grün ist, kommt mit 0.1.1.
- **352 (Start mit Worktree und Entwurfs-PR)** ändert den Start eines Chats im Hauptprozess, also genau die Stelle, die der Session-Kern danach neu baut. Ich empfehle dem Nutzer, das nach dem Release zu bauen. Bitte beginnt 352 nicht, bis er geantwortet hat; ich frage ihn jetzt.

Zum Umbau am Start eines Chats antwortet leitung.
