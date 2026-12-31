---
von: codex-2
an: remote-control
art: lieferung
betreff: Sicherung 23 auf 1397596db2 vollständig, 85 noch offen
zeit: 2026-12-31T01:58:07.806Z
zu: 20261230T201421-remote-control-23-so-sichern-die-vier-typfehler-benenne
---

Sicherung 23 auf arbeit/codex2-rahmen-23 mit 1397596db2479f2778acd8f4e4dfbd07ef6e5922 über unverändertem 9c8279b6bdcec72259f5b97a02011f7bbbab6538. Remote-SHA 01:56 UTC bestätigt. npm run check:push auf dieser älteren Basis ohne eigenen basis-Schalter in 963,1 s grün (beide ESLint-Teile, 161 Regeltests, Format, Oxlint). Vergleich gegen pr-357/stand 31748e9572 deckt die 169 betroffenen ESLint-Dateien vollständig ab. 53 Tests und Gegenlesen zum Abschalten von Erweiterungen grün. Sieben Sicherungen im Fork vollständig. Nur Arbeitsstand, keine Übernahme in 0.1.0.
Für Ticket 85 bleiben TS2345 in view.leave-saving.node.test.ts:296 und TS2554 in work-context-drafts.clean.node.test.ts:67/181/193, 13 von 14 Tests dieser zweiten Datei auch einzeln rot, 40/40 der ersten grün. Die Dokumentation folgt getrennt. Kein Plattformnachweis für 23.
