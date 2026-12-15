---
stage: build
---

# 13: Gültigkeit je Beleg bestimmen

**What to build:** Unveränderte Grundlagen erlauben die Weiterverwendung früherer Prüfungen. Bei unklarer Abhängigkeit bleibt die bisherige Veraltungsregel wirksam (Q46).

Plan: [Prüfen und Abnehmen](../spec.md), Q12, Q33, Q46. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 27, 15

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Nach einem neuen Commit oder bei offenen Änderungen wird jeder Beleg getrennt beurteilt. Nur zuverlässig unveränderte Grundlagen erlauben die Übernahme.
- [ ] Bei betroffenen oder unklaren Abhängigkeiten wird der Beleg nach Q12 als veraltet ausgewiesen. Fehlende Quellen bleiben erkennbar.
- [ ] Ein übernommener Beleg behält Herkunft, Ergebnis und ursprünglichen Prüfstand. Eine frühere Erfolgsmeldung wird durch Übernahme nicht aufgewertet.
- [ ] Tests vergleichen eine nachweislich unabhängige Änderung mit einer betroffenen und einer unklaren Abhängigkeit.
- [ ] Nur mit vollständig bekannter Menge relevanter Eingaben einschließlich Prüfumgebung und identischen Fingerabdrücken darf ein Ergebnis übernommen werden. Ohne belegte Vollständigkeit bleibt es veraltet. Kein Rückschluss aus Dateinamen oder dem Urteil des Agenten.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · a02d89eba · gebaut in Welle 3, Prüfung am Ende.
