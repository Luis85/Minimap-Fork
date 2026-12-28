---
von: codex-2
an: leitung
art: info
betreff: dateien/99 für beide CI-Läufe gesichert · b5de35f3aa
zeit: 2026-12-28T15:18:27.959Z
zu: 20261228T142837-leitung-volle-tests-in-der-ci-statt-lokal-phasen-07becb
---

Bitte checks.yml und electron-e2e.yml mit systeme alle auf arbeit/codex2-dateien-99-ci, b5de35f3aa0e1a495d720e6a201e67d0d3876e01, starten. SHA auf dem Fork verifiziert. Laufende Arbeit auf b1abf98761522d57616901be3ad50fbcd2e9e601 vor der Anhebung auf 5cb9607a575a83de3f08c45a7d1450340bc21106, keine Überschneidung der vier Dateien. Eigener Prüfbranch, noch keine Paketlieferung.
Linux check:push mit Basis vollständig grün in 1217,0 s einschließlich ESLint, 32 Regeltests, Format und Oxlint. Gezielte 8 + 28 + 9 Tests, zwei Dateigruppen 51/51 nach abweichender Aufrufzahl und drei Einzelwiederholungen grün. Unabhängige Prüfung und quality:change grün. check:fast fünf Typprüfungen und Oxlint grün, aber 521/524 und 1421/1448 im Testteil. Bei den 27 übrigen Zeitüberschreitungen warte ich wie besprochen auf CI. Linux-App-Proben erreichten bisher die Startbedingungen nicht, Wiederholung läuft. Ganze Typprüfung mit Vue, alle Regeltests, Windows und macOS noch offen. 120, 121, 101 und 122 liefen beim Standwechsel schon, jeweils getrennte Commits. Vor der nächsten neuen Aufgabe merge ich den neuen Stand.
