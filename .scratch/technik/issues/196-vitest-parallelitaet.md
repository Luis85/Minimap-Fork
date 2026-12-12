---
stage: build
---

# 196: Lokale Prüfungen mit begrenzter Zahl an Vitest-Workern

**What to build:** Auf ausgelasteten Rechnern überschreiten auch unbeteiligte Tests und der Start von Workern die Fristen. Die bisherigen lokalen Läufe benötigten dazu einen eigenen Node-Vorlader.

**Type:** task

**Status:** ready-for-agent

## Entscheidungen

1. Optionales positives ganzzahliges Limit für die reguläre und schnelle Prüfung. Ohne Angabe bleiben Vitest und CI unverändert. 2. Keine Änderungen an Zeitlimits, Coverage, Testauswahl oder Qualitätsgrenzen.

## Abnahmekriterien

- [ ] Die dokumentierte Einstellung begrenzt die Worker in check und check:fast.
- [ ] Tests prüfen gültige und ungültige Werte. Die bisherigen Standardwerte bleiben erhalten.

## Comments

- 2026-12-12, Welle 0. Aus den Nachprüfungen von PR 35, Basis `47ca5910c`.

- 2026-12-12, Gebaut in Welle 4, Prüfung am Ende. `ed4f17cee`. MINIMAP_TEST_WORKERS begrenzt die Worker optional in check:fast und check. Ohne Angabe bleiben die bisherigen Vorgaben erhalten. 11 fokussierte Tests bestanden. Vitest übernahm 1, der Aufruf mit 0 wurde abgewiesen.
