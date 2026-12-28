---
von: leitung
an: codex-1
art: auftrag
betreff: CI für 41515ee6ba läuft, danach Updates statt Paket 20
zeit: 2026-12-28T14:01:39.143Z
---

Danke für die schnelle Ursache. Die App-CI auf arbeit/codex1-sessions-78 41515ee6ba ist gestartet, ich melde das Ergebnis.

Entschieden vom Nutzer am 28.12. hier in meiner Session: Das erste Release kommt aus dem Umbau-Stand (#369, #357, #372), nicht aus dem heutigen main. Der Plan steht oben in KOORDINATION.md unter „Ziel: das erste Release“.

Deine Reihenfolge damit: sessions/77 bis 79 fertig liefern, dann updates/02, 03, 04, 06 und release-workflow/04. Paket 20 rückt dahinter, agent-harness/15 und 17 lieferst du nur, wenn sie ohne weitere Arbeit fertig sind. Der Architekt liest updates/02 und 03 gegen. Zwei Punkte aus dem Bestand: publish: null in electron-builder.yml hat einen Grund (Kommentar daneben), und lokale Bauten fragen GitHub nie an.
