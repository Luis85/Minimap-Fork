---
stage: build
---

# 16: Prüfplan je Kriterium festlegen

**What to build:** Vorschläge, Prüftiefe und erwartetes Ergebnis getrennt von tatsächlichen Belegen im Ticket bearbeiten und lesen.

Plan: [Prüfen und Abnehmen](../spec.md), Q34, Q40, Q41. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Beim Grilling und Anlegen des Tickets schlägt der Agent pro Kriterium eine Prüfung mit erwartetem Ergebnis vor. Der Plan bleibt vom späteren Ergebnis unterscheidbar (Q34).
- [ ] Bei der Planung schlägt die Session passend zum Risiko Prüfungen vor. Der Nutzer kann den Umfang ändern. Kritische Funktionen können eine unabhängige Review und menschliche Bestätigung erfordern (Q40).
- [ ] In den Planungs- und Einrichtungsvorlagen beider Sprachen je Kriterium eine eigene eingerückte Zeile „Prüfung: <Art> · <Erwartung> · <Referenz>“ dokumentieren. Referenzen verweisen auf Workflow, Studio oder manuelle Prüfung, ohne ausführbaren Freitext zu übernehmen.
- [ ] Editor und Parser erhalten den Plan beim Abhaken. Tests für ungültige Zeilen, fehlende Referenzen und Änderung der Prüftiefe zeigen, dass der Plan keine Nachweise erzeugt und keine Berechtigungen erweitert.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · c98fd9bff · gebaut in Welle 2, Prüfung am Ende.
