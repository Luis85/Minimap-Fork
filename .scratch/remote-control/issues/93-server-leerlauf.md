# 93: Leerlauf des Servers messen und begrenzen

**What to build:** Ein wiederholbarer Vergleich zeigt den Ressourcenbedarf von Desktop und CLI. Projektdienste ruhen ohne Bedarf.

**Type:** task

**Blocked by:** 88, 90, 91

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 5, 6, 7

**Anforderungen:** A6

Messplan A6 mit identischem Paket, denselben Projekten und getrennten Läufen. Messdaten unter `artifacts/`, im Ticket nur reproduzierbare Bedingungen und Ergebnis.

## Abnahmekriterien

- [ ] Startzeit, Prozessbaum, Speicher, CPU-Zeit und Projektabfragen werden mit und ohne Client für beide Betriebsarten erfasst.
  - Prüfung: standard · Pro Plattform Build, Messwerkzeug, Zeitraum und Vergleichswerte festhalten. · manual
- [ ] Der Server startet weder versteckte Renderer noch Agenten auf Vorrat. Beobachter werden geteilt und nach dem letzten Bedarf freigegeben.
  - Prüfung: review · Zehn Verbindungswechsel hinterlassen keine wachsende Anzahl von Prozessen, Abos oder Timern. · manual
- [ ] Der Server verbraucht im Leerlauf weniger Speicher ohne höhere CPU-Zeit oder zusätzliche regelmäßige Projektabfragen. Erforderliche Beobachtung aktiver Sessions bleibt erhalten.
  - Prüfung: review · Beide Zehn-Minuten-Fenster aus A6 vergleichen und Abweichungen vor Abnahme klären. · manual

## Comments
