# 08: Server „minimap-app“ am Endpunkt: Ansicht lesen

**What to build:** Ein neuer Werkzeugsatz `minimap-app` am Pfad `/mcp/app` mit `list_windows` und `get_view`, hinter dem Zugriff aus 07, eine Quelle für HTTP und stdio.

**Type:** task

**Blocked by:** 05, 06, 07

**Status:** needs-triage

## Abnahmekriterien

- [ ] `MCP_SERVER_NAMES` enthält `app` mit Pfad `/mcp/app`; der Server ist in der Gruppe „MCP-Server“ abschaltbar wie die anderen.
  - Prüfung: standard · Test von `serverOfPath` und dem Schalter · manual
- [ ] `get_view` gibt die Ansicht strukturiert und als Text (wie `pageQuote`) für das Fenster aus `whichWindow`; ohne Fenster `no-window`, im Tray mit Sichtbarkeit `tray`.
  - Prüfung: standard · Test mit Fake-Fenstern für jede Sichtbarkeit · manual
- [ ] Beide Werkzeuge tragen `readOnlyHint: true`. Gemessen und festgehalten, ob Codex im Modus `writes` dafür nachfragt.
  - Prüfung: review · Live mit Codex CLI, Ergebnis mit Version im Ticket · manual
- [ ] Ein Fenster einer anderen Umgebung als `X-Minimap-Folder` antwortet `outside-scope`.
  - Prüfung: standard · Test · manual

## Comments
