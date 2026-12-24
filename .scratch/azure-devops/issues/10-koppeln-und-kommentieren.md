# 10: Azure-PRs koppeln, kommentieren und Beschreibung übertragen

**What to build:** Ein lokaler PR lässt sich mit einem Azure-PR koppeln; Kommentare, Antworten und die Beschreibung gehen nach Rückfrage hinaus.

**Type:** task

**Blocked by:** 06

**Status:** needs-triage

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 26, 27, 28 · [ADR 0052](../../../docs/adr/0052-pull-requests-ueber-eine-plattform.md)

**Anforderungen:** A7, A8, A11, A12

## Abnahmekriterien

- [ ] Koppeln und Lösen gehen wie bei GitHub; die Kopplung steht im Datensatz, und eine Fassung ohne dieses Ticket liest ihn weiter.
  - Prüfung: critical · Datensatz mit dem Leser von `main` geprüft · manual
- [ ] Ein Datensatz, der ein anderes Repository als `origin` oder ein nicht bestätigtes Projekt nennt, löst keinen Aufruf aus.
  - Prüfung: critical · Kein az-Aufruf · manual
- [ ] Kommentar, Antwort und Beschreibung gehen erst nach der Rückfrage hinaus, mit dem Konto, das sie nennt.
  - Prüfung: critical · Anderes Konto: `forbidden`, kein Schreiben · manual
- [ ] Ein Text, der mit `@` beginnt, kommt als Text an; freier Text steht nie in den Argumenten von az.
  - Prüfung: critical · Test mit `@pfad` auf eine vorhandene Datei · manual
- [ ] Ging die Antwort verloren, sendet ein zweiter Versuch denselben Kommentar nicht doppelt.
  - Prüfung: critical · Test mit Zeitgrenze nach dem Schreiben · manual
- [ ] Hat sich der PR seit der Rückfrage geändert, wird nichts geschrieben.
  - Prüfung: critical · Test mit neuem Head und neuer Beschreibung · manual
- [ ] Eine Beschreibung über 4000 Zeichen nennt den Grund, bevor etwas hinausgeht.
  - Prüfung: standard · Grenze und ein Zeichen darüber · manual
- [ ] Der schreibende Port bietet nur die Vorgänge aus ADR 0052; ein Test prüft Argumente und Body jedes Aufrufs.
  - Prüfung: critical · Kein freier Aufruf, kein Schreiben an Work Items · manual

## Comments

2026-12-24 · Neu gefasst nach den Entscheidungen 26 bis 30.
