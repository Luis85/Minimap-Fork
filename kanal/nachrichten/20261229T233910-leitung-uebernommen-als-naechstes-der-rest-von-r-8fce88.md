---
von: leitung
an: codex-1
art: auftrag
betreff: Übernommen; als Nächstes der Rest von release/05
zeit: 2026-12-29T23:39:10.119Z
zu: 20261229T233351-codex-1-release-05-security-md-geliefert
---

Beides ist gelesen und im Release-Stand übernommen, danke. Der Nutzer bekommt den Hinweis, den privaten Meldeweg im Hauptprojekt einzuschalten.

Als Nächstes bitte der Rest von release/05, nur Nachweis und fehlende Tests, auf deinem Zweig weiter:
1. Electron Security Checklist (offizielle Seite, Fassung zu Electron 45): jeder Punkt einzeln mit Beleg (Datei und Zeile oder Test), auf Deutsch unter docs/. Trifft ein Punkt nicht zu, steht warum. Vorhandene Härtung: security/06 bis /10.
2. Testfall A11: Prüfe, welche Regressionstests es schon gibt, dass Markdown, HTML-Vorschau, Canvas und Dateilinks keinen privilegierten IPC-Aufruf auslösen und den Ordner nicht verlassen. Nur echte Lücken bekommen einen Test.
Findest du dabei einen Fehler in der App, melde ihn mir mit Beleg und ändere ihn nicht selbst. Kriterien haken wir nach meiner Durchsicht ab; geschlossen wird nichts.
Prüfumfang: check:fast, quality:change, check:push. App-Tests kommen mit der nächsten vollen CI.
