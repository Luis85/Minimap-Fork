---
stage: build
---

# 24: Freigegebene Prüfungen vor der Abnahme starten

**What to build:** Hintergrundprüfungen für den vereinbarten Plan koordinieren und ihren Stand auf der Prüfseite sichtbar halten.

Plan: [Prüfen und Abnehmen](../spec.md), Q40, Q41, Q48, Q63. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 10

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Vereinbarte und freigegebene Prüfungen laufen vor der menschlichen Abnahme im Hintergrund. Laufende und ausstehende Ergebnisse sind sichtbar. Eine fehlende Freigabe wird nicht umgangen (Q48).
- [ ] Beim Eintritt in die Prüfspalte pro Fassung und Plan nur einmal automatisch ausführen. Abgelaufene oder entzogene Freigaben sperren den Start. Keine neue Shell-Ausführung aus Tickettext.
- [ ] Während der Ausführung die Abnahme sperren. Nur zum aktuellen Stand gehörende Resultate zählen. Automatische Prüfungen lösen keine zusätzliche Review-Session aus.
- [ ] Tests mit Fake-Workflow und kontrollierter Uhr für Neustart, parallele Meldungen, Widerruf, Abbruch und verspätete Ergebnisse.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · cdef8575b · gebaut in Welle 8, Prüfung am Ende.
