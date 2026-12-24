# 06: Azure-PRs in Übersicht und Details lesen

**What to build:** Pull Requests des Repositorys aus `origin` stehen in der bestehenden Übersicht und öffnen dieselben sechs Reiter wie GitHub-PRs.

**Type:** task

**Blocked by:** 12

**Status:** ready-for-agent

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 8, 15, 16, 26, 29 · [ADR 0052](../../../docs/adr/0052-pull-requests-ueber-eine-plattform.md)

**Anforderungen:** A5, A8, A10, A12

## Abnahmekriterien

- [ ] Offene PRs und die letzten 200 abgeschlossenen des Repositorys aus `origin` stehen mit `!Nummer`, Zustand und Kennung in der Übersicht; PRs anderer Repositories nicht.
  - Prüfung: standard · Fixture mit zwei Repositories · manual
- [ ] Ohne bestätigte Verbindung, bei fremdem Projekt in `origin` oder abgeschalteter Erweiterung geht kein Aufruf an den Dienst; der Grund steht als Wort da.
  - Prüfung: critical · Kein az-Aufruf je Fall · manual
- [ ] Ein Azure-PR zeigt dieselben sechs Reiter, Filter und lokalen Aktionen (Stern, Rang, Stufe, Arbeitsstand, Befunde) wie ein GitHub-PR im selben Zustand.
  - Prüfung: critical · Ein Test prüft beide Plattformen mit denselben Erwartungen · manual
- [ ] „Meine“ und die Suche finden Azure-PRs nach Konto, Autor, Nummer und Repository.
  - Prüfung: standard · Test je Filter · manual
- [ ] Die Details zeigen die volle Beschreibung und die Threads; Meldungen des Systems fehlen darin.
  - Prüfung: standard · Fixture mit Beschreibung über 400 Zeichen · manual
- [ ] Der lokale Vergleich erscheint, ohne auf Azure DevOps zu warten.
  - Prüfung: standard · Test mit verzögerter Antwort · manual
- [ ] Scheitert ein Abruf, bleibt der letzte Stand mit Uhrzeit stehen und der Grund daneben.
  - Prüfung: standard · Test je Grund · manual
- [ ] Ein Agenten-Review ohne Arbeitskopie lässt sich wie bei GitHub vorbereiten.
  - Prüfung: standard · Test mit Azure-PR · manual
- [ ] Das GitHub-Kontrollzentrum zeigt und zählt keine Azure-PRs.
  - Prüfung: standard · Zähler bleiben gleich · manual
- [ ] Texte aus Azure DevOps erscheinen als Text oder gefiltertes Markdown, nie als HTML.
  - Prüfung: critical · Bösartige Beispiele bleiben Text · manual
- [ ] Fehlen Commits lokal, steht „Diff nicht verfügbar“ mit „Commits holen“ da; ohne Diff lehnt der Hauptprozess die Freigabe ab (Entscheidung 32).
  - Prüfung: critical · Test direkt am Dienst; kein Branch ändert sich · manual
- [ ] Zustand, Labels, angefragte Reviews, Änderungswünsche und Threads folgen der Tabelle „Felder“ im Plan.
  - Prüfung: standard · Fixture je Zeile · manual
- [ ] Ein gekoppelter PR, der in der Liste fehlt, wird einzeln nachgelesen.
  - Prüfung: standard · Fixture mit über 200 abgeschlossenen · manual
- [ ] Weder Datensatz noch Meldung enthält eine Mailadresse.
  - Prüfung: critical · Test mit Mailadresse als Name · manual
- [ ] Ein ungültiger Name des Repositorys aus `origin` löst keinen Aufruf aus.
  - Prüfung: critical · Fälle mit `@`, `/` und Steuerzeichen · manual

## Comments

2026-12-24 · Neu gefasst nach den Entscheidungen 26 bis 30.

2026-12-24 · Vom Nutzer zum Bau freigegeben, in der Reihenfolge 09, 12, 06, 07.
