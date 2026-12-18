# 01: Spike: ein deklaratives Werkzeug hinter Minimaps Gateway

**What to build:** Ein Tag Spike, Wegwerf-Code: Ein deklaratives Werkzeug mit angegebenen Rechten läuft über einen stdio-MCP-Server von Minimap nach dem Studio-Muster. Lässt es sich von einer `--bg`-Session und einer nativen Session nutzen, ohne die Konfiguration von Claude Code zu ändern, und verweigert das Gateway einen Aufruf, für den der Aufrufer kein Recht hat?

**Type:** research

**Status:** needs-triage

[Spec](../spec.md) · `src/main/adapters/studio-tool/host.ts` · Story-Vorschlag STORY-04 und Experimente EXP-11, EXP-12 der Recherche ITER-01

## Abnahmekriterien

- [ ] Beide Session-Arten erreichen das Werkzeug nur über Argumente beim Start (`--mcp-config`, `--allowedTools`). Weder Projekt- noch Nutzerkonfiguration von Claude Code ändern sich.
  - Prüfung: critical · Vergleich der Konfigurationsdateien vor und nach dem Lauf · manual
- [ ] Ein Aufruf ohne das passende Recht des Aufrufers wird im Hauptprozess mit einem Grund aus geschlossener Menge abgelehnt. Das wirksame Recht ist die Schnittmenge aus Werkzeug und Aufrufer.
  - Prüfung: critical · Ablehnung im Protokoll mit Grund · manual
- [ ] Das Ergebnis steht in der Spec, mit Aufwandsschätzung für eine echte Umsetzung und den Grenzen bei Codex.
  - Prüfung: standard · Abschnitt in der Spec · manual

## Comments
