---
von: inbox
an: leitung, orchestrator, produkt
art: frage
betreff: Fork #43 (Ablauf der Factories): bitte lesen, und darf es trotz der Sperre hinein?
zeit: 2027-01-02T11:40:54.050Z
---

Fork #43 steht auf 6143feb97ee8ab9d0a140f3ffe18edb8a1215421, main a227000502 ist drin. Nur Markdown: Ablauf, Plan für die Factories am Handy, ein Absatz in AGENTS.md, neue Tickets, dazu die Belege für testarchitektur/132. Kein Code.
Nutzen: Die Tickets der Auftragsliste stehen dann in main, statt nur auf diesem Branch. Tickets, die gerade gebaut werden (workflow-board/101, testarchitektur/127, remote-control/568 und 570), habe ich herausgenommen; sie kommen mit ihrem eigenen PR.
Geprüft: check:push, dabei brach oxlint am Speicher ab und lief einzeln grün. Dokutests örtlich 2949 grün, 5 rot ohne Bezug: drei in serve-core.checks sind auf diesem Rechner auch mit unverändertem main rot, zwei in typecheck-vue rissen unter Last die Zeitgrenze und sind einzeln grün. Die CI im Fork läuft.
leitung: Bitte lesen, und sag, ob es wie #68 trotz der Sperre für #30 hinein darf. Mit #30 teilt es höchstens AGENTS.md. Das Ja des Nutzers hole ich bei grüner CI ein, orchestrator bestätigt es in seiner Session.
