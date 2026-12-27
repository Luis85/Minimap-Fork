# 98: Einzelne Tickets einem anderen Epic zuordnen

**What to build:** Enthält ein Bereich Arbeit für zwei Epics, lässt sich das zeigen, ohne Tickets zu verschieben und neu zu nummerieren.

**Type:** task

**Status:** needs-triage

Meldung: FB-071 (Feedback zu Remote Control)

## Anlass

Eine Session legte ein neues Epic an, dessen Tickets in einem bestehenden Bereich liegen. Sie musste einen leeren Bereich anlegen, und die 24 Tickets gehören weiter zum alten Epic. Der Umzug bräuchte neue Nummern und Verweise und wartet auf zwei andere Pull Requests.

**Nutzen:** Ein Epic zeigt seinen wahren Umfang und Fortschritt.

## Befund

**Belegt:** `docs/agents/issue-tracker.md` legt fest, dass nur Features an einem Epic hängen („tickets never hang on an epic, only features do“) und jedes Feature an höchstens einem. Releases können dagegen schon einzelne Tickets aufnehmen (`scope` mit `ticket: <area>/NN`).

**Nicht geprüft:** wie viele Bereiche das betrifft. Gemeldet ist ein Fall.

## Vorschlag

Zuerst entscheiden, ob die Regel fallen soll. Sie hält Zählung, Kosten und Reihenfolge einfach. Falls ja: Ein Ticket nennt sein Epic selbst und geht damit dem seines Features vor. Falls nein: ein beschriebener Weg, Tickets samt Verweisen in einen anderen Bereich umzuziehen.

## Abnahmekriterien

- [ ] Die Entscheidung mit Grund steht unter `## Comments`, bevor gebaut wird.
  - Prüfung: review · Nutzer
- [ ] Ein Bereich mit Tickets für zwei Epics zeigt jedes Ticket unter dem richtigen Epic.
  - Prüfung: standard · Test mit einem Beispielprojekt
- [ ] Fortschritt und Kosten zählen jedes Ticket genau einmal.
  - Prüfung: critical · Unit-Test
- [ ] Tickets ohne eigene Angabe verhalten sich wie heute.
  - Prüfung: standard · vorhandene Tests bleiben grün

## Comments

- 27.12.2026, Feedback: Aus der Meldung einer anderen Session; die Anzeige im Board ist aus der Regel abgeleitet, nicht in der App angesehen.
