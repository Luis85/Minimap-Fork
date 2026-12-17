# 01: Interaktionen und Ereignisse modellieren

**What to build:** Modelliere die Zustandsübergänge und v1-Schemas als reine Funktionen in shared. Nutze eine injizierte Uhr und deterministische IDs für die Tests.

**Type:** task

**Blocked by:**

**Status:** ready-for-agent

Plan: [Q9, Q22–27, Q37, Q81](../specs/entscheidungen.md) · [Auftrag 01](../specs/uebergabe.md#auftrag-01) · [MCP und SDK](../specs/vertrag.md) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

Testgrenze: Keine IO. Versionen und IDs sind Testdaten. Kein globaler Zeitgeber.

## Abnahmekriterien

- [ ] Valibot prüft v1-Umschläge, begrenzte Antwortschemata, stabile IDs und geschlossene Gründe.
- [ ] Tests mit kontrollierter Uhr trennen wait-Frist, optionalen Ablauf und unbegrenzte Fragen. Zwei offene Fragen derselben Session bleiben unabhängig.
- [ ] Wiederholung, konkurrierende Version und Korrektur ergeben eindeutige Ereignisse. Eigene Antwort bleibt außerhalb des Auswahlschemas.
- [ ] Der Vertrag unterscheidet decision, quiz und report unabhängig von Wartemodus und Darstellung. Frühere Auswahlfragen funktionieren weiterhin. Unbekannte Zwecke werden abgelehnt.

## Comments

- 2026-12-17: Vom Nutzer zur Umsetzung freigegeben (implement-feature, Lauf bis zur manuellen Prüfung 05). Branch feature/agent-driven-interactions, Ziel: PR-Branch codex/agent-driven-interactions.
