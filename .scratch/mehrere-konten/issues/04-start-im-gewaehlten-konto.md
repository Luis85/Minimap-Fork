# 04: Start im gewählten Konto mit Zugangsprüfung

**What to build:** Jeder Prozess einer Konto-Instanz startet mit deren `CLAUDE_CONFIG_DIR`, und vor dem Start prüft Minimap in der echten Umgebung der Session, ob Zugang und Konto stimmen.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q3, Q11, D1, D4, Abgrenzung · [ADR 0045](../../../docs/adr/0045-ein-modul-fuer-alle-cli-aufrufe.md) · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Terminal, nativer Chat, Hintergrund-Session, Fortsetzen, Inbox und Autopilot setzen `CLAUDE_CONFIG_DIR` auf den Ordner des gewählten Kontos, als Eintrag im Aufrufkatalog (D1). Dasselbe gilt für Agentenansicht, Beenden, Anhängen, Proben, Kontingent und Commit-Vorschlag.
  - Prüfung: review · Aufzeichnung je Weg des Katalogs (`fixtures/cli-aufrufe/`) · manual
- [ ] Vor dem Start liest Minimap `claude auth status` mit derselben Umgebung und denselben Einstellungsquellen wie der jeweilige Startweg (Q11, D4). Terminal- und Hintergrund-Starts prüft es mit der vollen Umgebung und ohne `--setting-sources ''`.
  - Prüfung: review · Test, dass die Probe die Startumgebung bekommt · manual
- [ ] Meldet die Probe eine andere Zugangsart als `claude.ai` (API-Schlüssel, `apiKeyHelper`, OAuth-Token aus der Umgebung) oder ein anderes Konto als hinterlegt, startet Minimap nicht. Die Session oder der Lauf zeigt „braucht dich“ mit dem Grund „anderer Zugang“.
  - Prüfung: critical · Test mit `ANTHROPIC_API_KEY` in der Fake-Umgebung · manual
- [ ] Minimap entfernt keine Umgebungsvariablen und nimmt nie stillschweigend ein anderes Konto.
  - Prüfung: review · Review des Startwegs · manual

## Comments

Manuelle Prüfung (in 13): Mit `ANTHROPIC_API_KEY` in der Login-Shell startet keine Session im gewählten Konto, Grund „anderer Zugang“.

2026-12-20: Übergabe an den Autopilot.

2026-12-23: Mit dem Code nach dem Merge von main (`e828d7da6`) abgeglichen, Kriterien und Blocker angepasst (Entwurf, D1 bis D11).
