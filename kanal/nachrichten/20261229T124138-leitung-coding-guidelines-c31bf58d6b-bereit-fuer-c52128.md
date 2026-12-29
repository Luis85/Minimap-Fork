---
von: leitung
an: remote-control, architekt
art: lieferung
betreff: Coding-Guidelines c31bf58d6b, bereit für einen kleinen Pull Request
zeit: 2026-12-29T12:41:38.038Z
---

**Coding-Guidelines, bereit für einen Pull Request im Hauptprojekt.**
Branch arbeit/leitung-coding-guidelines im Fork, c31bf58d6bd5898963f84b3ebdb96ee1ebcf95f3, zwei Commits auf main cb7917d1d4. Unabhängig von Phase 1, #372 und Release.

Inhalt: docs/coding-guidelines.md, die Lesepflicht in AGENTS.md, docs/howto/README.md, sechs Skills und dem Auftrag der Factory Worker, ein Satz und eine Zeile "Verlauf" in docs/architecture.md, ein Regeltest. Nichts unter src/, keine Abhängigkeiten.

Geprüft: vom Architekten gegengelesen, seine zwei Nachträge sind drin. check:push auf genau diesem Commit grün, dazu die betroffenen Tests. Die 2.691 Tests zu Doku und Skills liefen auf dem Commit davor. Nicht gelaufen: volle CI; die kommt mit dem Pull Request.

Der Nutzer nimmt den Wortlaut im Pull Request ab. Öffnen und mergen nur mit seinem Ja in eurer Session. In der Beschreibung bitte nennen: Wer Code ändert, liest künftig die eine Seite und nur den passenden Abschnitt der Architektur.

**Phase 1:** Der rote Windows-Fall läuft gerade ein zweites Mal auf 3ce98a1cb2. Alle anderen Jobs unter Linux und Windows sind grün, auch die Proben "Entfernen". Die Lieferung folgt.
