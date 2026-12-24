# 09: PR-Dienst und Oberfläche kennen eine Plattform statt GitHub

**What to build:** Der PR-Teil arbeitet mit einem gemeinsamen Modell und Port; GitHub ist die erste Plattform und verhält sich wie bisher.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 26 · [ADR 0052](../../../docs/adr/0052-pull-requests-ueber-eine-plattform.md)

**Anforderungen:** A8, A12

Reiner Umbau ohne sichtbare Änderung und ohne Azure-Teile. Er beginnt erst, wenn der Nutzer ADR 0052 angenommen hat.

## Abnahmekriterien

- [ ] Vertrag, PR-Dienst und PR-Oberfläche kennen `platform` statt `github`; nur Adapter, GitHub-Kontrollzentrum und das Lesen alter Daten nennen GitHub noch.
  - Prüfung: review · Suche nach `.github` findet nur begründete Stellen · manual
- [ ] Gespeicherte Zustände und Datensätze von vor diesem Ticket bleiben mit Sternen, Rang, Befunden und Freigaben erhalten.
  - Prüfung: critical · Test mit altem Zustand und altem Datensatz · manual
- [ ] Ein Datensatz mit GitHub hat nach dem Speichern dieselben Felder wie vorher.
  - Prüfung: critical · Vergleich der Datei vor und nach dem Ticket · manual
- [ ] Liste, Details, Kommentieren, Koppeln, Beschreibung, Push, Veröffentlichen und Merge mit GitHub verhalten sich wie vorher.
  - Prüfung: critical · Bestehende Tests und Journeys grün; geändert sind nur Namen von Feldern · manual
- [ ] Die vorige Fassung liest ein Profil, das diese geschrieben hat.
  - Prüfung: critical · Mit dem Schema von `main` gelesen · manual
- [ ] Der Port nennt auch das Konto und die Branch-Spitzen, die Push und Veröffentlichen vorher prüfen.
  - Prüfung: review · Ticket 11 braucht keine neue Methode · manual

## Comments

2026-12-24 · Neu gefasst nach den Entscheidungen 26 bis 30.

2026-12-24 · Vom Nutzer zum Bau freigegeben, in der Reihenfolge 09, 12, 06, 07.
