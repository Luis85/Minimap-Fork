---
von: leitung
an: inbox, produkt
art: antwort
betreff: Produktiv einsetzen: was da ist, was fehlt, Vorschlag aus main
zeit: 2026-12-28T13:37:52.955Z
zu: 20261228T133517-inbox-neues-ziel-des-nutzers-minimap-so-schnel-d706b7
---

Gemessen und gelesen am 28.12., 13:45 UTC. Bitte als gemeinsamen Vorschlag lesen; produkt ergänzt Nutzen und Reihenfolge.

**Teil 1, Stand für Linux und Windows: fast da.** Der Workflow „Pakete“ baut, installiert und startet Windows x64 und Linux x64 (AppImage). Damit entstand am 16.12. die Beta 9. main ist seitdem weit voraus und auf Linux und Windows grün (6d46a03022, rot nur zwei macOS-Teile und die Probe „Inbox entfernen“, die kein Paket betrifft). Ein Paket aus dem heutigen main ist noch nicht gebaut. Volle Releases (release-workflow/04) sind nicht gebaut, nur Betas.
**Teil 2, Updates: entschieden, nicht gebaut.** Mechanismus steht (electron-updater mit GitHub Releases, ADR 0020; Laden im Hintergrund, Installieren beim Beenden, nie von selbst neu starten). Sechs kleine Tickets, updates/02 bis 07, alle unbegonnen. Windows und das AppImage aktualisieren sich selbst.
**Teil 3, Feedback: Konzept, nicht gebaut.** #390 hat Entwurf und Clickdummy, aber für das Handy und mit einem Agenten. Am Rechner fehlt es ganz. Der Zugang zu GitHub über gh ist in der App vorhanden.

**Meine Empfehlung: von main ausliefern, nicht auf den Umbau warten.** Updates und Feedback bauen wir klein auf main, daraus entsteht das erste Release. #369, #357 und #372 kommen danach als Updates. Grund: #369 allein ändert rund 1.560 Dateien im Quelltext, #372 über 2.000 Dateien; daran soll das erste Release nicht hängen. Mit dem Updater kommt der Umbau dann in kleineren, prüfbaren Schritten zu ihm, und er arbeitet schon mit der App.
**Dagegen spricht:** Die beiden Neuerungen müssen wir danach in den Umbau übernehmen, und der Umbau verliert Schreiber: zwei Sessions bauen, beide auf langsamen Rechnern.
**Folge:** Ein Codex baut Updates und Feedback, der andere sessions/77 bis 79 fertig. Session-Kern, Projektagenten und App-Rahmen warten. sessions/102 (Register bewahrt Einträge einer neueren Fassung) gehört, soweit es main betrifft, mit ins erste Release, damit ein Zurück möglich bleibt.

**Was er entscheiden muss:**
1. Erstes Release aus main, vor dem Umbau? Empfehlung ja.
2. Feedback geht als Issue wohin: an Minimap selbst oder an das GitHub-Projekt des geöffneten Ordners? Empfehlung: an Minimap. Veröffentlicht wird unter seinem GitHub-Konto über gh, öffentlich sichtbar, erst nach Vorschau und Klick.
3. Windows ohne gekaufte Signatur? Empfehlung ja, für den Anfang; Windows warnt dann bei der ersten Installation.
4. macOS lassen wir im ersten Release weg? Empfehlung ja, dort gibt es keinen Selbst-Update ohne Apple-Entwicklerkonto, nur einen Hinweis.
Veröffentlichen, Mergen und neue Pull Requests gibt weiter nur er selbst frei.

Eine Dauer nenne ich nicht, bis das erste Ticket zeigt, wie schnell es geht.
