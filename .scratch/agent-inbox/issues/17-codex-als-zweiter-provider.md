---
stage: verify
---

# 17: Codex als zweiter Provider (P1)

**What to build:** Ein zweiter Runtime-Adapter für Codex nach demselben Vertrag, mit eigener Anmeldung und sichtbaren Unterschieden.

**Type:** task

**Blocked by:** 09, 18

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q6, D05, MI-16.

## Abnahmekriterien

- [x] Codex ist ein Provider hinter dem Port aus 18 mit der Fähigkeit *Turns*; Anmeldung über `codex login` bzw. den ChatGPT-Plan, nie API-Key; umgesetzt über den vorhandenen App Server statt `@tanstack/ai-codex` (Begründung unter Comments, Q34).
  - Beleg: test · `agent-turns.test.ts`: Thread, Entscheidung, Rechte, Abbruch, Fristen, Fehler; ein API-Schlüssel oder Bedrock gilt als abgemeldet, dann beginnt kein Thread · a5ad7c205
  - Beleg: test · `codex-recording.test.ts`: Programm, Argumente und Umgebung je Profil, ohne geerbten API-Schlüssel · a5ad7c205
- [x] Dieselben Routing- und Recovery-Vertragstests laufen mit Codex (MI-16).
  - Beleg: test · `provider-contract.test.ts`: zwölf Abläufe je Anbieter über die echten Adapter, darunter Fortsetzen, verlorene Session, Bündel, beschäftigter Empfänger, Abbruch, Rückfrage, Kontosperre und Neustart · 541946898
  - Beleg: test · `delivery-crash.test.ts`: Prozess-Kill an 29 Grenzen je Anbieter (Profile in Version 1) · 541946898
  - Beleg: test · `dispatch-bundles.test.ts`: Anspruch, Antwort und Neustart im gemeinsamen Protokoll (Version 2) je Anbieter · 9931df2c1
- [x] Anmeldung nur über Codex selbst; Unterschiede in Fähigkeiten und Fehlern sind im Profil und in den Zustelldetails sichtbar.
  - Beleg: test · `InboxCodex.test.ts`: „Nur im Ordner“, „Codex-Regeln gelten“, „Sperren ohne Rückfrage“ im Profil und in den Zustelldetails, dazu der Grund „Session belegt“ · 1cdfcd1ff
- [x] Vor der Nutzerprobe gebaut; Claude Code bleibt die Vorgabe (ersetzt „Erst nach der Nutzerprobe“, Entscheidung vom 2026-12-24, Q6).
  - Beleg: test · `InboxCodex.test.ts`: Ein neues Profil ist mit Claude Code vorbelegt · 1cdfcd1ff

## Comments
- 2026-12-24 (Entscheidung, Nutzer): Codex wird jetzt gebaut, vor der Nutzerprobe; Q6 ist damit geändert. Claude bleibt die Vorgabe. Das Kriterium „Erst nach der Nutzerprobe“ entfällt.
- 2026-12-24 · Gemessen mit `codex` 0.175.0 unter Windows x64, eigenes leeres `CODEX_HOME`, örtlicher Ersatz für das Modell, kein echtes Konto:
  - **Freigaberegeln heben die Sandbox auf.** Eine `prefix_rule` mit `allow` in `<CODEX_HOME>/rules/` ließ `mkdir` auch in `read-only` schreiben, mit `on-request`, `never` und `untrusted`. Der App Server hat keinen Schalter dagegen (nur `codex exec --ignore-rules`). Dasselbe gilt für `.codex/rules/` im Projekt, sobald der Ordner als vertraut gilt.
  - **`thread/start` mit `workspace-write` trägt den Ordner als vertraut in `config.toml` ein.** Mit `-c projects={'<Ordner>'={trust_level="untrusted"}}` blieb die Datei unverändert, und Regeln, Einstellungen und MCP-Server des Projekts blieben aus. Der Ordner braucht die Schreibung, die Codex ablegt (Windows: klein), und jeder Elternordner einen eigenen Eintrag. `config/read` mit `includeLayers` nennt zu jeder ausgeschalteten Projektschicht `disabledReason`.
  - MCP-Server des Nutzers: `-c mcp_servers={}` entfernt sie nicht; `config.mcp_servers.<name>.enabled=false` in `thread/start` verhindert ihren Start.
  - Ohne `-c windows.sandbox` wird aus `workspace-write` still `readOnly`; die Antwort von `thread/start` zeigt es.
  - Ein abgelehnter Schreibversuch in der Sandbox fragt nicht nach. Eine Rückfrage kommt nur, wenn das Modell sie verlangt oder `apply_patch` die Grenze verletzt. Nach `decline` läuft der Turn normal zu Ende.
