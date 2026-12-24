# 17: Codex als zweiter Provider (P1)

**What to build:** Ein zweiter Runtime-Adapter für Codex nach demselben Vertrag, mit eigener Anmeldung und sichtbaren Unterschieden.

**Type:** task

**Blocked by:** 09, 18

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q6, D05, MI-16.

## Abnahmekriterien

- [ ] Codex ist ein Provider hinter dem Port aus 18 mit der Fähigkeit *Turns*; Anmeldung über `codex login` bzw. den ChatGPT-Plan, nie API-Key; umgesetzt mit `@tanstack/ai-codex`, wenn der Spike 03 ihn zulässt (Q34).
- [ ] Dieselben Routing- und Recovery-Vertragstests laufen mit Codex (MI-16).
- [ ] Anmeldung nur über Codex selbst; Unterschiede in Fähigkeiten und Fehlern sind im Profil und in den Zustelldetails sichtbar.
- [ ] Erst nach der Nutzerprobe (`release/07`) begonnen (Q6).

## Comments
- 2026-12-24 (Entscheidung, Nutzer): Codex wird jetzt gebaut, vor der Nutzerprobe; Q6 ist damit geändert. Claude bleibt die Vorgabe. Das Kriterium „Erst nach der Nutzerprobe“ entfällt.
- 2026-12-24 · Gemessen mit `codex` 0.175.0 unter Windows x64, eigenes leeres `CODEX_HOME`, örtlicher Ersatz für das Modell, kein echtes Konto:
  - **Freigaberegeln heben die Sandbox auf.** Eine `prefix_rule` mit `allow` in `<CODEX_HOME>/rules/` ließ `mkdir` auch in `read-only` schreiben, mit `on-request`, `never` und `untrusted`. Der App Server hat keinen Schalter dagegen (nur `codex exec --ignore-rules`). Dasselbe gilt für `.codex/rules/` im Projekt, sobald der Ordner als vertraut gilt.
  - **`thread/start` mit `workspace-write` trägt den Ordner als vertraut in `config.toml` ein.** Mit `-c projects={'<Ordner>'={trust_level="untrusted"}}` blieb die Datei unverändert, und Regeln, Einstellungen und MCP-Server des Projekts blieben aus. Der Ordner braucht die Schreibung, die Codex ablegt (Windows: klein), und jeder Elternordner einen eigenen Eintrag. `config/read` mit `includeLayers` nennt zu jeder ausgeschalteten Projektschicht `disabledReason`.
  - MCP-Server des Nutzers: `-c mcp_servers={}` entfernt sie nicht; `config.mcp_servers.<name>.enabled=false` in `thread/start` verhindert ihren Start.
  - Ohne `-c windows.sandbox` wird aus `workspace-write` still `readOnly`; die Antwort von `thread/start` zeigt es.
  - Ein abgelehnter Schreibversuch in der Sandbox fragt nicht nach. Eine Rückfrage kommt nur, wenn das Modell sie verlangt oder `apply_patch` die Grenze verletzt. Nach `decline` läuft der Turn normal zu Ende.
- 2026-12-24 · `@tanstack/ai-codex` bleibt draußen: Es startet `codex exec` und wäre neben dem App Server ein zweiter Weg zu Codex, umgeht den Aufrufkatalog (ADR 0045), braucht ein weiteres Sandbox-Paket (rund 2,7 MB) und schreibt Laufdateien in den Arbeitsordner ([Spike 03](../research/agent-inbox/spike-03.md)).
