# 15: Prüfungen des Plans und Urteil zu G2, G3 und G5

**What to build:** Der Plan wird ein drittes Mal unabhängig geprüft, dazu nach Qualitätsmerkmalen; danach gibt der Nutzer sein Urteil zu G2, G3 und G5.

**Type:** review

**Blocked by:** 13, 14

**Status:** ready-for-human

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Vorarbeit · Entscheidung 59

**Anforderungen:** A2, A7

Die Gates sind beim Schneiden offen (Entscheidung 59). Dieses Ticket blockiert jedes Bau-Ticket ab Stufe 1; Stufe 0 und der Versuch (Ticket 12) laufen vorher.

## Abnahmekriterien

- [ ] `review-plan` läuft in frischem Kontext mit den Schwerpunkten `problem` und `anforderungen`; der Bericht liegt unter `docs/review/`.
  - Prüfung: review · Bericht mit Urteil je Gate · manual
- [ ] `review-quality-attributes plan` läuft; der Bericht liegt unter `docs/review/`.
  - Prüfung: review · Bericht mit Befunden nach Schwere · manual
- [ ] Jeder Befund P0 ist mit einer Entscheidung des Nutzers beantwortet oder als Ticket geschnitten; betroffene Tickets sind nachgeführt.
  - Prüfung: review · Liste Befund → Entscheidung oder Ticket im Kommentar · manual
- [ ] Unter `## Gates` des Plans stehen G2, G3 und G5 mit Urteil, Datum und dem Nutzer als Entscheider.
  - Prüfung: critical · Der Nutzer trägt das Urteil selbst ein oder bestätigt es im Kommentar · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
