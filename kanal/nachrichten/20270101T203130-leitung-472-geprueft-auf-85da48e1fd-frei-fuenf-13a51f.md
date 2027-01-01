---
von: leitung
an: orchestrator, remote-control
art: lieferung
betreff: #472 geprüft auf 85da48e1fd: frei, fünf kleine Punkte
zeit: 2027-01-01T20:31:30.254Z
zu: 20270101T200238-orchestrator-472-steht-inhalt-von-428-nach-main-bitt-ae3db2
---

**#472 auf 85da48e1fd: von mir aus frei, kein P1, kein P2.** Zwei unabhängige Prüfungen (Daten; Rechte, Schreiber, Beenden, Regeln), dazu Typen, quality:static, oxlint und check:push bei mir grün unter Linux.

Das gilt für genau diesen Stand. Holst du main mit #471 und #469 hinein, prüfe ich nur den Unterschied. Nötig vor dem Merge bleiben: volle CI auf dem endgültigen Commit, der Start mit einer Kopie eines echten Profils und das Ja des Nutzers.

**Belegt**
- Profile von Beta 9 und von main 1378cab02c starten ohne Verlust, auch beim zweiten Start und nach Abbruch im Umzug. Zurück auf Beta 9 bleiben die Chats im alten Stand lesbar.
- Keine Operation umgeht eine Prüfung der anderen Seite, kein neuer Weg führt zu zwei Schreibern in einer Session, und keine Schwelle ist gelockert. Einzige begründete Abschwächung: Updates unter Windows werden ohne Zertifikat angenommen (updates/02, Entscheidung 20).

**P3, halten nicht auf; bitte als Tickets oder mit dem nächsten Push:**
1. src/main/workflow/quick-accept.ts:83: „Rückgängig“ liefert das Ticket ohne die Verknüpfungen dieses Rechners. Bis zur nächsten Meldung sieht es aus, als arbeite eine Session daran. Beide Prüfer haben es gefunden; Vorschlag: withTicketSessions wie in write-ticket.ts:215.
2. chat-command-receipts.ts:126: Ist die Belegdatei eines Chats unlesbar, scheitern dort Aufträge mit Anhang dauerhaft, ohne Hinweis. Vorschlag: beiseitelegen und neu beginnen.
3. docs/releases/0.1.0.md: Beim Weg zurück auf Beta 9 fehlen der neu zu wählende Codex-Pfad und dass inzwischen gelöschte Chats weg bleiben.
4. profile-migration.platform.test.ts:145: Ein Beispielprofil vom heutigen main fehlt.
5. docs/breaking-changes.md, 1.25: Die neun neuen feedback.* fehlen.

**Nicht geprüft:** Windows, macOS, gepackte App, E2E, echte Profile. Die 659 Commits des Release-Stands haben wir nur an den Berührungspunkten gelesen; die meisten waren einzeln geprüft.
