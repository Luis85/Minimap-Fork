---
title: "Änderungen prüfen"
description: "Die Änderungen eines Tickets oder Worktrees Datei für Datei als Zeilen-Diff lesen, Prüfnotizen an Zeilen schreiben und sie an die Session zurückgeben, nur lesend und ohne Git-Bedienung."
epic: "pruefen-und-abnehmen"
---

# Änderungen prüfen

Ein Feature des Epics **Prüfen und Abnehmen**; Konzept und Invarianten des Epics stehen in [Verified Delivery](../verified-delivery/spec.md), dort auch Grilling (01) und Clickdummy (02).

Heute zeigt die Worktree-Ansicht (`worktree-management/16`) Commits und geänderte Dateien mit Zeilenzahlen; den Zeilen-Diff sieht der Nutzer nur in einem anderen Werkzeug. Nutzer weichen genau dafür auf externe Diff-Werkzeuge aus (Research UP-0003, vier Quellen) und wünschen eine gemeinsame Diff-Prüfung aller Änderungen (FR-0008, 59 Reaktionen); alle sechs geprüften Wettbewerber haben eine Diff-Ansicht (GAP-0002). Dieser Bereich schließt die Lücke so klein wie möglich: lesen und anmerken, nicht bedienen.

Stand: Konzept, kein Grilling. Alles unten ist Vorschlag.

## Lösung (Vorschlag)

1. **Grenze zuerst** (01). Ein neues ADR erlaubt `git diff` für einen neuen Zweck: Änderungen eines Worktrees zum Prüfen zeigen, nur lesend. Kein Stage, kein Commit, kein Verwerfen von Hunks, kein Merge. `PRODUCT.md` nennt die Ausnahme.
2. **Diff einer Datei** (02). Ein Befehl am Port `GitCli` liefert den Diff einer Datei seit der Abzweigung (`<basis>...<branch>`) und den der offenen Änderungen; ein Leser in `src/shared/git/` macht daraus Hunks mit geschlossenen Gründen („zu groß“, „binär“, „nicht lesbar“).
3. **Diff-Ansicht im Feld** (03). Ein Klick auf eine Datei in „Geänderte Dateien“ oder „Offene Änderungen“ öffnet den Diff im Feld der Vorschau, mit Umschalter „Diff | Datei“, Zeilennummern, `+`/`−` als Zeichen (nicht nur Farbe), „Datei n von m“ mit Vor und Zurück und „gesehen“ je Datei.
4. **Änderungen eines Tickets** (04). Aus dem Abschnitt „Abnahme“ eines Tickets (`verified-delivery/04`) öffnet sich dieselbe Liste für den Worktree des Tickets. Ohne bekannte Basis sagt die Ansicht „Basis unbekannt“ und täuscht keine Vollständigkeit vor.
5. **Prüfnotizen** (05). An eine Zeile oder einen Bereich eine kurze Notiz schreiben. Notizen liegen lokal im Benutzerdatenordner, bis „Zurückgeben …“ (`verified-delivery/05`) sie ins Ticket schreibt; ändert sich die Zeile im Diff, steht die Notiz auf „veraltet“.

## Nicht im ersten Schritt

Seite-an-Seite-Ansicht, Syntaxhervorhebung über die der Vorschau hinaus, Diff zwischen beliebigen Commits, Hunks annehmen oder verwerfen, Kommentare auf GitHub. Der Absprung in ein externes Diff-Werkzeug bleibt möglich (Datei mit dem Programm des Systems öffnen).

## Offene Fragen

1. Gilt der Diff einer Session ohne Worktree (direkt im Hauptordner) als „offene Änderungen des Hauptordners“, oder bleibt die Ansicht im ersten Schritt auf Worktrees beschränkt?
2. Liegen Prüfnotizen bis zum Zurückgeben lokal (Vorschlag) oder sofort im Ticket?
3. Wie im Studio: Sind Prüfnotizen eine Form der **Rückmeldung** (Glossar), oder ein eigener Begriff?

## Verwandt

- [Verified Delivery](../verified-delivery/spec.md): Abnahme, Belege, Zurückgeben.
- [Worktree Management](../worktree-management/spec.md): Worktree-Ansicht (16), ADR 0016.
- [Dateien](../dateien/spec.md): Vorschau im Feld.

## Tickets

[issues/](issues/)
