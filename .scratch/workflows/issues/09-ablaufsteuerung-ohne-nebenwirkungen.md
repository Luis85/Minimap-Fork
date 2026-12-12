---
stage: build
---

# 09: Ablaufsteuerung ohne Nebenwirkungen

**What to build:** Ein deterministischer Zustandsübergang liefert Folgeaufträge für Aufgaben, exklusive Entscheidungen, parallele Verzweigungen, Zusammenführung und Teilprozesse.

**Type:** task

**Blocked by:** 01, 05

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q07, Q11–15, Q41–45, Q74–78 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Ein deterministischer Zustandsübergang liefert Folgeaufträge für Aufgaben, exklusive Entscheidungen, parallele Verzweigungen, Zusammenführung und Teilprozesse.
- [ ] Bedingte Schleifen, Listen mit Abhängigkeiten und Grenzen sowie angeheftete Fehler- und Zeitereignisse sind durch Testfälle abgedeckt.
- [ ] Rückfrage, Abbruch, Fehler, Ablehnung und doppelte Antworten führen nicht zu falschem Erfolg oder Doppelstart. Revision entwertet überholte Ergebnisse.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · dedaa43a1 · gebaut in Welle 3, Prüfung am Ende.
