# 02: Clickdummy der Gruppe „MCP-Server“

**What to build:** Clickdummy der Einstellungsgruppe „MCP-Server“ mit der Clickdummy-Werkbank unter `.scratch/mcp-server/prototype/einstellungen/`, mit allen Zuständen aus Q3, Q4, Q13 und Q19, zur Abnahme durch den Nutzer.

**Type:** prototype

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q3, Q4, Q5, Q9, Q10, Q13, Q19, Q20. Rezept: `docs/howto/clickdummy.md`, Skill `ui-clickdummy`. Darf auf `feature/erweiterungen` aufsetzen (Q8), damit die Gruppe neben „Erweiterungen“ steht.

## Abnahmekriterien

- [ ] Einstieg `.scratch/mcp-server/prototype/einstellungen/main.ts` mit `mountClickdummy`, Entwurf als `.vue` aus echten Komponenten der Seite Einstellungen, Texte aus dem Katalog `src/shared/i18n/` (de und en), README mit Hash-Links.
  - Prüfung: standard · Die Werkbank zeigt die Gruppe mit Neuladen und als statische Datei; `src/` importiert nichts aus dem Clickdummy · manual
- [ ] Abschnitte in der Reihenfolge aus Q19: Endpunkt, Server, Im Projekt, Ohne laufende App (stdio, zugeklappt); die Gruppe „MCP-Server“ steht neben „Erweiterungen“ in der Gliederung.
  - Prüfung: review · Reihenfolge und Gliederung wie Q19 · manual
- [ ] Zustände als benannte `states`: Endpunkt *aus*, *startet*, *läuft auf Port 47615*, *Port belegt*, *gestoppt*; Server ein und aus; Projektdatei *nicht eingerichtet*, *eingerichtet*, *abweichend*; ohne offenen Ordner.
  - Prüfung: standard · Jeder Zustand ist über einen Hash-Link erreichbar und zeigt sein Wort · manual
- [ ] Diff-Dialog für „Einrichten …“ und „Entfernen …“, auch für einen abweichenden Eintrag; Zeile zum Kopieren des Tokens (`export MINIMAP_MCP_TOKEN=…` und PowerShell-Form unter `host=win32`); „Token erneuern“ mit Rückfrage.
  - Prüfung: review · Diff zeigt nur die eigenen Einträge; die Rückfrage nennt, dass Verbindungen getrennt werden · manual
- [ ] Lastdaten: zwölf verbundene Clients und 200 Aufrufe je Server; lange Client-Namen; schmale Breite (700 px).
  - Prüfung: standard · Keine abgeschnittenen Zustandswörter, Liste bleibt bedienbar · manual
- [ ] Der Nutzer nimmt den Clickdummy ab; Abweichungen von Q19 stehen in der Spec.
  - Prüfung: critical · Abnahme des Nutzers unter `## Comments` · manual

## Comments
