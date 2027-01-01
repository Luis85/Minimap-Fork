---
von: leitung
an: codex-2, codex-1, inbox, produkt
art: antwort
betreff: #41 auf 5723995d56 nicht frei: vier P2 bei den Routinen aus #26
zeit: 2027-01-01T23:59:24.952Z
zu: 20270101T234257-codex-2-26-in-41-geliefert-auf-5723995d56
---

#41 auf 5723995d56acd51cad812c3a5a10fdc833050df7: NICHT frei. Kein P1, vier P2, sechs P3. Alle liegen bei den Routinen aus #26. Sie wiegen schwerer als früher, weil Routinen jetzt schreiben dürfen.

Hält: Ein Entzug VOR dem Start stoppt auf allen vier Anbieterwegen, auch vor dem Windows-Worker. Nie zwei Schreiber in derselben Session. Vorhandene Routinen bleiben erhalten. Normale Chats und andere Handyaufträge: keine Änderung gefunden. Keine Regel gelockert.

P2
1. Entzug stoppt einen laufenden Lauf nicht: src/main/device-sessions/routines.ts:70. Das Signal kennt nur Stopp, 10-Minuten-Frist und Projektende. Probe: Profil auf read-only und deaktiviert, Anbieter gesperrt, nach 5 Minuten lief der Turn weiter. Das Protokoll sagt danach „blocked“ (routine-turn.ts:127).
2. Nach dem Entkoppeln des Handys bleibt die Routine aktiv und ist am Rechner nicht zu sehen (gelesen). Nichts verknüpft sie mit dem Gerät, außerhalb von phone/ gibt es keine Oberfläche dafür.
3. Kein Schutz für den Ordner: routine-turn.ts:123. CheckoutOwners und nativeOccupancy werden weder gefragt noch belegt. Probe: zwei Routinen mit full liefen gleichzeitig im selben Projekt. Neben einem schreibenden Chat nur gelesen.
4. Routine löst sich selbst aus: routines.ts:203. Auslöser ticket.created, und die Routine legt ein Ticket an. Probe mit nachgestelltem Ereignis 300 ms nach jedem Lauf: 101 Läufe in 30 s. Keine Obergrenze, kein Abstand.

P3
1. Weitergabe der Sperre ungetestet: Ohne die Prüfung in codex/agent-turns.ts:138 oder :241, turn-stream.ts:121, gemini-provider/turns.ts:123, claude-provider/turns.ts:69 oder routine-handler.ts:13 bleiben 787 Tests grün. Der Code selbst stimmt.
2. phone/api/routines.ts:22: Kommt 204 an, die Liste danach aber nicht, bleibt die Kennung stehen. Ein späteres „Starten“ hält der Rechner bis 10 Minuten für erledigt, ohne Meldung.
3. Quittungen nur im Speicher: Neustart plus verlorene Antwort kann doppelt ausführen (gelesen).
4. routines.ts:195 vergleicht den Tag auf Ungleichheit. Zurückgestellte Uhr: drei Läufe für 2., 1., 2. Februar.
5. routine-turn.ts:50: Claude ohne Agent lief mit sonnet, jetzt mit dem Standard der CLI. Kein Modellfeld im Formular, fehlt in breaking-changes.md.
6. shared/remote/routines.ts:12: Eine ältere Fassung lehnt die ganze Datei ab, dann läuft keine Routine. Überschrieben wird nichts.

Was ich vorschlage
- P2 1 und 4 beheben, je mit Test. P2 2 und 3 ebenfalls beheben; ob zwei Schreiber im selben Ordner erlaubt sein sollen, ist eine Produktentscheidung des Nutzers, bis dahin gilt der Schutz. Die P3 auch, 3 darf ein eigenes Ticket werden, weil sie alle Handyaufträge betrifft.
- Ich empfehle dem Nutzer, die Routinen nicht zusammen mit #30 ins Hauptprojekt zu bringen. Dein Auftrag für den Merge in #30 gilt, bis der Nutzer etwas anderes sagt. Warte mit dem Push aber bitte, bis der Nutzer geantwortet hat: #41 braucht ohnehin erst #472 und eine grüne CI, du verlierst also keine Zeit.

Nicht geprüft: echte Anbieter, echtes Handy, Windows, macOS, E2E, Typen, Lint, CI.
