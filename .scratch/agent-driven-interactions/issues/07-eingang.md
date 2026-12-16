# 07: Session und zentrale Übersicht verbinden

**What to build:** Session und zentrale Übersicht verbinden und das Ergebnis für Phase 2 (Session-Integration) nachweisen.

**Type:** task

**Blocked by:** 05

**Status:** needs-triage

Grundlage: [Q7–9, Q11–12, Q51–52, Q59–60](../specs/entscheidungen.md) · [Plan und Qualitätskriterien](../specs/umsetzung.md) · [Bedienung](../specs/bedienung.md)

[Fachregeln zur Leselast](../specs/fuehrung.md)

## Abnahmekriterien

- [ ] Ribbon zählt offene Entscheidungen ohne Informationen. Liste filtert nach Zeit, Session und Status und durchsucht Titel. Favoriten lassen sich lösen.
- [ ] Aktive Session ohne Eingabe öffnet die Seite. Hintergrund, Texteingabe und andere Statusgründe bleiben ungestört.
- [ ] Interaktiv darstellen, Terminalwechsel, Später, Maximieren und Rückkehr funktionieren mit mehreren offenen Fragen und Tastatur.
- [ ] Ein unterstützter Terminal-Link öffnet per Klick die verknüpfte Interaktion derselben Session. Nach der Antwort führt er zum Verlauf. Entwürfe bleiben erhalten.
- [ ] Fremde oder unbekannte Interaktionsziele öffnen weder eine andere Session noch eine externe Anwendung. Ohne Link bleibt der Einstieg im Sessionkopf erreichbar.
- [ ] Quiz und Bericht öffnen aus der Liste und der richtigen Session. Nur eine ausdrücklich verknüpfte offene Entscheidung erhöht den Zähler, auch bei mehreren Ansichten.
- [ ] Native Fragen, Grilling, Quiz und Bericht sind direkt im Chat bedienbar. Einklappen, freiwillige Großansicht und Übersicht verwenden einen gemeinsamen Zustand. Der Terminal-Link öffnet den richtigen Block, auch bei mehreren Fragen.

[Chatentwurf](../specs/chatverlauf.md)

## Comments
