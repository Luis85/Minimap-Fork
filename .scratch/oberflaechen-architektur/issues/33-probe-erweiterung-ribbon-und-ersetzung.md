# 33: Probe-Erweiterung, Teil 1: Ribbon-Bereich und Ersetzung

**What to build:** Eine Probe-Erweiterung in den Unit-Tests meldet einen Ribbon-Bereich an und ersetzt die Seite Kosten; ein zweiter Test misst, dass ihr Commit keine Datei des Rahmens und der Host-API ändert.

**Type:** task

**Blocked by:** 28, 30, 32

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 2 · Entscheidungen 10, 11, 24, 30, 38

**Anforderungen:** A14, A18

**Geteilte Dateien:** `tests/support/ribbon-probe.ts`, `tests/support/ribbon-probe-renderer.ts`.

## Abnahmekriterien

- [ ] Die Probe (Ausbau von `tests/support/ribbon-probe.ts`) steht in keiner ausgelieferten Liste; der Test setzt die Listen per Mock.
  - Prüfung: standard · Die Probe taucht in keinem Import unter `src/` auf · test
- [ ] Der Test prüft: Der Ribbon-Bereich erscheint, die Ersetzung der Seite Kosten gilt, und fällt sie aus, gilt die eingebaute Seite.
  - Prüfung: standard · Unit-Test mit den drei Fällen · test
- [ ] Ein zweiter Test scheitert, wenn der Commit der Probe eine Datei aus der vollständigen Pfadliste von Rahmen und Host-API ändert; die Pfadliste steht im Repo und nennt die elf Dateien des Ausgangswerts.
  - Prüfung: standard · Test liest die Pfadliste; Ausgangswert 11 (9 Rahmen, 2 Host-API) im Plan · test
- [ ] Die Zeile unter „Ziel“ des Plans trägt den gemessenen Wert für Ribbon-Bereich und Ersetzung.
  - Prüfung: standard · Plan nachgeführt · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
