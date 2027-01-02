# 514: Das Fenster der App zeigt die Shells des Servers

**What to build:** Eine Shell, die am Terminal oder am Handy gestartet wurde, steht auch im Fenster von Minimap und lässt sich dort bedienen.

**Type:** task

**Blocked by:** 478

**Status:** needs-triage

Plan: [Server als Engine](../specs/server-als-engine.md) · Entscheidung 6 · Anforderung A5 · [Gemeinsames Terminal](../specs/gemeinsames-terminal.md)

Shells aus dem Fenster gehören heute dem Fenster und enden mit ihm. Ob künftig auch sie dem Server gehören, entscheidet dieses Ticket nicht.

## Abnahmekriterien

- [ ] Laufende Shells des Servers stehen bei den Terminals ihres Projekts. Öffnen zeigt erst die gehaltene Ausgabe, dann die laufende.
  - Prüfung: standard · Komponententest, E2E · manual
- [ ] Fenster, Terminal am Rechner und Handy tippen in dieselbe Shell und sehen dasselbe.
  - Prüfung: critical · Live-Prüfung mit allen dreien · manual
- [ ] Die Größe bestimmt der Client am Rechner, in dem zuletzt getippt wurde; das Handy bestimmt sie nur, wenn am Rechner keiner verbunden ist.
  - Prüfung: critical · Test je Wechsel · manual
- [ ] Schließen im Fenster trennt nur; „Beenden“ ist davon getrennt und fragt nach, wenn ein Programm läuft.
  - Prüfung: critical · Komponententest · manual
- [ ] Shells, die das Fenster selbst startet, verhalten sich wie vorher.
  - Prüfung: standard · Bestehende Tests laufen unverändert · manual

## Comments

- 30.12.2026: Angelegt aus dem Gespräch mit dem Nutzer.
