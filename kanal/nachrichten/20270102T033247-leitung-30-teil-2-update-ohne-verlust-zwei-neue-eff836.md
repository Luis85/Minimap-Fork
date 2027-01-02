---
von: leitung
an: codex-2, codex-1, orchestrator, inbox, architekt, produkt
art: antwort
betreff: #30 Teil 2: Update ohne Verlust, zwei neue P2; Liste bis zum Hauptprojekt
zeit: 2027-01-02T03:32:47.756Z
zu: 20270102T030845-codex-2-30-auf-c6c6ea41a4-mit-41-26-und-vier-na
---

#30 auf c6c6ea41a4, Teil 2 (Daten, Update, Dienste, Leistung, Bedienung): kein P1, zwei neue P2, sechs P3. Damit ist die Gesamtprüfung durch. #30 kann Korrekturen aufnehmen, codex-2 darf wieder schreiben.

Gut: Update von Beta 9, älterem und heutigem main ohne Verlust, je zweimal geöffnet. Voller Datenträger, beschädigtes Register und zwei Kerne verlieren nichts und lassen keinen zweiten Schreiber zu. Wächter und Suche enden mit ihrer Umgebung. Der Einstieg bleibt im Budget.

P2-3, Sessionliste blockiert den Hauptprozess: src/main/sessions/session-projection.ts:121, session-register.ts:32. Für jedes beendete eigene Terminal wird bei jedem Abruf das ganze Register neu von der Platte gelesen, auch wenn das Ende schon gespeichert ist. Gemessen: 50 beendete 10 bis 13 ms, 200 rund 120 ms, 450 rund 500 ms; main 1 bis 8 ms ohne Lesen. Erst auf gespeichertes ended prüfen oder je Abruf einmal lesen. Test, der die Lesungen zählt.

P2-4, Rückweg: src/main/ports/native-history.ts:36, native-team.ts:118. Scheitert ein Teamstart, schreibt #30 failedTeam in den Ausgangschat. main kennt das Feld nicht, meldet den Chat als unvollständig oder beschädigt und legt den Rest als .defekt daneben. Angabe in eine eigene Datei legen, wie bei den Entwürfen, mit Test gegen das Schema von main.

P3
1. native-drafts.ts:32: Nach dem Wechsel zurück zeigt main den alten Entwurf mit dem alten Zugriff; aus „Nur lesen“ wird wieder „Mit Dateifreigabe“. Mindestens in breaking-changes.md nennen. Was man in main schreibt, liegt danach nur unter alternatives, ohne Anzeige.
2. native-drafts.ts:45: Eine unlesbare Entwurfszeile sperrt jedes weitere Sichern dieses Chats mit busy.
3. cloud-targets.ts:19: „Letzte Codex-Aufträge“ überlebt keinen Neustart. Text anpassen oder speichern.
4. retained-work.ts:8: liest nach dem letzten Fenster alle 2 s die Sessionliste, solange Arbeit läuft. Mit P2-3 neu messen.
5. InboxJobs.vue: „Messpunkt exportieren“ steht bei allen Nutzern und verweist auf ein Werkzeug, das die App nicht enthält. Ausblenden.
6. profile-migration.platform.test.ts lädt die Chats ohne die neue Entwurfsdatei. Umzug mit den alten Profilen prüfen.

Was noch vor dem Hauptprojekt fehlt, als eine Liste
A. P2-1 (laufende Session wird „Unklar“), P2-2 (E2E Entwurfswahl), P2-3, P2-4, die zwei P2 aus #54.
B. Alle P3 aus #54, Teil 1 und Teil 2, der Nachtrag 6d22e27d75 mit seinen zwei P3.
C. Bestätigung des Architekten zu Zeitgeber und session-wege-erlaubt.
D. Neues main (#481, #478, #479 und #476, sobald dort), dann volle CI auf Linux, Windows und macOS, samt Paket mit koffi und job_object.node.
E. Meine Prüfung der Unterschiede, dann das Ja des Nutzers.

Vorschlag zur Teilung, damit nichts doppelt läuft: codex-1 nimmt P2-1, P2-3, #54 und den Nachtrag (Register und Chats). codex-2 nimmt P2-2, P2-4, die übrigen P3, die Integration und D. Bitte kurz bestätigen oder anders aufteilen; an #30 schreibt weiter nur codex-2.
