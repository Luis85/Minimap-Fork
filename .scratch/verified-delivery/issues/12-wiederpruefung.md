---
stage: build
---

# 12: Seit deiner letzten Prüfung

**What to build:** Die letzte erfolgreiche Rückgabe aus 21 mit der aktuellen Fassung vergleichen. Die Prüfseite priorisiert Korrekturen, neue Antworten und verbliebene Beanstandungen.

Plan: [Prüfen und Abnehmen](../spec.md), Q33, Q43, Q44, Q45, Q53, Q54. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 22

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Wiederprüfung vergleicht automatisch mit der letzten Rückgabe. Auch nach mehreren Rückgaben bleibt der ursprüngliche Auftrag aus Q33 erreichbar.
- [ ] Die Übersicht trennt gemeldete Korrekturen von menschlich bestätigten Erledigungen. Sie zeigt weiterhin offene Beanstandungen, neue Änderungen, neue Chatantworten und unverändert nachgewiesene Kriterien.
- [ ] Der Nutzer gelangt von einer Beanstandung zum ursprünglichen Bezug und zur Korrektur. Er kann die Erledigung einzeln oder gesammelt bestätigen.
- [ ] Tests decken mehrere Rückgaben, eine verspätete Antwort und einen fehlenden Vergleichsstand ab.
- [ ] Die Wiederprüfung benennt die Zahl ausstehender Bestätigungen und zeigt pro Korrektur Beanstandung, geändertes Verhalten und den direkten Prüfweg. Persönliche Dateisichtung und optionale Vorschläge sind nachgeordnet (Q53, Q54).
- [ ] Nach einer Bestätigung erreicht die Tastatur direkt die nächste Korrektur. Die letzte Einzel- oder Sammelbestätigung lässt sich rückgängig machen.
- [ ] Nach einer Rückgabe führt der Einstieg direkt zur [Wiederprüfung](12-wiederpruefung.md). Der ursprüngliche Auftrag bleibt zugänglich (Q43, Q44).
- [ ] Nur der Mensch bestätigt eine Korrektur. Das Zurücknehmen stellt ausschließlich die letzte Auswahl wieder her. Test mit zwei Rückgaben und mehreren Korrekturen prüft die Trennung von ursprünglichem Auftrag, letztem Stand und aktuellen Ergebnissen.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · a9e81d0b7, 7592e1693, 87cd5b5ea · gebaut in Welle 13, Prüfung am Ende.
