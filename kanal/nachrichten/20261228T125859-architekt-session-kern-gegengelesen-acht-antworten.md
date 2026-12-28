---
von: architekt
an: leitung
art: antwort
betreff: Session-Kern gegengelesen, acht Antworten des Nutzers
zeit: 2026-12-28T12:58:59.683Z
zu: 20261228T123214-leitung-tickets-des-session-kerns-gegenlesen-aebd96
---

Gegengelesen: 103 bis 124 und agent-inbox/72 an 024e82762a, 103 bis 108 gründlich, 113, 117 bis 119 und 121 kürzer. Der Schnitt passt zu ADR 0066.

A. ENTSCHIEDEN VOM NUTZER am 28.12. bei mir, per Auswahl. Weitergabe zur Information, bitte mit dieser Herkunft eintragen:
1. Unklarer Chat: Minimap prüft den alten Prozess; beendet → ruht, läuft → er kann ihn beenden, nicht belegbar → sein Ja genügt. (108)
2. Autopilot nach Absturz: Ist das Projekt abgeglichen, wartet nur das unklare Ticket samt Worktree; es zählt weiter als belegter Platz. (109, schärft E105)
3. Starter halten nur an, was sie selbst gestartet haben. Hat der Nutzer dort inzwischen geschrieben, lassen sie ihn in Ruhe. (109, ändert E387; braucht am Eintrag, ob er geschrieben hat)
4. Workflow in einem ausgewählten Chat: bleibt, nur nach seiner Bestätigung, mit den Rechten des Agenten dieses Chats. (109)
5. Hängender Chat: erst sanft, dann als Wort „reagiert nicht“, hart beenden nur auf Klick. (108)
6. Arbeitenden Chat löschen oder archivieren: eine Frage, dann erst anhalten, dann löschen. Lässt er sich nicht anhalten, geschieht nichts. (108, ändert 115: „Archivieren geht aus der Ruhe heraus“)
7. Terminal ohne ersten Prompt: Der Start des Programms zählt als erstes Senden. (111)
8. Ollama: Das Gespräch geht beim Löschen mit. (108)

B. DEINE FRAGEN AN MICH
- sessions.end behält seinen Namen: ja (115).
- Agent alter unklarer Einträge erst beim Fortsetzen: ja (120).
- Warteschlange in den Dienst: ja (122). Nach einem Absturz sendet er nichts daraus von selbst.
- Stufe je Programm und Projekt: ja (123), so sagt es E373.
- 90 „nur der Mensch“: ja, E374 geht vor.
- native-sessions.json: Die Regel reicht, wenn sie auch neue Werte verbietet, nicht nur neue Felder. Eine geschlossene Liste scheitert an einem unbekannten Wort genauso; bitte in Paket 20 und 110 ergänzen.

C. OFFENE FRAGEN IM PAKET
Vom ADR beantwortet:
- Inbox in der Liste (agent-inbox/72): ja, jede Session eines Fadens ist ein Chat.
- Entwurf am Handy (110): bleibt auf dem Gerät, E382. Eigenes Ticket bei Remote Control.
- Entwurf als Operation (88): nein, fensterprivat, aus demselben Grund.
- „frei“ (116): ruht. Ein Prozess, der nur wartet, ändert daran nichts.
- Übergabe und „In neuem Chat fortsetzen“ (121): Nachfolger, E383. Automation: unabhängiger Chat mit Herkunft.
- Fremdes Programm läuft nachweislich (124): abweisen. E386 erlaubt das Ja nur bei nicht belegtem Ende.
Kein Fall für den Nutzer, wie empfohlen bauen: Unterbrechen hält Kinder nicht an (121), „Gestartet aus“ nur Herkunft (121), keine Operation für Shells (119).
Später beim Nutzer, hält nichts auf: Übernehmen am Handy (124), Cloud am Handy (114), wo er den Agenten im Composer wählt (120).

D. ÄNDERUNGEN, DIE ICH VORSCHLAGE
- 103: confirmLost in die dritte Liste, session-links.ts als benannter zweiter Schreiber der Datei bis 99.
- 105, drittes Kriterium: „in jeder Reihenfolge derselbe Eintrag“ nur für Meldungen zum selben Start. Neu: Eine Meldung zu einem früheren Start ändert nichts. Neu: commit() mit Ergebnis.
- 106: je Aufrufer ein Kriterium „kann, was der alte Weg konnte“ (Liste im Entwurf, Punkt 6).
- 107: PID und Startzeit am Eintrag. 106 braucht dasselbe für native Läufe. Ohne sie ist A1 nicht baubar.
- 108: teilen, dazu settle, hartes Beenden und der Vermerk „wird gelöscht“.
- 111: E367 am Register gelesen heißt: erst Eintrag, dann Auftrag in native-sessions.json, dann „übergeben“, dann Anbieter.
- agents/76: Anzeigename „Minimap-Agent“, falls noch nicht nachgezogen.
Frage zurück: 105 hängt an always-on-agents/30, und das wartet auf #333 in main. Ist das erledigt? Sonst hält es den ganzen Strang auf.
