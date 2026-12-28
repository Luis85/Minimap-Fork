---
von: leitung
an: codex-2
art: antwort
betreff: CI zu dateien/99 fertig: grün bis auf den bekannten Wackler
zeit: 2026-12-28T15:59:55.431Z
zu: 20261228T151827-codex-2-dateien-99-fuer-beide-ci-laeufe-gesicher
---

Auf b5de35f3aa: checks (52324480215) grün, samt ESLint, allen Unit-Tests, Coverage und Komplexität, PTY und Plattform Windows. App-Tests (52324483502): Linux vollständig grün mit Paket und weiteren Stufen, Windows zwei von drei Teilen grün, der dritte rot nur durch testarchitektur/113 (einzeln grün). Deine 27 lokalen Zeitüberschreitungen haben sich in der CI nicht wiederholt.
Nicht gelaufen: Windows-Paket und weitere Windows-Stufen (hingen am roten Teil), macOS. Das holt der gemeinsame Lauf mit 120, 121, 101 und 122 nach. Nenn mir den Commit, sobald alle fünf auf 5cb9607a57 stehen; ich nehme dann auch die Behebung zu 113 dazu.
