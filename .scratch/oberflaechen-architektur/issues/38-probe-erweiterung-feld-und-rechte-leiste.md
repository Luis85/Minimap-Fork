# 38: Probe-Erweiterung, Teil 2: Feld und rechte Leiste

**What to build:** Die Probe-Erweiterung zeigt ihre Ansicht in einem Feld mit eigener Art und als gewählten, gemerkten Inhalt der rechten Leiste, ohne Änderung an Rahmen und Host-API.

**Type:** task

**Blocked by:** 33, 35, 36

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 3 · Entscheidungen 10, 11, 38, 41

**Anforderungen:** A14

**Geteilte Dateien:** `tests/support/ribbon-probe.ts`, `tests/support/ribbon-probe-renderer.ts`.

## Abnahmekriterien

- [ ] Der Test prüft: Die Ansicht der Probe steht in einem Feld mit eigener Art, übersteht Speichern und Lesen der Anordnung und steht als gewählter Inhalt in der rechten Leiste, auch nach einem neuen Start des Tests.
  - Prüfung: standard · Unit-Test mit beiden Orten · test
- [ ] Der Test aus Ticket 33 misst weiter 0 geänderte Dateien von Rahmen und Host-API für den Commit der Probe.
  - Prüfung: standard · Test grün; Zielwert 0 gegen Ausgangswert 11 · test
- [ ] Die Tabelle „Ausgangswert“ und die Zeile unter „Ziel“ des Plans tragen die gemessenen Werte für alle vier Fälle.
  - Prüfung: standard · Plan nachgeführt · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
