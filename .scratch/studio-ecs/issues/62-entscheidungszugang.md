# 62: Entscheidungen über denselben Katalog erklären

**What to build:** Veröffentliche eine lesende Operation für Definition, Probe und Erklärung über den Operationskatalog. Keine separate Regellogik für CLI, MCP oder Plugins.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 33, 34, 35, 51, 60

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Alle vier Zugänge liefern für dasselbe Beispiel dieselbe Regel-ID und Spur.
  - Prüfung: critical · Studio, Host, CLI und MCP liefern dieselbe fachliche Antwort · manual
- [ ] Unzulässiges Projekt, fehlende Leserechte und unbekannte Fassung liefern dieselben geschlossenen Ablehnungsgründe.
  - Prüfung: critical · Fremdes Projekt und fehlendes Leserecht geben keine Daten preis · manual
- [ ] Die Erklärung bleibt frei von Schreibrechten. Ein erneuter Aufruf startet keine Ausführung.
  - Prüfung: review · Die Probe löst weder Aktivierung noch Folgeauftrag aus · manual

## Comments

22.12.2026 · Die Vorgänger im Plan müssen vor der automatischen Abholung abgenommen sein.
