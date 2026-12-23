# 11: Codex: eine Anmeldung für Chat, Terminal und Kontingent

**What to build:** Der Codex-Chat nutzt die Anmeldung der Codex-CLI, Minimap legt keine Codex-Tokens mehr ab, und die Kontenliste zeigt Codex als ein Konto.

**Type:** task

**Blocked by:** 06, 09

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q12, C1, C4, D17 · [Clickdummy](../prototype/kontenliste/README.md) · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Chat und Kontingent von Codex laufen mit der Anmeldung in `~/.codex` (oder `CODEX_HOME` der Umgebung). Minimap liest und speichert keine Codex-Tokens.
  - Prüfung: critical · Test des Startwegs, Review · manual
- [ ] Bisher abgelegte Codex-Tokens entfernt Minimap aus den App-Daten, erst wenn der neue Weg gilt.
  - Prüfung: review · Test mit altem Stand · manual
- [ ] Bestehende Codex-Chats bleiben lesbar. Lässt sich einer nicht fortsetzen, nennt Minimap den Grund.
  - Prüfung: review · Test mit altem Stand · manual
- [ ] Einstellungen, MCP-Server und Regeln aus `~/.codex` erweitern die Rechte des Chats nicht gegenüber heute.
  - Prüfung: critical · Test der Startargumente, Review · manual
- [ ] Codex erscheint in der Kontenliste als ein Konto mit Kontozustand als Wort und Kontingentfenstern, ohne E-Mail oder Kennung. Anmelden und Abmelden laufen im Terminal über den Befehl der CLI und stehen nur dort (C1).
  - Prüfung: standard · Komponententest · studio

## Comments

2026-12-20: Übergabe an den Autopilot.

2026-12-23: Neu gefasst (D17): eine Anmeldung statt zweier Zugänge. Vorher sollte die Kontenliste beide nur anzeigen.
