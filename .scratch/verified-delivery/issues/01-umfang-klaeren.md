# 01: Umfang von Prüfen und Abnehmen klären

**What to build:** Ein Grilling bestätigt oder ändert das Konzept des Epics „Prüfen und Abnehmen“ (Prüfliste, Änderungen prüfen, Abnahme mit Belegen) und entscheidet die offenen Fragen der Spezifikation.

**Type:** grilling

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die Git-Grenze ist entschieden; wird sie verschoben, ist `aenderungen-pruefen/01` (ADR und `PRODUCT.md`) freigegeben, sonst sind die Tickets des Bereichs angepasst.
- [ ] Ort und Format der Belege sind entschieden und in `docs/agents/issue-tracker.md` beschrieben, falls sie ins Ticket gehen (Umsetzung in 03).
- [ ] Der Begriff für Belege an Kriterien ist entschieden und im `GLOSSARY.md` festgehalten; ebenso **Prüfliste** und **Prüfnotiz**.
- [ ] Ob der Session-Status ein Wort für „zur Prüfung“ bekommt oder die Prüfung am Ticket hängt, ist entschieden (oder an den Clickdummy 02 übergeben).
- [ ] Ob es den Begriff **Lauf** gibt, ist entschieden (Vorschlag: nicht im ersten Schritt).
- [ ] Die Erfolgsmaße des Epics sind festgelegt.
- [ ] Die Entscheidungen stehen in `spec.md` der drei Bereiche; die Tickets sind angepasst, jedes mit Abnahmekriterien.

## Comments

- 2026-12-10, angelegt aus der Produktrecherche vom 2026-12-10, Research-IDs G03 bis G08 und G12, User Stories US01 und US02.
- 2026-12-14, erweitert auf das neue Epic `pruefen-und-abnehmen` mit den Bereichen `verified-delivery`, `aenderungen-pruefen` und `pruefliste`; Grundlage zusätzlich die Wissensbasis vom 2026-12-12 (UP-0003, UP-0018, OPP-0003, GAP-0002, GAP-0008, DEC-0006). Das Konzept steht als Vorschlag in `spec.md`.
