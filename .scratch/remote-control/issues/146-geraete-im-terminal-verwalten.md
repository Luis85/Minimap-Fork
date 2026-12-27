# 146: Geräte des Servers im Terminal koppeln, berechtigen und entfernen

**What to build:** Wer am Terminal von `serve` sitzt, koppelt ein Handy mit Einmalcode oder QR-Code, sieht die Geräte, ändert ihre Rechte und entfernt sie.

**Type:** task

**Blocked by:** 85

**Status:** needs-info

Plan: [Remote Control per CLI](../specs/cli-server.md) · Einschätzung in [umsetzung.md](../koordination/umsetzung.md), „Kann `serve` das heutige Remote Control tragen?“

**Anforderungen:** A2, A4

Heute geht das nur über den Dialog im Fenster (`native.ts`). Der Clickdummy [cli-server](../prototype/cli-server/README.md) zeigt die Bedienung, ist aber noch nicht abgenommen und zeigt Rechte je Projekt; für diesen Weg muss er vorher angepasst werden.

## Offen für den Nutzer

Der kurze Weg weicht von ADR 0063 ab. Gebaut wird erst, wenn der Nutzer beides annimmt:

1. Rechte gelten im Server zunächst je Gerät für alle gewählten Projekte zusammen, nicht je Projekt.
2. Ein richtiger Einmalcode genügt zum Lesen und für Aufträge, ohne Bestätigung der Kennung am Rechner.

Lehnt er eines ab, entfällt dieses Ticket, und es bleibt der Weg über das Tor (86 bis 89). Nimmt er an, sind ADR 0063 und A2/A4 im Plan vorher zu ergänzen.

## Abnahmekriterien

- [ ] Nur das interaktive Terminal am Rechner ändert Geräte und Rechte. Umgeleitete Eingabe, Session-Token, MCP, das Netz und ein gekoppeltes Handy können es nicht.
  - Prüfung: critical · je Weg ein abgewiesener Versuch ohne Änderung am Bestand · manual
- [ ] Agenten bearbeiten und alles andere Profilweite, das `fixtures/remote-control/ways.json` ablehnt, ist im Server gesperrt, bis der Nutzer es einzeln freigibt.
  - Prüfung: critical · jeder gesperrte Weg wird auch bei einem Gerät mit allen Zusatzrechten vor dem Dienstaufruf abgewiesen · manual
- [ ] Einmalcode, fünf Fehlversuche, 30 Minuten, höchstens 16 Geräte und 90 Tage gelten wie in der App. Ein neues Gerät hat keine Zusatzrechte und kein Startrecht.
  - Prüfung: critical · dieselben Fälle wie in der App laufen gegen den Server · manual
- [ ] Der Code steht nur am Terminal, nie in Logs, Prozessargumenten oder der Geräteliste.
  - Prüfung: critical · Suche in Ausgabe und Logs nach dem Lauf · manual
- [ ] Ein entferntes Gerät und ein entzogenes Recht wirken sofort, auch auf offene Verbindungen.
  - Prüfung: critical · Entzug während eines offenen Stroms · manual
- [ ] Gleichzeitige Rückfragen nehmen einander keine Eingabe ab.
  - Prüfung: review · zwei Rückfragen am Terminal · manual

## Comments

- 27.12.2026, Umsetzung: Auf Wunsch der Projektleitung geschnitten, noch kein Code.
