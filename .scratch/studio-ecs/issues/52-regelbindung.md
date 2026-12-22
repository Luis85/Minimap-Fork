---
stage: build
---

# 52: Lokale Aktivierung an die geprüfte Fassung binden

**What to build:** Die Profilauswahl bindet die wirksame Kopie an Systemfassung, Tabelleninhalt und Abstand. Der Projektverlauf bleibt unverändert.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 12, 50

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Aktivieren speichert die Bindung im Profil. In einer zweiten Umgebung und nach Zurücksetzen gilt die Vorgabe.
  - Prüfung: critical · Nach Aktivierung in A gilt in B weiterhin der Standard · manual
- [ ] Fehlender oder fremder Stand einer neuen Auswahl führt zur Vorgabe. Die Modellansicht zeigt keine aktive Kopie.
  - Prüfung: critical · Eine ersetzte Inhaltskennung liefert active=null und behält die Kopie · manual
- [ ] Die bisherige Profilauswahl bleibt mit Tabelle 1.0 lesbar. Erst erneute Aktivierung schreibt die neue Form.
  - Prüfung: review · Lesen ändert die alte Auswahl nicht, Aktivieren schreibt Format 2 · manual

## Comments

22.12.2026 · In #292 begonnen. Prüfung am gemeinsamen Stand.
