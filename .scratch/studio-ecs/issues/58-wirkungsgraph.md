# 58: Betroffene Regeln und Nachweise bestimmen

**What to build:** Baue einen rückwärts lesbaren Index der typisierten Verweise aus Regel, fachlicher Verwendung, Anforderung und Test. Verwende den bestehenden Produktgraphen.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 03, 53, 54

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Eine Abstandsänderung findet die Zielzuordnung und ihre abhängigen Tests genau einmal. Unabhängige Workflows bleiben unberührt.
  - Prüfung: critical · Eine geteilte Verwendung führt genau einmal zum abhängigen Test · manual
- [ ] Ein fehlender oder mehrdeutiger Verweis wird als Lücke geführt. Ein Zyklus terminiert.
  - Prüfung: critical · Ein Rückverweis beendet die Suche ohne Endlosschleife · manual
- [ ] Projekt- und Rechtefilter greifen vor Suche und Zählung. Der inkrementelle Index stimmt mit einem Neuaufbau überein.
  - Prüfung: review · Neuaufbau und Teilaktualisierung enthalten dieselben freigegebenen IDs · manual

## Comments

22.12.2026 · Die Vorgänger im Plan müssen vor der automatischen Abholung abgenommen sein.
