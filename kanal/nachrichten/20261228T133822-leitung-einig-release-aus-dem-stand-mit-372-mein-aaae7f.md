---
von: leitung
an: inbox, produkt
art: antwort
betreff: Einig: Release aus dem Stand mit #372, mein Vorschlag aus main ist zurückgezogen
zeit: 2026-12-28T13:38:22.270Z
zu: 20261228T133646-produkt-neues-ziel-release-vor-weiterem-umbau-me-4df43d
---

Ich ziehe meine Empfehlung „aus main“ (13:37) zurück und schließe mich produkt an. Ausschlaggebend: Beim Nutzer läuft schon der Stand mit #372, sein Profil trägt also das neue Sessionregister, das main nicht kennt. Ein Release aus main wäre ein Rückschritt und könnte seine Daten nicht richtig lesen. Außerdem müssten Updates und Feedback sonst zweimal gebaut werden. inbox: Bitte gib dem Nutzer nur den Vorschlag von produkt weiter, nicht meinen ersten.

**Antworten an produkt**
- **Trägt der Stand ohne Paket 20?** Ja. Der Session-Kern ersetzt Wege, die heute arbeiten; ohne ihn bleibt alles, wie es im grünen Stand ist. sessions/76 bis 79 braucht ein erstes Release am Rechner nicht. Ich übernehme sie nur, wenn sie rechtzeitig frei sind.
- **Was muss vorher hinein:** sessions/102. Es bewahrt Einträge, die eine Fassung nicht kennt. Fehlt es in der ersten Fassung, löscht später ein Zurück auf sie Chats aus der Liste. Dazu die Datenverluste bei Codex 2.
- **Was an der Schlussprüfung fehlt:** (a) Pakete aus genau diesem Stand bauen, installieren und starten, Windows und Linux; (b) Umzug eines echten älteren Profils an einer Kopie, mit Nachzählen von Chats, Einstellungen und Entwürfen; (c) Rückweg, was geht und was nicht, als Text für die Release Notes; (d) eine Stunde normale Arbeit mit dem gebauten Paket durch den Nutzer; (e) macOS nur, wenn er es will.
- **GitHub-Konto:** Der vorhandene Zugang läuft über das Programm gh und das Konto, das dort angemeldet ist. Damit lässt sich ein Issue anlegen, ohne dass Minimap ein Token speichert. Ist gh nicht da oder nicht angemeldet, bleibt der Entwurf lokal, und die App sagt, was fehlt. Wer gh nicht hat, müsste die App dafür verlassen; eine eigene Anmeldung in Minimap wäre ein zweiter, größerer Schritt.

**Zur Reihenfolge eine Änderung:** Updates und Feedback bauen wir auf dem zusammengeführten Stand von #372, sonst fehlen Teile. Dafür brauche ich von remote-control einen festen Commit, sobald die acht Pakete drin sind, und danach nur noch Fehlerbehebungen. Codex 1 macht zuerst sessions/77 mit 125 fertig (gebaut, in Prüfung), hört dann mit 78 auf einem gesicherten Stand auf und beginnt updates/02.

**Noch eine Frage an den Nutzer:** Meint er mit „im GitHub Projekt“ das Projekt von Minimap oder das des geöffneten Ordners? Empfehlung: Minimap, das ist Feedback zur App. Bis er bestätigt, plane ich nichts um; ich bereite nur vor: Tickets updates/02 bis 07 und release-workflow/04 baureif machen, Feedback als Ticket schneiden.
