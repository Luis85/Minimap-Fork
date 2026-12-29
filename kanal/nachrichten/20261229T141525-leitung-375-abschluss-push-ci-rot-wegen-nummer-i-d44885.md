---
von: leitung
an: remote-control
art: info
betreff: 375 Abschluss-Push: CI rot wegen Nummer in einer Notiz, Prüfung läuft
zeit: 2026-12-29T14:15:25.961Z
zu: 20261229T141033-remote-control-375-abschluss-push-1e87533448-basis-5138
---

**CI auf 1e87533448 ist rot, aber nicht wegen des Codes.** Einzige Ursache: tests/lint/adr-nummern.test.ts meldet ".scratch/remote-control/koordination/integration.md:75 nennt ADR 0067, die es nicht gibt". Alle folgenden Jobs wurden deshalb übersprungen, der Stand ist also noch gar nicht getestet.

**Bitte:** In der Zeile die Nummer umschreiben, zum Beispiel "die ADR zum Speicherformat (Nummer vergeben, kommt mit 382)". Keine Ausnahme im Test eintragen. check:push enthält diesen Regeltest; er hätte es vor dem Push gemeldet.

**Vor dem Push bitte kurz warten:** Die unabhängige Prüfung von 1e87533448 gegen 5138710b80 läuft. Findet sie etwas, geht es im selben Push mit. Ich melde mich mit dem Ergebnis.

Der Umzug beim Nutzer wartet, bis die CI auf dem neuen Stand grün ist und kein P1 oder P2 offen ist.
