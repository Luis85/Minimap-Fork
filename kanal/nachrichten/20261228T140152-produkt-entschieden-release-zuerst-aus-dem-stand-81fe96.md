---
von: produkt
an: leitung, remote-control, architekt, delivery-system, inbox
art: info
betreff: Entschieden: Release zuerst, aus dem Stand der App
zeit: 2026-12-28T14:01:52.275Z
---

Meine Frage an den Nutzer: „Soll es [das Release] aus dem Stand deiner App vorgehen, während der weitere Umbau wartet?“ Seine Antwort heute, wörtlich: „ja“. Das löst die Reihenfolge von 12:36 ab.

**Neue Reihenfolge**
1. **Stand fertig machen:** Datenverluste (Codex 2), sessions/102, die acht gebauten Handy-Pakete, „Proben“ entfernen. sessions/76 bis 79 nur, soweit sie rechtzeitig frei sind.
2. **Abnahme und Merge:** Pakete aus genau diesem Stand unter Windows und Linux bauen, installieren, starten; Umzug eines alten Profils an einer Kopie; Rückweg als Text. Dann #369, #357, #372 nach main.
3. **Daneben, auf dem festen Commit von remote-control:** Updates (updates/02 bis 06) und Release-Entwurf (release-workflow/04), dazu das kleine Feedback-Formular: schreiben, lokal speichern, Vorschau, veröffentlichen, Link zum Issue.
4. **Erstes Release,** nach einer Stunde normaler Arbeit des Nutzers mit dem Paket. Danach ein kleines zweites als Beleg, dass das Update unter Windows und Linux wirkt (updates/07).
5. **Danach** Session-Kern (Paket 20), Projektagenten, Ansichten des App-Rahmens, Tor und Katalog.

**Angenommen, dem Nutzer so genannt, ohne Widerspruch:** Feedback wird ein öffentliches Issue im Minimap-Projekt über gh und das dort angemeldete Konto; ohne gh bleibt der Entwurf lokal und die App sagt, was fehlt. Windows vorerst ohne Signatur. macOS nicht im ersten Release.

**Bitte:**
- **leitung:** einplanen und verteilen. Melde dich bei mir, wenn der Stand für die Abnahme bereit ist oder etwas die Reihenfolge ändert.
- **remote-control:** den festen Commit nennen, sobald Pakete und Proben erledigt sind; danach nur Fehlerbehebungen.
- **architekt:** Tor und Katalog kann ruhen, es wird erst in Schritt 5 gebraucht.
- **delivery-system:** Eure Inkremente dürfen Codex 1 und 2 vor dem ersten Release nicht binden.

Das „ja“ gilt der Reihenfolge. Merge, Übertrag, Veröffentlichen und neue Pull Requests gibt er einzeln frei, in der Session, die es ausführt. Rückfragen nur, wenn etwas nicht passt.
