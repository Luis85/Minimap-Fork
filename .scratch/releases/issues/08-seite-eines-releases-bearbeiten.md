# 08: Seite eines Releases bearbeiten, Risiken

**What to build:** Auf der Seite eines offenen Releases lassen sich Name, Daten und Status ändern, jede Änderung nach dem Diff; Seite und Bahn nennen die Risiken des Releases als Wort.

Plan: [Releases](../spec.md) · Entscheidungen D4, D8, D10, D13, D18; Festlegungen 1, 2, 5, 6, 14. Clickdummy: `ReleaseSeite.vue` (Zustände `#release`, `#ueberfaellig`, `#abgesagt`), `ReleaseBahn.vue`.

**Anforderungen:** A1, A5

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

Teilt die Seite eines Releases mit 05, 10, 11 und 12 und `ReleaseBahn` mit 07; diese Tickets laufen nacheinander.

## Abnahmekriterien

- [ ] Die Seite eines offenen Releases ändert Name, Zieldatum und Status (geplant, in Arbeit, abgesagt); „veröffentlicht“ gibt es nur über 05, die Version bleibt fest (Festlegung 5). Geschrieben wird erst nach dem Diff (D8).
  - Prüfung: standard · Komponententest ändert jedes Feld, sieht den Diff und einen Aufruf mit genau diesen Feldern · manual
- [ ] Ein abgesagtes Release steht unter „Abgeschlossen“, lässt sich dort wieder auf geplant setzen und ist solange kein Ziel beim Einplanen (D13).
  - Prüfung: standard · Komponententest: absagen, in der Liste sehen, wieder auf geplant setzen · manual
- [ ] Ein ungültiges Datum lässt sich nicht speichern; meldet der Hauptprozess `changed`, bleibt die Eingabe erhalten und der neue Stand wird gezeigt (D8).
  - Prüfung: standard · Komponententests für ungültiges Datum und `changed` · manual
- [ ] Reine Funktionen in `src/shared/` nennen die Risiken eines offenen Releases: Zieldatum überschritten, Zahl der blockierten Tickets (ein Ticket aus `Blocked by` ist nicht erledigt, auch aus einem anderen Bereich), Zahl der Tickets in zwei offenen Releases (Festlegung 14).
  - Prüfung: standard · Unit-Tests je Risiko, mit Datum heute, gestern und leer, und einem Blocker in einem anderen Bereich · manual
- [ ] Die Seite nennt jedes Risiko als Wort mit Zahl („überfällig seit 3 Tagen“, „2 blockiert“, „1 in 2 Releases“) und die betroffenen Tickets; die Bahn nennt Datum und blockierte Tickets. Ohne Risiko steht nichts da. Farbe nach `DESIGN.md`: Bernstein nur mit Wort.
  - Prüfung: standard · Komponententests mit und ohne Risiken · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/de/` und `src/shared/i18n/en/`, keine Erklärtexte; Status immer auch als Wort.
  - Prüfung: standard · Katalogtests bestehen, beide Sprachen ohne Lücke · manual
- [ ] Seite und Bahn sind in der echten App gegen den Clickdummy geprüft.
  - Prüfung: review · Screenshots eines überfälligen und eines abgesagten Releases unter `## Comments` · manual
- [ ] `npm run check:fast`, `npm run quality:change` und die CI des Pull Requests sind grün.
  - Prüfung: standard · grüner CI-Lauf des Commits unter `## Comments` · manual

## Comments

- 2026-12-24 · Geschnitten nach Runde 1 des Clickdummys (D14 bis D28); vom Nutzer zum Bau freigegeben („Alles Baubare“).
