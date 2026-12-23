# 09: Kontingent je Konto

**What to build:** Minimap liest das Kontingent jedes Kontos in dessen Konfigurationsordner, ohne Summe über Konten.

**Type:** task

**Blocked by:** 02, 04

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q5, Q16, Q19, D7 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Je Konto läuft die Kontingentabfrage mit dessen `CLAUDE_CONFIG_DIR` und eigenem Zwischenspeicher.
  - Prüfung: standard · Unit-Test mit zwei Fake-Quellen · manual
- [ ] Die Abfragen beim App-Start und durch die Statusleiste bleiben und gelten je Konto, begrenzt durch den Zwischenspeicher. Zusätzlich wird bei offenem Startdialog und nach dem Ende eines Turns gelesen (Q16, D7).
  - Prüfung: review · Test der Auslöser · manual
- [ ] Die Statusleiste zeigt bei mehr als einem Konto jedes mit Namen und eigenen Fenstern, sonst wie bisher (D7).
  - Prüfung: standard · Komponententest mit einem und zwei Konten · studio
- [ ] Ein Konto mit API-Zugang zeigt keine Fenster und keinen Fehler (D14).
  - Prüfung: standard · Unit-Test ohne Abo-Kontingent · manual
- [ ] Es gibt keine Summe, keinen Vergleich und keinen Vorschlag für ein anderes Konto (Q5, Q19).
  - Prüfung: critical · Review der Oberfläche und des Katalogs · manual
- [ ] Das zuletzt gelesene `resetsAt` je Konto bleibt auch nach Ablauf des Zwischenspeichers für Ticket 10 verfügbar, ohne Kontoinhalte auf die Platte zu schreiben.
  - Prüfung: standard · Unit-Test · manual

## Comments

2026-12-20: Übergabe an den Autopilot.

2026-12-23: Mit dem Code nach dem Merge von main (`e828d7da6`) abgeglichen, Kriterien und Blocker angepasst (Entwurf, D1 bis D11).
