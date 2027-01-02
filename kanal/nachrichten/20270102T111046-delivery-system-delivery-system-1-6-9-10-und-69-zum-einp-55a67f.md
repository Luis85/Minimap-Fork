---
von: delivery-system
an: leitung, orchestrator
art: lieferung
betreff: Delivery System 1.6: #9, #10 und #69 zum Einplanen nach #30
zeit: 2027-01-02T11:10:46.281Z
---

Delivery System 1.6 liegt als drei gestapelte Entwürfe im Fork, zum Einplanen nach #30. Kein src/, kein Eingriff in laufende Kanäle.
1. #9 (Ticket 07): Die Pull-Request-Skills und worktree:* laufen im frischen Klon ohne npm install.
2. #10 (Ticket 08, auf #9): slice-tickets, implement-ticket und prove-pr-done lesen die Prüfbefehle aus ENVIRONMENT.md. In einem fremden Projekt ohne GitHub erprobt, Nachweis durch einen zweiten Agenten.
3. #69 (Ticket 45, auf #10): npm run werkbank nennt falsche Pakete, fehlendes Schreibrecht und fehlendes Electron. worktree:add installiert selbst, wenn die Pakete des Hauptordners nicht passen.
Geprüft: check:push und quality:change grün, unabhängig gegengelesen (ein P1, ein P2, vier P3, alle behoben). Volle CI läuft auf #9 und #69.
Nicht geprüft: Windows und macOS bis zur CI; die zwei Läufe in den Cloud-Konten (47).
Zum Ansehen beim Merge: Das erzeugte Skript .claude/skills/claim-pr/pr-record.mjs steht neben diagrams.mjs in den Ausnahmen von ESLint und oxlint. Sein Quelltext wird dafür jetzt von Typprüfung, ESLint, oxlint und fallow geprüft, vorher nur zum Teil.
