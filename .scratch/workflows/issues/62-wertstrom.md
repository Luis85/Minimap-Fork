# 62: Wertstrom als Workflows und Skillkette

**What to build:** Ein Hauptworkflow mit sieben Teilworkflows, 15 neue Skills, eine prüfbare Spur und die Dokumentation führen Arbeit von der Idee bis zur bewerteten Wirkung.

**Type:** task

**Status:** claimed

Plan: [Wertstrom](../specs/wertstrom.md) · Entscheidungen 1 bis 5

**Anforderungen:** A1, A2, A3, A4, A5, A6, A7

## Abnahmekriterien

- [ ] Alle acht Workflows laden ohne Problem, bestehen die Modellprüfung und liegen als Version 1.0.0 vor.
  - Prüfung: standard · Test der Projekt-Workflows · manual
- [ ] Jeder Skill der Kette existiert, sein Kopf ist lesbar und die neuen tragen einen Vertrag.
  - Prüfung: standard · Test des Wertstroms · manual
- [ ] Die acht Szenarien laufen durch die Ablaufsteuerung, mit Rücksprung oder Abbruch.
  - Prüfung: standard · Test des Wertstroms · manual
- [ ] Ein Hauptlauf startet freigegebene Teilläufe und geht nach einem Neustart weiter.
  - Prüfung: standard · Test des Monitors · manual
- [ ] Die Spur meldet Lücken und zählt Belege statt Häkchen.
  - Prüfung: standard · Test des Skripts · manual
- [ ] Unabhängige Prüfungen von Workflow und Skills sind gelaufen, Befunde behoben oder als Lücke vermerkt.
  - Prüfung: review · Prüfberichte · manual
- [ ] Ein kleines Vorhaben läuft mit echten Agenten durch eine Phase.
  - Prüfung: critical · Lauf durch einen Menschen in der App · manual

## Comments
