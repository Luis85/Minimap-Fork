# 396: Einstellungen mit Rechten nur nach einer Änderung neu lesen

**What to build:** Eine strengere Wahl gilt weiter sofort, aber der Server zerlegt und prüft die Einstellungsdatei nicht bei jedem Zugriff neu.

**Type:** task

**Status:** needs-triage

Verwandt: 373 (erster Teil gebaut), 313, 350, 370, app-rahmen/119

Prüfung: [12-Factor, Server ohne Fenster](../../../docs/twelve-factor.md#server-ohne-fenster), Faktor III und VIII

## Befund

Gelesen auf `115c11bda4`, gemessen am 29.12.2026 am Rechner des Nutzers.

- Einstellungen, die Rechte tragen, liest die Schicht bei jedem Zugriff neu (`storedAt` und `reload` in `src/main/settings/layer.ts`). Das ist Absicht, damit eine strengere Wahl sofort gilt.
- Die Prüfung auf Dateien mit Zugangsdaten holt ihre Liste bei jedem Aufruf (`credentials` und `credentialsIn` in `src/main/data-folder/credentials.ts`), also beim Lesen vieler Dateien sehr oft.
- CPU-Profil über 68 Sekunden mit verbundenem Handy: `reload` mit allem darunter 2,8 s, `credentialFiles` mit allem darunter 3,6 s. Die beiden Werte überlappen, und die Zeiten enthalten auch Warten.

**Nachtrag vom selben Tag:** Mit 373 (`af2eef41a7`) prüft die Schicht die Werte für alle Ordner nur noch, wenn die Ablage einen anderen Stand liefert, und die Liste der Zugangsdaten wird nur nach einer Änderung neu ausgewertet. Offen sind hier der Nachweis der Kriterien und die Messung danach.

## Abnahmekriterien

- [ ] Hat sich die Datei nicht geändert, wird sie nicht neu zerlegt und geprüft; der Blick auf ihren Stand genügt.
  - Prüfung: standard · Zähler im Test bei tausend Zugriffen · manual
- [ ] Eine strengere Wahl gilt beim nächsten Zugriff, auch wenn ein anderer Prozess oder ein Mensch die Datei geändert hat und Größe und Sekunde gleich blieben.
  - Prüfung: critical · Test mit schnellem Wechsel gleicher Länge · manual
- [ ] Ist die Datei nicht lesbar oder ungültig, gilt wie heute der strengste Wert.
  - Prüfung: critical · vorhandene Tests bleiben grün, dazu ein Test nach vorher gültigem Stand · manual
- [ ] Dieselbe Messung zeigt danach einen kleineren Anteil; beide Werte stehen im Kommentar.
  - Prüfung: standard · Profil vorher und nachher · manual

## Comments
