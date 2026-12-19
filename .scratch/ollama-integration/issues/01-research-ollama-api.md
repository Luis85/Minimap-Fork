# 01: Research: Ollama-API für Verfügbarkeit, Modelle, Werkzeugaufrufe und Abbruch

**What to build:** Belastbare Fakten zur HTTP-API von Ollama sammeln, damit der Adapter und die eigene Agentenschleife ohne Raten gebaut werden können.

**Type:** research

**Status:** ready-for-agent

## Fragestellungen

1. **Verfügbarkeit ohne Modellanfrage:** Wie unterscheidet man „nicht installiert“, „installiert, Server läuft nicht“ und „bereit“ (`/api/version`, Programmdatei, Port) auf macOS, Windows und Linux? Welche Mindestversion braucht die Schleife?
2. **Modelle und Fähigkeiten:** Format von `/api/tags` und `/api/show`; wie erkennt man Werkzeugunterstützung, `thinking` und Kontextlänge je Modell verlässlich?
3. **Chat mit Werkzeugen:** Exaktes Stream-Format von `/api/chat` mit `tools` (Teilstücke, `tool_calls`, Abschluss, Token-Zahlen `prompt_eval_count`/`eval_count`), Verhalten bei mehreren Aufrufen in einer Antwort und bei ungültigem JSON in Argumenten.
4. **Abbruch und Fehler:** Was passiert beim Schließen der Verbindung mitten im Stream, bei entladenem Modell, Speichermangel, unbekanntem Modell, Kontextüberlauf? Welche Fehler sind als geschlossene Gründe abbildbar?
5. **Host und Sicherheit:** `OLLAMA_HOST`, entfernte Hosts, fehlende Authentifizierung der API; was heißt das für den Datenweg und die Anzeige „lokal“?
6. **Vorhandene Schleifen als Referenz:** Wie lösen quelloffene Agenten gegen Ollama Werkzeugschema, Freigaben und Verdichtung? Nur als Befund, nicht zum Einbetten (ADR 0029).

## Abnahmekriterien

- [ ] Alle Fragestellungen sind mit echten Läufen gegen eine benannte Ollama-Version und der offiziellen Dokumentation beantwortet.
- [ ] Die Ergebnisse stehen mit Beispielausgaben unter `.scratch/ollama-integration/research/ollama-api.md`; bereinigte Aufzeichnungen für Tests sind als Vorschlag für `fixtures/ollama/` benannt.
- [ ] Plattformunterschiede und Risiken sind benannt.

## Comments

- 2026-12-19: Erste Läufe gegen Ollama 0.40.24 unter Linux, Befunde in `research/ollama-api.md`. Fragen 1 bis 4 für Linux beantwortet; offen sind macOS, Windows, Frage 5 (Host), Frage 6 (Referenzschleifen), mehrere Werkzeugaufrufe und Kontextüberlauf.
