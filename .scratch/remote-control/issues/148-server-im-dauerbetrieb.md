# 148: Server im Dauerbetrieb, Geräte ohne offenes Terminal verwalten

**What to build:** Die Freigabe mit `serve --remote` läuft als Dienst weiter, auch wenn kein Terminal offen ist. Geräte zeigt, berechtigt und entfernt ein eigener Befehl.

**Type:** task

**Blocked by:** 147

**Status:** needs-triage

Plan: [Remote Control per CLI](../specs/cli-server.md)

**Anforderungen:** A1, A3, A5

Auf Wunsch der Projektleitung festgehalten (27.12.2026), noch nicht bauen. Mit 146 endet die Freigabe, sobald ihr Terminal schließt, weil sonst niemand mehr ein Gerät entfernen könnte. Für den ersten Versuch genügt das, für den Dauerbetrieb nicht.

## Offen

- Woran erkennt der Kern, dass ein Befehl vom Menschen am Rechner kommt und nicht von einem Agenten in einer Session? Heute ist es die Pipe zum Terminal, das ihn gestartet hat.
- Wer startet den Dienst neu, und beginnt die Freigabe dann von selbst wieder?

## Abnahmekriterien

- [ ] Die Freigabe läuft weiter, wenn das Terminal schließt, das sie begonnen hat.
  - Prüfung: standard · Rechnertest, Lauf als Dienst · manual
- [ ] Ein eigener Befehl zeigt die Geräte, gibt und nimmt Rechte und entfernt ein Gerät, während der Dienst läuft; das wirkt sofort.
  - Prüfung: critical · Entzug mit offener Verbindung · manual
- [ ] Ein Agent kann diesen Befehl nicht ausführen.
  - Prüfung: critical · Aufruf aus einer Session und ohne Terminal wird abgewiesen · manual

## Comments

- 29.12.2026, Projektleitung: Der Nutzer arbeitet jetzt über den Server. Neustart und Updates übernimmt 366; die Kriterien hier gelten dafür mit.
- 30.12.2026: Hintergrundbetrieb und Geräteverwaltung sind in 510 und 512 zugeschnitten; die Kriterien hier gelten dort mit.
