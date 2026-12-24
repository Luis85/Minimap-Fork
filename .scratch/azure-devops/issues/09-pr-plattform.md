# 09: PR-Dienst und Oberfläche kennen eine Plattform statt GitHub

**What to build:** Der PR-Teil arbeitet mit einem gemeinsamen Modell und Port; GitHub ist die erste Plattform und verhält sich wie bisher.

**Type:** task

**Blocked by:** 02

**Status:** needs-triage

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 26 · [ADR 0052](../../../docs/adr/0052-pull-requests-ueber-eine-plattform.md)

**Anforderungen:** A8, A12

Keine Azure-Teile in diesem Ticket. Es lässt sich allein prüfen und zurücknehmen.

## Abnahmekriterien

- [ ] Vertrag, PR-Dienst und PR-Oberfläche kennen `platform` statt `github`; nur Adapter, GitHub-Kontrollzentrum und das Lesen alter Daten nennen GitHub noch.
  - Prüfung: review · Suche nach `.github` findet nur begründete Stellen · manual
- [ ] Gespeicherte Zustände und Datensätze von vor diesem Ticket bleiben mit Sternen, Rang, Befunden und Freigaben erhalten.
  - Prüfung: critical · Test mit altem Zustand und altem Datensatz · manual
- [ ] Ein Datensatz mit GitHub hat nach dem Speichern dieselben Felder wie vorher.
  - Prüfung: critical · Vergleich der Datei vor und nach dem Ticket · manual
- [ ] Liste, Details, Kommentieren, Koppeln, Beschreibung, Push, Veröffentlichen und Merge mit GitHub verhalten sich wie vorher.
  - Prüfung: critical · Bestehende Tests und Journeys grün; geändert sind nur Namen von Feldern · manual
- [ ] Ein lesender Abruf sperrt keine andere Aktion, und während eines schreibenden bleibt die Liste lesbar.
  - Prüfung: standard · Test mit verzögerter Antwort · manual
- [ ] Ein Wechsel des PRs bricht den laufenden Abruf der Details ab.
  - Prüfung: standard · Test mit verzögerter Antwort · manual
- [ ] Jeder veröffentlichte oder gekoppelte PR nennt seine Plattform als Wort, auf Deutsch und Englisch.
  - Prüfung: review · Liste und Details bei 1280 und 1030 px · manual

## Comments

2026-12-24 · Neu gefasst nach den Entscheidungen 26 bis 30.
