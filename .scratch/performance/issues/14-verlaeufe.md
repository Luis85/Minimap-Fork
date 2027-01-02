# 14: Nur geänderte Verläufe speichern

**What to build:** Die Sitzungsliste aus Metadaten aufbauen und Inhalte erst beim Öffnen laden. Im Sitzungskern einen einzigen Schreiber für Änderungen vorsehen.

**Type:** task

**Blocked by:** 13

**Status:** needs-triage

Plan: [Speicher und Reaktionszeit bei langen Sitzungen](../specs/speichernutzung.md)

**Anforderungen:** A2

## Abnahmekriterien

- [ ] Die Änderung einer Nachricht greift auf keinen anderen Nachrichteninhalt zu.
  - Prüfung: standard · Dateizugriffe bei 100 und 5.000 Verläufen protokollieren und mit dem Messprofil vergleichen. · manual
- [ ] Bestätigte Änderungen überleben einen Abbruch. Alte Daten bleiben bei fehlgeschlagener Migration lesbar, beschädigte und neuere Formate unverändert.
  - Prüfung: standard · Migration und Schreiben vor und nach der Übernahme unterbrechen, neu starten und Inhalte sowie Reihenfolge vergleichen. · manual

## Comments
