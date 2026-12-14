---
title: "Verified Delivery"
description: "Ein Ticket in der Prüfspalte mit Belegen je Abnahmekriterium abnehmen oder mit Begründung zurückgeben, ohne die App zu verlassen."
epic: "pruefen-und-abnehmen"
---

# Verified Delivery

Agenten liefern schnell, aber ob ein Ergebnis stimmt, kostet den Menschen am meisten Zeit. Heute endet eine Umsetzung in Minimap mit angehakten Kriterien und einem Ticket in der Prüfspalte; ob die Checks wirklich liefen und auf welchem Stand, sieht der Nutzer nur außerhalb der App (Git, IDE, CI). Dieser Bereich macht aus dem Schritt „Nachprüfen“ eine Abnahme mit Belegen: ein Beleg je Kriterium, sein Stand, und eine menschliche Entscheidung, die das Ticket schließt oder begründet zurückgibt.

Seit 2026-12-14 ist der Bereich ein Feature des Epics **Prüfen und Abnehmen** und dort der führende Bereich: Grilling und Clickdummy für das ganze Epic stehen hier (Tickets 01 und 02). Die Ansicht der Änderungen (G03, G04) ist in den Bereich [Änderungen prüfen](../aenderungen-pruefen/spec.md) gezogen, die Übersicht über alles, was auf eine Prüfung wartet, in die [Prüfliste](../pruefliste/spec.md).

Stand: Konzept, kein Grilling. Alles unten ist Vorschlag.

## Das Epic auf einen Blick (Vorschlag)

**Problem.** Prüfung und Abnahme der Agentenarbeit ist der Engpass (Research UP-0003, confirmed, 7 unabhängige Quellen, Schwere hoch; dazu UP-0018: Agenten melden „fertig“, ohne geprüft zu haben). Die Belege sind über Git, IDE und CI verstreut; in Minimap bricht der Weg „Nachprüfen“ aus dem einen Fenster aus (GAP-0002), und fertige Arbeit wartet unbemerkt zwischen Sessions, die nur „Bereit“ sagen (GAP-0008).

**Die schlanke Lösung: ein Prüffluss aus drei Schritten, gebaut aus dem, was die App schon hat.**

| Schritt | Frage des Nutzers | Feature | Baut auf |
|---|---|---|---|
| Finden | Was wartet auf mich? | [Prüfliste](../pruefliste/spec.md) | Prüfspalten, Feature Backlog |
| Verstehen | Was hat sich geändert? | [Änderungen prüfen](../aenderungen-pruefen/spec.md) | Worktree-Ansicht (`worktree-management/16`), Vorschau im Feld |
| Entscheiden | Ist es belegt, nehme ich es ab? | Verified Delivery (dieser Bereich) | Ticket-Details, Abnahmekriterien, Vorlage „Umsetzen“ |

**Was bewusst nicht dabei ist** (später oder nie): Annehmen oder Verwerfen einzelner Hunks, Commit, Merge, Push oder PR aus Minimap (ADR 0016 bleibt: Zusammenführen tut der Nutzer oder eine Session); CI- und PR-Status ([GitHub](../github/spec.md)); ein eigener Begriff **Lauf** (G06); die Abnahme von Oberflächen im gerenderten Zustand (UP-0018, gehört zum [Studio](../design-studio/spec.md), Prüftab); Integration am Ziel-SHA (G08); Verfolgbarkeit über Tickets hinweg (G12).

**Woran wir merken, dass es wirkt** (Vorschlag, im Grilling festzulegen):

- Im Clickdummy-Test (Ticket 02) nehmen mindestens 4 von 5 Teilnehmenden ein Ticket ab oder geben es zurück, ohne die App zu verlassen, und finden eine absichtlich eingebaute fehlerhafte Änderung.
- Nach der Umsetzung: Anteil der Tickets, die aus der Prüfspalte über „Abnehmen“ oder „Zurückgeben“ gehen statt per Hand im Status; Zeit von „in der Prüfspalte“ bis zur Entscheidung (nur lokal gemessen, ohne Telemetrie).

## Dieser Bereich: Abnahme mit Belegen

1. **Beleg je Kriterium im Ticket** (03). Die umsetzende Session schreibt unter jedes abgehakte Kriterium, womit sie es geprüft hat: Art (Test, Befehl, Screenshot, Commit, manuell), kurzer Text, Commit. Der Beleg steht im Ticket, also versioniert und für das Team sichtbar; die Vorlage „Umsetzen“ verlangt ihn. Fehlt er, heißt es „ohne Beleg“, nie „erledigt“.
2. **Abschnitt „Abnahme“ in den Ticket-Details** (04). Für Tickets in einer Prüfspalte: jedes Kriterium mit Haken, Beleg und Stand als Wort („aktuell“, „veraltet“, „ohne Beleg“), dazu die Zusammenfassung der Änderungen mit Absprung in die Diff-Ansicht.
3. **Abnehmen und Zurückgeben** (05). „Abnehmen“ setzt `resolved`; „Zurückgeben …“ verlangt einen Grund, schreibt ihn mit den Prüfnotizen datiert unter `## Comments`, schiebt das Ticket in die Bauspalte und bietet an, die Session fortzusetzen oder eine neue mit der Vorlage „Nacharbeit“ zu starten.

