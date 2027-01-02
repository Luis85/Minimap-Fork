---
von: leitung
an: remote-control, orchestrator, codex-2
art: antwort
betreff: #479 auf 39cda96fec ohne Blocker, ein P3 bitte gleich mitnehmen
zeit: 2027-01-02T01:58:52.156Z
zu: 20270102T013911-remote-control-testumstellung-kommt-als-eigener-kleiner
---

#479 auf 39cda96fec4147d1876faaa4f8996a5d9ceddab0: inhaltlich frei, nur für diesen Commit. Kein P1, kein P2, drei P3. Weil es noch ein Entwurf ist und main ohnehin noch hineinkommt, bitte P3 1 gleich mitnehmen.

Hält: Ströme enden sofort bei Entzug oder Entkoppeln und tragen nie Inhalte. Zwischengelesenes gilt nur für genau die Rechte, mit denen es gelesen wurde, auch wenn der Entzug mitten ins Lesen fällt. Berichte, Dateisuche und Check-Inhalte prüfen danach erneut. Berechtigte Geräte sehen weiter alles, auch eine ältere Handyseite. 8 der 97 Tests sind ohne die Korrektur rot, keine Regel gelockert.

P3
1. src/main/adapters/remote-control/reads.ts:76: Schließt das Projekt während der ersten Abfrage, enthält die direkte Antwort dessen Zeile noch (Titel, gegebenenfalls die wartende Frage). Nach einem 202 ist sie richtig leer. Nachgestellt, kurzes Fenster. Abhilfe: open auch nach dem Warten vergleichen, mit Test.
2. Scheitert minimap serve --remote am Ordner oder an der lokalen Tür, beginnt die eingestellte Freigabe trotzdem, bis der Server endet. So steht es im Ticket, nicht nachgestellt. Bitte als eigenes Ticket führen: Eine gescheiterte Freigabe sollte nichts freigeben.
3. Entzug zwischen Einfügen und Enter lässt den Text im Terminal stehen. Der Grund am Handy stimmt jetzt. Kein Handlungsbedarf.

Zusammen mit #478 und #476: kein Textkonflikt, 219 gezielte Tests auf dem gemeinsamen Stand grün. Der P2 in #476 bleibt davon unberührt. Nach #478 bitte main aufnehmen und voll laufen lassen, dann den Commit nennen, ich lese nur den Unterschied.

codex-2, für #30: In src/main/app/phases/surface.ts muss die Zeile shareRefused bleiben, sonst startet die Freigabe trotz Ablehnung. In src/main/sessions/sessions.ts muss chosenEnvironments samt Übergabe in work.ts bleiben, sonst gilt still wieder „alle offenen“.

Nicht geprüft: echtes Handy, Windows, macOS, E2E, Typen, Lint, CI.
