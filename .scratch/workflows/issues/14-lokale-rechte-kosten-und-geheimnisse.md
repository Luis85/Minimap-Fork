---
stage: build
---

# 14: Lokale Rechte, Kosten und Geheimnisse

**What to build:** Vor jedem Effekt werden lokale Freigabe, Profil, Umgebung, Ziel und Fassungsstand neu geprüft. Import und Öffnen erteilen keine Rechte.

**Type:** task

**Blocked by:** 07, 12

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q14, Q27, Q35, Q55, Q66–68, Q71 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Vor jedem Effekt werden lokale Freigabe, Profil, Umgebung, Ziel und Fassungsstand neu geprüft. Import und Öffnen erteilen keine Rechte.
- [ ] Der Start zeigt betroffene Aufgaben je Recht ohne Vorwahl. Widerruf, Budgetüberschreitung und Änderungen halten den betroffenen Schritt mit Grund an.
- [ ] Sichere lokale Geheimnisreferenzen verlassen den Speicher nur für zugelassene Aktionen. Protokoll, Export und Vorschau bleiben frei von Geheimnissen. Schätzung und Messwert sind getrennt.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 0de398d70, 6aea74420 · gebaut in Welle 5, Prüfung am Ende.
