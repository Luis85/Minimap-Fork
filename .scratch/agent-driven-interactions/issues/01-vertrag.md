# 01: Interaktionen und Ereignisse modellieren

**What to build:** Interaktionen und Ereignisse modellieren und das Ergebnis für Phase 1 (Fundament) nachweisen.

**Type:** task

**Blocked by:**

**Status:** needs-triage

Grundlage: [Q4, Q9–10, Q23–27, Q37](../specs/entscheidungen.md) · [Plan und Qualitätskriterien](../specs/umsetzung.md) · [Vertrag](../specs/vertrag.md)

[Fachregeln zur Leselast](../specs/fuehrung.md)

## Abnahmekriterien

- [ ] Valibot prüft v1-Umschläge, begrenzte Antwortschemata, stabile IDs und geschlossene Gründe.
- [ ] Tests mit kontrollierter Uhr trennen wait-Frist, optionalen Ablauf und unbegrenzte Fragen. Zwei offene Fragen derselben Session bleiben unabhängig.
- [ ] Wiederholung, konkurrierende Version und Korrektur ergeben eindeutige Ereignisse. Eigene Antwort bleibt außerhalb des Auswahlschemas.
- [ ] Der Vertrag unterscheidet decision, quiz und report unabhängig von Wartemodus und Darstellung. Frühere Auswahlfragen funktionieren weiterhin. Unbekannte Zwecke werden abgelehnt.

## Comments
