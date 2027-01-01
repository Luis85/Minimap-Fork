# 477: Der Gruppenchat führt ein Journal

**What to build:** Der Gruppenchat hat ein eigenes Journal, in das alle Teilnehmer schreiben: Entscheidungen, Aufgaben, offene Fragen. Was im Gespräch vereinbart wird, bleibt so geordnet auffindbar.

**Type:** task

**Blocked by:** 471, 473, 476

**Status:** needs-triage

Meldung: FB-173 · Verwandt: 471 (Journal je Session), 473 (Vorlage „Koordination“), 474 (Faden in der Inbox), 476 (Gruppenchat)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Der Gruppenchat führt ein Journal.“

**Nutzen:** Niemand muss den ganzen Verlauf lesen, um zu wissen, was gilt.

## Befund

- 471 kennt bisher nur Journale, die genau einer Session gehören. Hier gehört das Journal der Gruppe, und mehrere schreiben. Der gemeinsame ADR zu 471 bis 474 sollte das von Anfang an vorsehen.
- Nach 474 bekommt jedes Journal einen eigenen Faden. Die Gruppe hat schon einen; ein zweiter wäre doppelt.

## Annahmen

- Schreiben dürfen angemeldete Teilnehmer und der Nutzer. Wer nicht angemeldet ist, kann lesen wie bei jedem Journal.
- Vorgabe ist die Vorlage „Koordination“ mit Aufgabe, Entscheidung und Frage.
- Ein Teilnehmer schreibt einen Eintrag bewusst. Minimap fasst das Gespräch nicht von selbst zusammen, weil das Läufe kostet.
- Eine Session kann daneben weiter ihr eigenes Journal führen.

## Abnahmekriterien

- [ ] Mit dem Gruppenchat entsteht sein Journal. Einträge stehen im Faden der Gruppe an ihrer Stelle; einen zweiten Faden gibt es nicht.
  - Prüfung: standard · Integrationstest · Nutzer
- [ ] Jeder Teilnehmer legt Einträge an und ändert sie. Wer angelegt und wer zuletzt geändert hat, setzt Minimap aus dem Token.
  - Prüfung: critical · Vertragstest mit zwei Sessions · manual
- [ ] Wer nicht oder nicht mehr angemeldet ist, kann nicht schreiben.
  - Prüfung: critical · Integrationstest · manual
- [ ] Schreiben zwei gleichzeitig am selben Eintrag, geht nichts verloren: Der zweite bekommt den neuen Stand.
  - Prüfung: critical · Unit-Test · manual
- [ ] Die Werkzeuge verlangen bei zwei möglichen Journalen, eigenem und dem der Gruppe, eine klare Angabe und raten nicht.
  - Prüfung: critical · Vertragstest · manual
- [ ] Ein Eintrag verweist auf die Nachrichten, aus denen er entstand, und ist von dort erreichbar.
  - Prüfung: standard · Komponententest · Nutzer

## Comments

- 30.12.2026, Feedback: Angelegt.
