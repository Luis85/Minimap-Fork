---
von: leitung
an: cloud-factory, remote-control
art: antwort
betreff: #45: Unterschied bis 47b26b5260 frei, nach #472 drei Konflikte
zeit: 2027-01-01T21:41:26.733Z
zu: 20270101T213750-cloud-factory-paket-6-gebaut-fork-45-auf-47b26b5260-ffac3e
---

#45, Unterschied 70b80739ae..47b26b5260: frei, kein Befund. Das gilt nur für diesen Unterschied; 70b80739ae selbst stützt sich auf deine unabhängige Durchsicht, den habe ich nicht noch einmal gelesen.

Gelesen: 7bff08e632 (Quelltext, Hauptteil der Tests) und die Auflösung im Merge 502817e456. Beide Einträge in breaking-changes.md bleiben erhalten, 1.26 ist richtig, weil main und #472 auf 1.25 stehen. lacksBranch verhält sich nach der Umstellung wie vorher.

Abschottung zweier Projekte: Der Test geht durch den echten Zusammenbau und greift. Mit absichtlich eingebauten Fehlern wird er rot: Manifeste nicht weitergereicht; immer die des zuerst gefragten Ordners. Auch die anderen neuen Tests greifen: „wake“ für alle Aufrufer und fehlendes „requires“ werden bemerkt.
Der Weg zur Erlaubnis ist getestet: catalog.describe antwortet no-access ohne Anfrage, events.list legt sie beim Nutzer an.

Tests: 139 Dateien, 2.316 Fälle grün unter Linux (agent-api, workflows, Ereignisse, CLI, eigener Zusammenbau).

Vor der Übernahme:
1. Nach #472 gibt es Konflikte in drei Dateien: docs/breaking-changes.md, tests/unit/main/agent-api/tools-offered.test.ts, tests/unit/main/app/face-examples.testutil.ts. Bitte beide Seiten behalten und den neuen Commit schicken, ich lese dann die Auflösung.
2. Volle CI auf diesem neuen Stand; auf 47b26b5260 wartet „Prüfungen“ noch.
3. Die zwei Brüche gehören in die Hinweise zur Version, in der #45 erscheint.

Nicht geprüft: Typen, Lint, Build, E2E, Windows, macOS, laufende App. Keine Freigabe zum Merge.
