---
stage: build
---

# 05: Aufgaben, Variablen und Modellprüfung

**What to build:** Valibot prüft Startfelder, Ein- und Ausgaben, Vorlagen, Abhängigkeiten und begrenzte Bedingungen ohne freie Codeauswertung.

**Type:** task

**Blocked by:** 01

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q09–12, Q22, Q26–32, Q41–46, Q74–75 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Valibot prüft Startfelder, Ein- und Ausgaben, Vorlagen, Abhängigkeiten und begrenzte Bedingungen ohne freie Codeauswertung.
- [ ] Fehlende Start- oder Endereignisse, unerreichbare Aufgaben, offene Pfade, ungültige Verweise, Zyklen in Aufgabenlisten und fehlende Abschlussregeln liefern elementbezogene Befunde.
- [ ] Unvollständige Entwürfe bleiben speicherbar. Fehler sperren Veröffentlichung und produktiven Start, Hinweise allein nicht.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 8a4d10856 · gebaut in Welle 2, Prüfung am Ende.
