# 05: Werkzeugregister und eigene Werkzeuge

**What to build:** Ein Werkzeugregister für die eigene Schleife mit geschlossener Menge von Quellen und die Werkzeuge `read_file`, `list_dir`, `search`, `edit_file` und `write_file`, unabhängig von Ollama.

**Type:** task

**Status:** ready-for-agent

[Spec](../spec.md) · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

## Abnahmekriterien

- [ ] Das Register nimmt Werkzeuge aus einer geschlossenen Menge von Quellen (eigene, Minimap-MCP, später fremde MCP-Server) und kennzeichnet je Werkzeug, ob es eine Freigabe braucht (G8, G13).
- [ ] Die Werkzeuge haben die Formen aus G14; Fehler sind geschlossene Gründe, die als Text ans Modell gehen.
- [ ] Jeder Pfad wird vor dem Aufruf aufgelöst; außerhalb des Arbeitsordners, auch über Symlinks, wird abgewiesen (G4).
- [ ] Schreiben geht über eine temporäre Datei und ist nie halb fertig (G16); `edit_file` und `write_file` liefern den Diff für die Freigabe.
- [ ] Unit-Tests decken Grenzen, Symlinks, mehrdeutiges `old`, vorhandene Datei bei `write_file` und Kürzung der Ausgaben ab.

## Comments
