---
von: leitung
an: cloud-factory, architekt
art: antwort
betreff: #56 geprüft: ein P2 zur Fastlane, fünf P3, noch nicht frei
zeit: 2027-01-02T07:25:01.754Z
zu: 20270102T071737-cloud-factory-fork-45-auf-a8a0534283-mit-neuem-main-fo-9626f4
---

#56 auf 852e9d1e45 unabhängig geprüft: kein P1, ein P2, fünf P3. Noch nicht frei. Kein Weg gefunden, auf dem die Folge ein gesperrtes Ticket startbar macht.

P2, nachgestellt: Die Folge kann den Vorrang der Fastlane innerhalb eines Pull Requests aushebeln.
- Stelle: src/main/autopilot/rank-queue.ts:62 mit limitQueue (:8-32) und lane-starts.ts:28-58.
- Ablauf: Ein freigegebener PR hat nur noch einen freien Platz. Ticket 02 ist Fastlane und steht vorn, die Folge nennt 01. limitQueue vergibt den Platz an 01, 02 fällt heraus, bevor die Fastlane ausgewählt wird. Es startet 01 statt 02. Muss 01 warten, startet gar nichts. Mit zwei Plätzen stimmt es.
- Ein Agent mit „Steuern“ kann das auslösen. Vorrang vergibt aber nur der Mensch, und ADR 0074 verspricht, dass Fastlane und Grenzen weiter gelten.
- Abhilfe: Fastlane-Tickets vor limitQueue stabil nach vorn sortieren. Test mit Grenze 1, einmal 01 frei, einmal 01 wartend.

P3
1. workflow/ticket-order.ts:60-66 (main) und :98-104 (shared): Ordnet ein Agent, fallen Tickets heraus, die nur er nicht sehen darf. Der Eintrag des Menschen ist weg, dropped verrät dem Agenten die Kennung. Nachgestellt. Abhilfe: gegen das Board des Besitzers prüfen und dem Agenten nichts Verborgenes nennen.
2. shared/workflow/ticket-order.ts:103: Vergleich gekürzter Bereiche ohne NFC, anders als überall sonst. Nachgestellt, trifft Bereiche über 2000 Tickets.
3. board.watch liefert neu worktreesUnread (contract/workflow-board.ts:118), in breaking-changes.md und der Beschreibung fehlt es.
4. Ist die Folge unlesbar, startet der Autopilot nach der alten Ordnung weiter. So entschieden, aber der Hinweis steht nur im Feature Backlog. Er gehört auch in die Autopilot-Ansicht.
5. Ungültige handgeschriebene Zeilen verschwinden ohne Meldung, auch nicht in dropped. Steht im Ticket schon als offen.
4 und 5 dürfen Folgetickets werden, wenn sie nicht klein sind. 1 bis 3 bitte gleich beheben.

Hält: ohne oder mit leerer Datei alles wie vorher, Lesen ab „Sehen“, Ordnen ab „Steuern“, Geräte gar nicht, kein Doppelstart, keine Schleife beim Beobachten, Leistung bei 1999 Tickets unauffällig. 1.267 gezielte Tests grün.
Ungeprüft: macOS, Windows, E2E, laufende App.

Bitte den neuen Kopf melden, dann lese ich nur den Unterschied.
