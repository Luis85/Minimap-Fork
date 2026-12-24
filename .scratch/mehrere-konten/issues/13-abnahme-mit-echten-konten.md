# 13: Abnahme mit echten Konten

**What to build:** Der Nutzer prüft im gebauten Paket mit drei Claude-Konten, Codex und Ollama unter Windows und macOS, ob Verwaltung, Wahl und Limits so wirken wie entworfen.

**Type:** review

**Blocked by:** 03, 06, 07, 08, 10, 11, 14, 15

**Status:** ready-for-human

**Plan:** [Entwurf](../specs/konten.md) Q1 bis Q19 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Drei Claude-Konten und ein Codex-Konto lassen sich einmal hinterlegen und danach ohne Um- oder Abmelden gleichzeitig in Sessions desselben Ordners nutzen, als Chat und im Terminal. Jede Claude-Session zeigt ihr Konto (D15).
  - Prüfung: critical · Abnahme unter Windows x64 und macOS · manual
- [ ] Eine Session aus einem fremden Terminal mit eigenem `CLAUDE_CONFIG_DIR` erscheint mit ihrem Konto.
  - Prüfung: critical · Abnahme · manual
- [ ] Ein Konto mit API-Zugang startet wie ein Konto mit Abo (D14).
  - Prüfung: critical · Abnahme · manual
- [ ] Am Limit wechselt Minimap nie das Konto, und der Autopilot wartet.
  - Prüfung: critical · Abnahme oder synthetisches Limit · manual
- [ ] Belege enthalten keine Kontokennung, E-Mail, privaten Pfade oder Tokens.
  - Prüfung: critical · Sichtung der Belege · manual

## Comments

2026-12-20: Abnahme mit echten Konten durch den Nutzer.

2026-12-24: Dazu von Hand, weil Tests es nur nachbauen: Anmelden im Browser mit eingefügtem Code, in den Einstellungen und im Startdialog; Schlüsselbund je Ordner unter macOS; Codex-Terminal je System (Liste in [15](15-codex-terminal-auf-allen-systemen.md)); ein echtes Limit im Chat, dabei die Transkriptzeile für [17](17-limit-im-terminal.md) anonymisiert aufheben.
