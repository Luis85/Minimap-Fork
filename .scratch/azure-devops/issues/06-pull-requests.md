# 06: Azure-PRs in der PR-Übersicht zeigen

**What to build:** Pull Requests des verbundenen Projekts erscheinen in der bestehenden Übersicht, nur lesend und getrennt von GitHub.

**Type:** task

**Blocked by:** 02

**Status:** needs-triage

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 2, 8, 10, 11, 13

**Anforderungen:** A5, A7, A8, A10

[#324](https://github.com/MichaelKayos/Minimap/pull/324) ist seit dem 23.12.2026 gemergt (Entscheidung 10); der Entwurf ist noch gegen diesen Stand zu prüfen. Vor dem Bau zu klären: was Entwicklung, Diskussion, Review und Historie zeigen (Entscheidung 17), und die Tabelle Aktion mal Zustand aus dem Plan.

## Abnahmekriterien

- [ ] Offene Azure-PRs aller Repositories des Projekts und die letzten 200 abgeschlossenen stehen mit Repository, Nummer und Zustand in der Übersicht.
  - Prüfung: standard · Fixture mit zwei Repositories · manual
- [ ] Scheitert Azure DevOps, bleibt die GitHub-Liste unverändert und bedienbar, und umgekehrt.
  - Prüfung: standard · Während eines Azure-Abrufs lässt sich ein GitHub-PR ändern · manual
- [ ] Gespeicherte Zustände und Datensätze von vor diesem Ticket bleiben lesbar.
  - Prüfung: critical · Test mit altem Zustand · manual
- [ ] Für zugeordnete und ungeklärte PRs lehnt der Hauptprozess jede schreibende Aktion des Plans ab; die Oberfläche bietet sie nicht an.
  - Prüfung: critical · Test je Zeile der Tabelle Aktion mal Zustand, direkt am Dienst · manual
- [ ] Alle im Plan genannten Stellen nutzen das gemeinsame Prädikat statt `!pr.github`.
  - Prüfung: review · Suche findet keine übrige Stelle ohne Begründung · manual
- [ ] Ein PR eines anderen Repositorys mit gleichem Branchnamen blockiert weder Anlegen noch Aufräumen und macht Abhängigkeiten nicht mehrdeutig.
  - Prüfung: standard · Test mit gleichem Branchnamen · manual
- [ ] Das GitHub-Kontrollzentrum zeigt und zählt keine Azure-PRs.
  - Prüfung: standard · Zähler bleiben gleich · manual
- [ ] Abgeschaltet verhält sich die PR-Ansicht wie ohne die Erweiterung.
  - Prüfung: standard · Bestehende PR-Tests sind grün · manual
- [ ] Ein abgeschlossener Azure-PR wird einem lokalen PR nur bei gleichem Quell-Commit zugeordnet.
  - Prüfung: critical · Test mit wiederverwendetem Branch `develop` · manual
- [ ] Kurzform und alte Formen der Repository-Adresse werden erkannt; eine nicht lesbare Azure-Adresse gilt als ungeklärt.
  - Prüfung: critical · Test je Form, kein lokaler Merge · manual

## Comments

2026-12-24 · Entscheidung 26 ändert den Ansatz: ein gemeinsamer PR-Teil für GitHub und Azure DevOps statt Azure neben GitHub. Kriterien und Zuschnitt werden neu gefasst, sobald der Umfang (Schreiben, Repositories) entschieden ist.