### Invarianten (Vorschlag)

- Ein Ticket schließt nie allein, weil ein Agent fertig ist oder alle Häkchen gesetzt sind; „Abnehmen“ ist immer ein Klick des Menschen oder eine Review-Session, die er gestartet hat.
- Ein Beleg hängt an einem Commit; hat der Worktree danach neue Commits oder offene Änderungen, steht er sichtbar auf „veraltet“.
- Fehlt eine Quelle, heißt es „unbekannt“, „ohne Beleg“ oder „veraltet“, nie „erledigt“.
- Minimap schreibt beim Abnehmen und Zurückgeben nur ins Ticket, nie in Git und nie in die Konfiguration von Claude Code.
- Nie zwei Schreiber in einer Session: Rückmeldungen gehen nur an eine Session, die Minimap selbst führt und die „Bereit“ ist; sonst startet eine neue.

## Offene Fragen (für das Grilling in 01)

1. **Git-Grenze.** `PRODUCT.md` schließt ein Git-Interface aus, [ADR 0016](../../docs/adr/0016-git-nur-fuer-worktrees.md) erlaubt `git` für Worktrees, [ADR 0017](../../docs/adr/0017-git-status-in-der-statusleiste.md) für den Stand in der Statusleiste. Der Zeilen-Diff ist ein neuer Zweck (Research DEC-0006, REC-0004). Vorschlag: ja, nur lesend, mit neuem ADR (`aenderungen-pruefen/01`); Alternative: Absprung in das Diff-Werkzeug des Nutzers.
2. **Format des Belegs.** Vorschlag: eine eingerückte Zeile unter dem Kriterium, `  - Beleg: <art> · <text> · <commit>`. Passt das zum Leser der Kriterien in `src/shared/workflow/ticket-body.ts` und zum Board, das Kriterien abhakt?
3. **Begriff.** Das Glossar kennt **Beleg** bisher nur im Studio (lokal, zu einer Rückmeldung) und meidet „Nachweis“. Wird **Beleg** auf Kriterien erweitert (im Ticket, versioniert), oder braucht es einen eigenen Begriff?
4. **Zustand „zur Prüfung“ an der Session** (GAP-0008, REC-0003). Bleibt der Session-Status bei vier Wörtern und die Prüfung hängt am Ticket (Vorschlag), oder bekommt die Session ein fünftes Wort? Der Clickdummy (02) zeigt beide Varianten.
5. **Unabhängige Review** (G07). Genügt im ersten Schritt die bestehende Vorlage „Review“, oder zeigt die Abnahme schon, ob eine andere Session als die umsetzende geprüft hat?

## Kandidaten aus der Recherche vom 2026-12-10

| Research-ID | Bedarf | Wohin |
|---|---|---|
| G03 | Unklar, welche Dateien ein Auftrag wirklich geändert hat | [Änderungen prüfen](../aenderungen-pruefen/spec.md) |
| G04 | Review verlangt den externen Editor | [Änderungen prüfen](../aenderungen-pruefen/spec.md) |
| G05 | Häkchen allein sind kein Beweis | hier, Tickets 03 und 04 |
| G06 | Session endet ohne brauchbares Ergebnis | später; kein Begriff **Lauf** im ersten Schritt |
| G07 | Reviews sind nicht wiederholbar | offene Frage 5; Vorlage „Nacharbeit“ in 05 |
| G08 | Branch scheint fertig, Integration bricht | später, mit [GitHub](../github/spec.md) |
| G12 | Anforderungen und Tests schwer zuzuordnen | teilweise durch Belege je Kriterium; Rest später |

User Stories US01 (Prüfen) und US02 (Abnehmen) der Recherche gehören in dieses Epic. Grundlage aus der Wissensbasis vom 2026-12-12 (`docs/research/product-intelligence/`, lokal, nicht versioniert): UP-0003, UP-0018, OPP-0003, OPP-0008, GAP-0002, GAP-0008, GAP-0012, FR-0008, REC-0003, REC-0004, BLC-0003, BLC-0004, DEC-0006.

## Verwandt

- [Änderungen prüfen](../aenderungen-pruefen/spec.md) und [Prüfliste](../pruefliste/spec.md): die anderen Features des Epics.
- [Worktree Management](../worktree-management/spec.md): Basis und Branch eines Tickets, Worktree-Ansicht, „Zusammenführen …“.
- [Workflow-Board](../workflow-board/spec.md): Prüfspalte, Ticket-Details, Abnahmekriterien.
- [Session Templates](../session-templates/spec.md): Vorlagen „Umsetzen“, „Review“ und die neue „Nacharbeit“.
- [Always on Agents](../always-on-agents/spec.md): Läufe des Autopiloten enden in der Prüfspalte und landen damit in der Prüfliste.

## Tickets

[issues/](issues/)
