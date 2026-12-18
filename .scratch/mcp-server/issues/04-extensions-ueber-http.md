# 04: Server „extensions“ über HTTP mit `X-Minimap-Folder`

**What to build:** Der Werkzeugsatz „extensions“ aus erweiterungen/17 ist am Endpunkt unter `/mcp/extensions` erreichbar; der Ordner kommt aus dem Header `X-Minimap-Folder` und muss als Umgebung offen sein.

**Type:** task

**Blocked by:** 03, erweiterungen/17

**Status:** ready-for-agent — Bau erst nach dem Merge von PR #49 (Q8)

Plan: [spec.md](../spec.md), Q1, Q2, Q6, Q18. Werkzeuge und Grenzen: erweiterungen Q35, Q36, `docs/erweiterungs-api.md` (Branch von PR #49).

## Abnahmekriterien

- [ ] `/mcp/extensions` bietet dieselben Werkzeuge mit denselben Schemas und Gründen wie der stdio-Server (`scaffold_extension`, `validate_manifest`, `build_extension`, `reload_extension`, `extension_status`, `describe_api`, `list_events`); beide Wege teilen eine Beschreibung der Werkzeuge, keine Kopie.
  - Prüfung: standard · Unit-Test vergleicht die Werkzeugliste beider Wege · manual
- [ ] Der Ordner kommt aus `X-Minimap-Folder`. Fehlt der Header, antwortet jedes Werkzeug mit `folder-missing`; ist der Ordner (nach Auflösen von Links, Groß- und Kleinschreibung je System) keine offene Umgebung, mit `folder-not-open`. In beiden Fällen wird nichts geschrieben.
  - Prüfung: critical · Unit-Tests für fehlend, nicht offen, Pfad mit `..`, Link auf einen offenen Ordner; Test prüft, dass kein Schreibzugriff geschah · manual
- [ ] Geschrieben wird nur in den Ordner der einen Erweiterung mit den Gurten aus erweiterungen Q6 und Q36, wie über stdio.
  - Prüfung: critical · Bestehende Grenztests laufen auch über den HTTP-Weg · manual
- [ ] Ist der Server in den Einstellungen aus, antwortet `/mcp/extensions` mit 404 (`server-disabled`); offene Verbindungen dieses Servers werden beim Abschalten getrennt.
  - Prüfung: standard · Unit-Test: Abschalten trennt und weist neue Anfragen ab · manual
- [ ] Sessions, die Minimap startet, bekommen „extensions“ weiter nur über stdio per `--mcp-config` (Q6); der stdio-Weg und sein Grund `app-not-running` bleiben unverändert.
  - Prüfung: standard · Bestehende Tests von erweiterungen/17 bleiben grün · manual
- [ ] E2E-Eigenschaft: Ein MCP-Client über HTTP mit Token und Ordner-Header ruft `extension_status` im offenen Ordner auf und bekommt den Zustand; mit einem nicht offenen Ordner `folder-not-open`.
  - Prüfung: review · E2E nach `docs/e2e-teststrategie.md` · manual

## Comments
