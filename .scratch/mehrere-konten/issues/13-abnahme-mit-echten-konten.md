# 13: Abnahme mit echten Konten

**What to build:** Der Nutzer prüft im gebauten Paket mit drei Claude-Konten, Codex und Ollama unter Windows und macOS, ob Verwaltung, Wahl und Limits so wirken wie entworfen.

**Type:** review

**Blocked by:** 03, 06, 07, 08, 10, 14

**Status:** ready-for-human

**Plan:** [Entwurf](../specs/konten.md) Q1 bis Q19 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Drei Claude-Konten lassen sich hinzufügen, anmelden und gleichzeitig in Sessions desselben Ordners nutzen. Jede Session zeigt ihr Konto.
  - Prüfung: critical · Abnahme unter Windows x64 und macOS · manual
- [ ] Eine Session aus einem fremden Terminal mit eigenem `CLAUDE_CONFIG_DIR` erscheint mit ihrem Konto.
  - Prüfung: critical · Abnahme · manual
- [ ] Ein `ANTHROPIC_API_KEY` in der Shell verhindert den Start im Terminal und im Hintergrund mit dem Grund „anderer Zugang“.
  - Prüfung: critical · Abnahme · manual
- [ ] Am Limit wechselt Minimap nie das Konto, und der Autopilot wartet.
  - Prüfung: critical · Abnahme oder synthetisches Limit · manual
- [ ] Belege enthalten keine Kontokennung, E-Mail, privaten Pfade oder Tokens.
  - Prüfung: critical · Sichtung der Belege · manual

## Comments

2026-12-20: Abnahme mit echten Konten durch den Nutzer.
