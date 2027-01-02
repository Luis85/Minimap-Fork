# 27: Codex-Terminal mit Link und Code anmelden

**What to build:** Die Karte „ChatGPT · Codex-Terminal“ bietet die Anmeldung mit Link und Code an, wo die Codex-CLI sie kennt.

**Type:** task

**Blocked by:** 26

**Status:** needs-info — Ausgabe von `codex login --device-auth` am echten Programm fehlt

**Plan:** [Entwurf](../specs/konten.md) D31, D32, D35 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Ob die CLI den Weg kennt, sagt ihre Hilfe, nicht die Version. Sonst bleibt die Anmeldung im Browser.
  - Prüfung: standard · Test mit Fake-Hilfe · manual
- [ ] Entschieden ist, woher Link und Code kommen: aus dem sichtbaren Terminal oder strukturiert über `chatgptDeviceCode` des App-Servers, ohne dass Regeln oder Einstellungen aus `~/.codex` wirken (D18).
  - Prüfung: critical · Entscheidung im Entwurf · manual
- [ ] Ist die Anmeldung mit Code im ChatGPT-Konto nicht erlaubt, nennt die Karte das als Grund und bietet den Browser an.
  - Prüfung: review · Test je Ausgang · manual
- [ ] Der Code steht in keinem Protokoll und verschwindet mit dem Ende des Befehls.
  - Prüfung: critical · Review · manual

## Comments

2026-12-26: Die Codex-CLI ist auf dem Rechner der Session nicht installiert; die Ausgabe ist nur aus der Dokumentation bekannt.