- 2026-12-24 · `@tanstack/ai-codex` bleibt draußen: Es startet `codex exec` und wäre neben dem App Server ein zweiter Weg zu Codex, umgeht den Aufrufkatalog (ADR 0045), braucht ein weiteres Sandbox-Paket (rund 2,7 MB) und schreibt Laufdateien in den Arbeitsordner ([Spike 03](../research/agent-inbox/spike-03.md)).
- 2026-12-24 · Weitere Messungen: Codex sperrt einen Thread selbst; ein zweiter Prozess bekommt „already has an active writer“ (Grund „Session belegt“). `turn/interrupt` beendet einen Turn in rund 0,3 s. Der Adapter gegen das echte Programm: ohne Anmeldung `signed-out`. Mit einer im Test ersetzten Antwort auf `account/read` öffnete `thread/start` mit „bearbeiten“ den Thread, auch mit dem Server der Inbox; Sandbox und Freigaben kamen wie verlangt zurück, `config.toml` blieb unverändert. `turn/start` ging nicht hinaus.
- 2026-12-24 · Gefunden beim Wiederanlauf mit Codex: Nach einem Absturz zwischen Weitergabe und Abschluss blieb der Auftrag unklar, weil im Journal noch die reservierte Session stand, in der Nachricht aber die von Codex vergebene. Die Session steht jetzt im Journal, sobald der Anbieter sie nennt; das gilt auch für Gemini.
- 2026-12-24 · Entscheidungen ohne Rückfrage, für das Review:
  - **Offen für den Nutzer:** Die Freigaberegeln aus `~/.codex/rules/` gelten in Turns der Inbox auch bei „nur lesen“: Ein dort erlaubter Befehl läuft ohne Sandbox. Minimap kann sie über den App Server nicht abschalten und zeigt „Codex-Regeln gelten“. Die Alternative wäre, Codex mit eigenem `CODEX_HOME` und eigener Anmeldung zu führen.
  - „eigene Einstellungen“ (`full`) heißt bei Codex Schreiben im Ordner ohne Netz, wie „bearbeiten“; die Sandbox fällt nie weg.
  - Hooks, Apps, Plugins, Websuche und eigene MCP-Server des Nutzers bleiben in Turns der Inbox aus.
  - Eine belegte Session endet als „fehlgeschlagen“ und wird nicht von selbst wiederholt.
  - Die Modelle im Profil kommen aus dem Angebot des Codex-Chats, nicht aus der Anmeldung der CLI, mit der die Turns laufen; ohne Antwort bleiben „Standard“ und das gespeicherte Modell. Was das Konto der CLI nicht kennt, lehnt erst der Turn ab.
  - Eine Anmeldung der CLI mit API-Schlüssel sieht in der Kontenliste angemeldet aus; der Turn endet mit „abgemeldet“.
  - Keine neue E2E-Journey: Neu ist nur ein Eintrag in der Anbieterwahl; Zustellung und Wiederanlauf prüfen die Tests darunter mit dem echten Adapter.
- 2026-12-24 · Offen, braucht ein echtes Konto: Antwort nach `outputSchema` mit einem echten Modell, Form von 401 und Limit, Modelle und Aufwand, die Werkzeuge der Inbox in Version 2 (Start mit `env_vars`, keine Rückfrage je Werkzeug), Sandbox unter macOS und Linux.
