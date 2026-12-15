---
stage: build
---

# 11: Zuverlässigkeit von Nachweisen lokal auswerten

**What to build:** Eine optionale lokale Auswertung unterstützt den Rückblick und die Planung weiterer Prüfungen (Q8, Q42).

Plan: [Prüfen und Abnehmen](../spec.md), Q8, Q42. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 09, 10, 05

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Auswertung lässt sich ausschalten. Ohne aktivierte Auswertung werden dafür keine Ereignisse gesammelt. Die Daten bleiben lokal.
- [ ] Spätere Beanstandungen, zusätzliche Funde der unabhängigen Review, manuelle Wiederholungen und wieder geöffnete Tickets sind unterscheidbar.
- [ ] Ein erneut geöffnetes Ticket zählt nicht automatisch als falscher Nachweis. Die Beobachtungen bleiben nachvollziehbar und ergeben keine pauschale Agentenbewertung.
- [ ] Prüfempfehlungen dürfen die lokalen Erfahrungen berücksichtigen. Sie lockern vereinbarte Anforderungen niemals automatisch.
- [ ] Vorgabe aus. Nur lokale Ereignisart, Zeit und pseudonyme Zuordnung speichern. Kein Code, Chattext oder Anhang und kein Netzwerkaufruf. Ausschalten beendet die Erfassung sofort.
- [ ] Mit kontrollierter Uhr die vier Ereignisse und den Vierwochenrückblick prüfen. Keine Auswertung ohne Einwilligung und keine Änderung einer Prüfung durch die Statistik.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · a316ea895, 9d0611873 · gebaut in Welle 9, Prüfung am Ende.
