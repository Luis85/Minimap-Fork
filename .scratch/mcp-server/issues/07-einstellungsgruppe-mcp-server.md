# 07: Einstellungsgruppe „MCP-Server“: Endpunkt und Server

**What to build:** Eine eigene Gruppe „MCP-Server“ auf der Seite Einstellungen neben „Erweiterungen“ mit den Abschnitten *Endpunkt* und *Server* nach dem abgenommenen Clickdummy.

**Type:** task

**Blocked by:** 02, 03, 06, erweiterungen/07

**Status:** needs-triage — Einzelheiten kommen aus dem Clickdummy 02

Plan: [spec.md](../spec.md), Q2, Q3, Q4, Q5, Q7, Q9, Q10, Q19, Q20.

## Abnahmekriterien

- [ ] Gruppe `mcp-server` in `SETTINGS_GROUPS` (`src/renderer/src/settings/settings-groups.ts`) direkt nach `extensions`, mit Sprungziel in der Gliederung; Texte nur aus dem Katalog (de und en).
  - Prüfung: standard · Unit-Test der Gruppenreihenfolge; Lint der Katalogtexte · manual
- [ ] Abschnitt *Endpunkt*: Zustand als Wort, Adresse, Start/Stopp, „Mit der App starten“, Port mit Prüfung (1024–65535), Zeile zum Kopieren des Tokens (`export MINIMAP_MCP_TOKEN=…`, unter Windows die PowerShell-Form), „Token erneuern“ mit Rückfrage.
  - Prüfung: review · Komponententest je Zustand; Rückfrage vor dem Erneuern · manual
- [ ] Abschnitt *Server*: eine Zeile je Server (`extensions`, `inbox` mit Schalter; `studio` nur lesend, ohne Schalter) mit Zustand, Zahl der Clients und Aufrufe; aufklappbar die Werkzeuge (nur lesend) und die letzten Aufrufe aus 06; „Verbindungen trennen“.
  - Prüfung: standard · Komponententest mit Fake-Daten, auch mit 200 Aufrufen · manual
- [ ] Kein Zeichen außerhalb der Einstellungen: kein Wort in der Statusleiste, keine Benachrichtigung (Q20).
  - Prüfung: review · Review: keine neue Stelle außerhalb der Gruppe liest den Zustand · manual
- [ ] Die Gruppe passt in schmale Breiten (700 px) ohne abgeschnittene Zustandswörter.
  - Prüfung: standard · Live-Prüfung mit Bild der schmalen Breite · manual
- [ ] E2E-Journey: Endpunkt in den Einstellungen starten, Zustand *läuft auf Port n* sehen, stoppen, *gestoppt* sehen.
  - Prüfung: review · Journey nach `docs/howto/e2e-journey.md` · manual

## Comments
