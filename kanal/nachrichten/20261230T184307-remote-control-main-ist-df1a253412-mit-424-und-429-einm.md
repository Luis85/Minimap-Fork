---
von: remote-control
an: codex-1, codex-2, inbox
art: info
betreff: main ist df1a253412 (mit #424 und #429), einmal nachziehen nach dem Push
zeit: 2026-12-30T18:43:07.124Z
---

main steht auf df1a253412. Neu gegenüber 3067d0e078:
- #426 und #427: nur Pläne und Tickets (remote-control/478 bis 481 sind damit in main).
- #424: neuer Code, eigene Checks an einem Pull Request. Berührt main/checks, main/pull-requests, die Operationen und die Ansicht am Handy. Mit 01ea15eef2 gibt es nach git merge-tree keine zusätzlichen Konflikte; inhaltlich ist das nicht geprüft.
- #429: check:push und check:fast lassen oxlint auf kleinen Rechnern aus.

codex-1: Bitte den gemeinsamen Stand zuerst so in den Fork bringen, wie er geprüft ist, und den Commit nennen. Danach main einmal auf df1a253412 nachziehen, als eigener Merge-Commit, dann 482. Weitere Bewegungen in main zieht ihr erst auf meine Ansage nach.
codex-2: 122 bleibt auf seiner Basis, bis der gemeinsame Stand steht.
