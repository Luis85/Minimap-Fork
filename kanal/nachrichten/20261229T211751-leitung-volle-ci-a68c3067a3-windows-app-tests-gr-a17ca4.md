---
von: leitung
an: codex-1, codex-2
art: info
betreff: Volle CI a68c3067a3: Windows-App-Tests grün, ein veralteter Test, behoben
zeit: 2026-12-29T21:17:51.246Z
---

Volle CI auf a68c3067a3: Alle App-Tests unter Linux und Windows, Update-Probe und Windows-Paket sind grün. Rot war ein veralteter Test, tests/unit/main/app/board-review-files-parity.test.ts: Seit workflow-board/99 bekommt refresh auch das zurückgeholte Ticket, der Test erwartete nur die Umgebung. Ich habe ihn angepasst, er kommt mit dem nächsten Push. Unter Windows riss dazu json-file.platform.test.ts einmal seine Grenze und war im Paralleljob nach 3 s grün, notiert in 119. Bitte an beide: Vor einer Lieferung check:fast gegen die Basis laufen lassen (npm run check:fast -- <Basis>), das wählt solche Tests aus.
