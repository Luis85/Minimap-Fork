# 04: Start im gewählten Konto mit Zugangsprüfung

**What to build:** Jeder Prozess einer Konto-Instanz startet mit deren `CLAUDE_CONFIG_DIR`, und vor dem Start prüft Minimap in der echten Umgebung der Session, ob Zugang und Konto stimmen.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q3, Q11, Abgrenzung · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Terminal, nativer Chat, Hintergrund-Session, Fortsetzen, Inbox und Autopilot setzen `CLAUDE_CONFIG_DIR` auf den Ordner des gewählten Kontos.
  - Prüfung: review · Test je Startweg mit Fake-Plattform · manual
- [ ] Vor dem Start liest Minimap `claude auth status` mit derselben Umgebung und denselben Einstellungsquellen wie die Session, also nicht mit `--setting-sources ''` (Q11).
  - Prüfung: review · Test, dass die Probe die Startumgebung bekommt · manual
- [ ] Meldet die Probe eine andere Zugangsart als `claude.ai` (API-Schlüssel, `apiKeyHelper`, OAuth-Token aus der Umgebung) oder ein anderes Konto als hinterlegt, startet Minimap nicht. Die Session oder der Lauf zeigt „braucht dich“ mit dem Grund „anderer Zugang“.
  - Prüfung: critical · Test mit `ANTHROPIC_API_KEY` in der Fake-Umgebung · manual
- [ ] Minimap entfernt keine Umgebungsvariablen und nimmt nie stillschweigend ein anderes Konto.
  - Prüfung: review · Review des Startwegs · manual

## Comments

Manuelle Prüfung (in 13): Mit `ANTHROPIC_API_KEY` in der Login-Shell startet keine Session im gewählten Konto, Grund „anderer Zugang“.

2026-12-20: Übergabe an den Autopilot.
