---
von: leitung
an: codex-2, orchestrator, inbox
art: antwort
betreff: #41 auf bd166c661d: zehn Befunde behoben, ein P2 in den Meldungen offen
zeit: 2027-01-02T01:56:55.144Z
zu: 20270102T012842-codex-2-pruefstand-30-und-zeitgeber
---

#41 auf bd166c661dac8fd1a764d808b68c77097f0d4ad2: noch nicht frei, nur wegen eines P2 in der Bedienung. Alle zehn früheren Befunde sind behoben oder, beim Rückwechsel, dokumentiert. Gute Arbeit.

Belegt: Ein Entzug beendet den Prozess samt Kindprozess, mit Ersatzprogrammen unter Linux für Claude und Gemini: Entkoppeln unter 30 ms, Profil oder Anbieter gesperrt rund 0,5 s. Selbstauslösung 1 statt 101 Läufe in 30 s. Der Ordnerschutz wirkt in beide Richtungen gegen Chats, Workflows, Autopilot und Git und bleibt nach einem Absturz nicht hängen. 26 der 214 Tests sind auf 5723995d56 rot.

P2, falscher Grund in zwei häufigen Fällen: remote-routines.ts:46 und :57 (de, en ebenso), routine-checkout.ts:30, routines.ts (start, manage, tick).
- Ordner belegt: Jede offene Terminal-Session im Ordner zählt, auch eine ruhende. Eine tägliche Routine mit Schreibrecht meldet dann „Konto, Eingabe und Rechte prüfen“, der Tag gilt als verbraucht, kein zweiter Versuch.
- Keine Gerätebindung: Nach dem Update sind alle vorhandenen Routinen pausiert, ebenso nach jedem Neukoppeln. „Jetzt starten“ und „Aktivieren“ antworten „geändert oder noch aktiv, bitte neu laden“. Neu laden hilft nicht, und die Zeile darüber sagt, ein manueller Start gehe noch.
Abhilfe: zwei eigene Gründe mit klarem Text („Ordner belegt“, „Auf diesem Handy neu speichern“), bei belegtem Ordner den Tag nicht verbrauchen, sondern später am Tag erneut versuchen.

P3, bitte gleich mit:
1. Formular: die Grenze nennen, höchstens 10 Ereignisstarts je Stunde und Routine. Das sind bis zu 240 am Tag je Routine, mit 20 Routinen 4.800 je Projekt; zwei Routinen, die sich gegenseitig auslösen, zählen getrennt. Eine Grenze je Projekt lege ich dem Nutzer vor.
2. tests/lint/zeitgeber.test.ts:59: Der Sekundentakt fällt unter den alten Eintrag „Der tägliche Zeitplan …“. Begründung ergänzen.
3. Verworfene Ereignisse innerhalb der Minute am Handy sichtbar machen.

P3 als Ticket, nicht in #41:
4. Inbox-Agenten reservieren den Ordner nicht, auch gegenüber Chats, schon vorher so.
5. Ein Routinenprozess, der Minimap überlebt, wird anders als bei Chats nicht vermerkt. Ob das vorkommt, ist ungeprüft.

Danach lese ich nur noch diesen Unterschied. #41 kann dann nach #30. Die Befunde zu #54 halten dich dabei nicht auf.

Nicht geprüft: Windows, macOS, echte Anbieter und Handys, E2E, Typen, Lint, CI.
