# 07: Anmelden und Abmelden im Terminal

**What to build:** „Anmelden …“ und „Abmelden …“ öffnen ein Minimap-Terminal mit dem Befehl der CLI im Ordner des Kontos und lesen danach den Zustand neu.

**Type:** task

**Blocked by:** 04, 06

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q6, Q17, Q18 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Das Terminal läuft mit `CLAUDE_CONFIG_DIR` des Kontos und startet den Anmelde- bzw. Abmeldebefehl, den die installierte CLI laut `--help` anbietet, ohne feste Version (Q17).
  - Prüfung: review · Test der Befehlserkennung mit Fake-Hilfe · manual
- [ ] Endet das Terminal, liest Minimap `claude auth status` und zeigt den neuen Kontozustand. Ist die Kennung neu, wird sie gespeichert. Gehört sie schon zu einem anderen Konto, wird der Zustand `duplicate`.
  - Prüfung: standard · Test mit Fake-Status · manual
- [ ] Minimap liest, kopiert oder protokolliert keine Ausgabe mit Anmeldedaten. Die Terminalausgabe landet nicht im Diagnoseprotokoll.
  - Prüfung: critical · Review des Ablaufs und der Protokolle · manual

## Comments

2026-12-20: Übergabe an den Autopilot.
