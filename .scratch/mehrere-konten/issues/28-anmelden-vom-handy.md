# 28: Anmelden vom Handy klären

**What to build:** Klären, ob eine abgelaufene Anmeldung von Claude oder Codex vollständig vom Handy erneuert werden kann und was Minimap dafür lesen und weiterreichen darf.

**Type:** research

**Status:** ready-for-human — braucht eine echte Anmeldung des Nutzers

**Plan:** [Entwurf](../specs/konten.md) D32, D35 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Einmal echt geprüft: `claude auth login` am Rechner gestartet, Link auf dem Handy geöffnet, Code zurück übertragen, Konto danach angemeldet.
  - Prüfung: critical · Versuch in einem eigenen leeren Konfigurationsordner · manual
- [ ] Dasselbe mit `codex login --device-auth`.
  - Prüfung: review · Versuch · manual
- [ ] Entschieden ist, ob Link und Code nur im Terminal am Handy stehen oder in der Karte. Für die Karte ist die Klausel „collect, store, or intermediate“ bewertet, Unklares ist als offen markiert.
  - Prüfung: critical · Entscheidung im Entwurf · manual
- [ ] Festgelegt ist, welches Recht ein gekoppeltes Gerät dafür braucht und dass Link und Code nur an das Gerät gehen, das die Anmeldung begonnen hat.
  - Prüfung: critical · Entscheidung im Entwurf · manual
- [ ] Belege enthalten keinen Link, Code, Token und keine Kontokennung.
  - Prüfung: critical · Sichtung · manual

## Comments

2026-12-26: Bekannt ist bisher nur, dass Claude Code 2.1.358 einen Link nennt und einen Code annimmt (Nachtrag der [Recherche](../research/konten/anbieter-und-bedingungen.md)). Der ChatGPT-Chat springt an den Rechner zurück und braucht am Handy einen anderen Weg. Den Bau der Handyseite plant danach der Bereich remote-control.
