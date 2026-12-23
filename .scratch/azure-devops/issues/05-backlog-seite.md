---
stage: build
---

# 05: Backlog-Seite mit Hierarchie und Status

**What to build:** Die Seite aus Ticket 02 zeigt die abgerufenen Work Items als Hierarchie mit Typ und Status und startet den Abruf.

**Type:** task

**Blocked by:** 01, 04

**Status:** ready-for-agent

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 7, 16, 18

**Anforderungen:** A4, A10

## Abnahmekriterien

- [ ] Die Seite zeigt Work Items unter ihrem übergeordneten, mit Typ und Status als Wort; ohne Elternteil in der Liste stehen sie oben, Kreise führen zu keinem Fehler.
  - Prüfung: standard · Fixture mit fehlendem Elternteil und Kreis · manual
- [ ] Sie zeigt den letzten Stand mit Uhrzeit und funktioniert ohne Netz, ohne az und ohne Bestätigung der Verbindung.
  - Prüfung: standard · Liste sichtbar bei fehlendem az · manual
- [ ] Abrufen, Abbrechen, Filtern und Öffnen einer Datei gehen mit Maus und Tastatur.
  - Prüfung: standard · E2E-Journey besteht · manual
- [ ] Die Seite entspricht dem abgenommenen Clickdummy aus 01.
  - Prüfung: review · Abgleich je Zustand · manual
- [ ] Die Datei eines Bugs enthält auch den Text aus „Repro Steps“; ein Prozess ohne dieses Feld lässt den Abruf nicht scheitern (Entscheidung 21).
  - Prüfung: standard · Fixture mit und ohne Feld · manual
- [ ] Auch bei einer unbestätigten Verbindung steht der Stand über der Liste (Entscheidung 24).
  - Prüfung: standard · Test je Zustand · manual

## Comments

2026-12-23 · Gebaut in `865bcbf19` bis `d76185f09`, Prüfung am Ende des Laufs. Lokal grün: Typen, `quality:change`, Probe „Entfernen“, Journey. Voller `check:fast` rot durch 4 fachfremde Tests, einzeln grün. Am echten Dienst ungeprüft: Feldliste des Projekts über `invoke`, `rev` bei erledigten Work Items.
