# 11: Codex-Zugänge in der Kontenliste

**What to build:** Die Kontenliste zeigt Codex mit seinen beiden heutigen Zugängen, der CLI-Anmeldung und der Chat-Anmeldung von Minimap, je mit Kontozustand und Kontingent.

**Type:** task

**Blocked by:** 06

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q12 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Codex erscheint als ein Anbieter mit zwei Zugängen, beide mit Kontozustand als Wort und Kontingentfenstern (Q12).
  - Prüfung: standard · Komponententest · studio
- [ ] Gehören beide Zugänge zum selben Konto, ist das zu sehen, ohne E-Mail oder Kennung zu zeigen.
  - Prüfung: review · Test mit gleicher und verschiedener Kennung · manual
- [ ] Es entstehen kein neues Codex-Konto und keine neue Anmeldung.
  - Prüfung: standard · Review · manual

## Comments

2026-12-20: Übergabe an den Autopilot.
