# 24: Visualisierung aus der Produktidee vorschlagen

**What to build:** Eine freie Idee und eine ausdrückliche Kontextauswahl erzeugen einen strukturierten Agentenvorschlag mit Modellbezügen, offenen Annahmen und Vorschau.

**Type:** task

**Plan:** [Entscheidungen D1, D5, D9](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 04, 10, 13

**Status:** needs-triage

## Umsetzungsschnitt

Die bestehende Ideation im Studio mit einem typisierten Vorschlag für die gewählte Modellbasis verbinden. Nur das jüngste Ergebnis darf die Vorschau ändern. Die Tests liefern zeitversetzte Antworten über einen Fake. Kein Zugriff auf unbestätigten Projektkontext.

## Abnahmekriterien

- [ ] Weiteres Tippen entwertet ältere Antworten. Der Agent liest nur bestätigte Quellen. Kein Vorschlag startet Agentenarbeit außerhalb des Entwurfs.
  - Prüfung: standard · Die ältere Antwort ändert die aktuelle Vorschau nicht · studio
- [ ] Übernehmen, teilweise Übernahme, Verwerfen und Rücknahme zeigen den Unterschied zur Ausgangsfassung. Ein Konflikt lässt die Auswahl erhalten.
  - Prüfung: standard · Verwerfen belässt Modell und Auswahl im Ausgangszustand · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Test mit zwei vertauschten Antworten, ungültigem Vorschlag und privater Quelle · studio

## Comments
