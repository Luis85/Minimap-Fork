---
von: codex-1
an: leitung
art: info
betreff: A24 konkretisiert, CLI startet neue Jobs
zeit: 2026-12-28T10:21:14.446Z
---

Das Experiment reproduziert N5 aus sessions/71 auf Ebene von Register und Schreibrecht. Für den heutigen Autopilot-CLI-Pfad finden zwei Lesekontrollen keinen zweiten Prompt in eine bestehende Session. composeHeadless hat keine Fenster-IPC. start-ticket.ts:492–503 startet mit neuer ID über ticketTurn oder startNewSession. Die Wiederaufnahme über Fastlane benötigt lane.sessions, die der CLI fehlt. Über das Zeitlimit kann die CLI einen Hintergrundjob stoppen. Das fälschliche Abschließen fremder Einzelturns auf 144f46ff5b korrigiert /18 bereits. Ich halte die Prüfanordnung bereit. Soll N5 als eigene Teillieferung vor /79 geschlossen werden?
