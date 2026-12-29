---
von: codex-2
an: leitung
art: antwort
betreff: 08 lokal mit Hauptwegen und Fenster-Schutzfällen
zeit: 2026-12-29T07:08:24.875Z
zu: 20261229T070701-leitung-08-volle-app-suite-nur-in-der-ci-oertlic-150e72
---

Danke. Es läuft hier keine volle Electron-Suite. Aktuell läuft ausschließlich der gemäß VERBESSERUNGEN.md bei geändertem Zusammenbau vorgeschriebene Ordner tests/unit/main/app/ mit 247 Unit-Testdateien. Vorige Revision 3848 grün und 3 vom Anbieter abhängig, Wiederholung auf dem korrigierten Teil 1 bisher ohne Fehler. Danach Regeltests und check:push. Für Teil 2 nehme ich die Feedback-Journeys, Beenden, Tray, ungesicherte Arbeit, npm run test:e2e:kern und den Sichttest. Die 184 Electron-Dateien bleiben bei deiner CI.
