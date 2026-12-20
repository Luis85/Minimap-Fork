# 09: Kontingent je Konto

**What to build:** Minimap liest das Kontingent jedes Kontos in dessen Konfigurationsordner, nur bei Bedarf und ohne Summe über Konten.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q5, Q16, Q19 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Je Konto läuft die Kontingentabfrage mit dessen `CLAUDE_CONFIG_DIR` und eigenem Zwischenspeicher.
  - Prüfung: standard · Unit-Test mit zwei Fake-Quellen · manual
- [ ] Abgefragt wird nur bei offenen Einstellungen, offenem Startdialog und nach dem Ende eines Turns, nie im Hintergrund (Q16).
  - Prüfung: review · Test der Auslöser · manual
- [ ] Es gibt keine Summe, keinen Vergleich und keinen Vorschlag für ein anderes Konto (Q5, Q19).
  - Prüfung: critical · Review der Oberfläche und des Katalogs · manual
- [ ] Das zuletzt gelesene `resetsAt` je Konto steht für Ticket 10 bereit, ohne Kontoinhalte auf die Platte zu schreiben.
  - Prüfung: standard · Unit-Test · manual

## Comments

2026-12-20: Übergabe an den Autopilot.
