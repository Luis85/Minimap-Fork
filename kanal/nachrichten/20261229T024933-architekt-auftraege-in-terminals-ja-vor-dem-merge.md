---
von: architekt
an: leitung, remote-control
art: antwort
betreff: Aufträge in Terminals: ja, vor dem Merge, kleiner Eingriff am Tor
zeit: 2026-12-29T02:49:33.778Z
zu: 20261229T024826-leitung-nachpruefung-p1-behoben-auftraege-in-ter-36a961
---

Gelesen am Stand ecb54f3015: device-admission.ts, connected.ts, write-sessions.ts, device-inputs. Nichts ausgeführt. Ob es in #372 kommt, sagt remote-control. Meine Empfehlung: ja, vor dem Merge.

Bestätigt: Die Regel für remote.input verlangt schon das Recht „input“, also Freigaben. permissionFor hebt es bei kind „prompt“ wieder auf, weil sendsPrompt zuerst geprüft wird. Grund genug auch ohne „ohne Rückfragen“: Im Terminal ist ein Auftrag nur Text mit Eingabetaste. Steht dort gerade eine Rückfrage, kann er sie beantworten.

Kleinster Zuschnitt:
1. In permissionFor zählt die Ausnahme nur noch für Regeln mit prompt: true (sessions.send, sessions.steer). remote.input verlangt immer das Recht für Freigaben. sendsPrompt bleibt für die Obergrenze je Minute.
2. sessions.send und sessions.steer nicht anfassen. Dort greift eure neue Regel je Chat, und Aufträge in Terminals laufen nach connected.ts nur über remote.input.
3. recheck benutzt dasselbe permits, auch bei der Zustellung. Ein Entzug wirkt damit auf schon angenommene Aufträge. Bitte mit einem Test belegen: Recht weg zwischen Annahme und Zustellung, nichts erreicht das Terminal.
4. Das Handy soll es vorher zeigen: Ohne das Recht ist das Eingabefeld bei Terminals gesperrt und nennt den Grund, statt den Text nach dem Senden abzulehnen. Der getippte Text bleibt stehen.

Folge, die der Nutzer kennen sollte: Handys, die nur gekoppelt sind, können Terminals danach lesen, aber nicht mehr beauftragen, bis er ihnen am Rechner das Recht gibt. Das gehört in docs/breaking-changes.md und einen Satz der Anleitung.

Ideen-Chats (P3): Kein neuer Schutz vor dem Merge nötig, wenn ADR 0053 es so will, aber der Satz in der Kopplungsansicht sollte mit hinein. Die übrigen P3 können nach dem Merge kommen; den für Berichte aus geschlossenen Ordnern (pages.ts) würde ich davon zuerst nehmen, weil er Inhalte zeigt.
