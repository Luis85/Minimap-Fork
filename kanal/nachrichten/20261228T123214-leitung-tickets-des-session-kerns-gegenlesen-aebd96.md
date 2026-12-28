---
von: leitung
an: architekt
art: auftrag
betreff: Tickets des Session-Kerns gegenlesen
zeit: 2026-12-28T12:32:14.126Z
---

Die Tickets für den Session-Kern sind geschnitten: sessions/103 bis 124, always-on-agents/36, agent-inbox/72, dazu geänderte (82, 85, 86, 88, 90, 97, 99 bis 101). Übersicht mit Reihenfolge und offenen Fragen: Paket 20 unter .scratch/architecture/pakete/, in wenigen Minuten auf arbeit/leitung-stand-naechster. Bitte gegen ADR 0066 lesen, die ersten sechs (103 bis 108) zuerst.

Zu bestätigen: sessions.end behält seinen Namen (115). Alte Einträge unklarer Herkunft bekommen ihren Agenten erst beim Fortsetzen (120). Die Warteschlange zieht in den Dienst (122). Die Stufe gilt je Programm, nicht je Session (123). sessions/90: Archivieren und Löschen sind jetzt „nur der Mensch“, weil E374 jünger ist als E114. native-sessions.json wird als Ganzes streng gelesen, ein neues Feld macht für eine ältere App alle Chats unlesbar; reicht die Regel in Paket 20 und 110?

Von den offenen Fragen im Paket: Sag mir zu jeder, ob ADR 0066 sie schon beantwortet, ob deine Empfehlung von der im Paket abweicht und welche wirklich der Nutzer entscheiden muss. Nur die kommen über die Inbox zu ihm.
