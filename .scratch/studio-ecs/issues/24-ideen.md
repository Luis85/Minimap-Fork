---
stage: build
---

# 24: Visualisierung aus der Produktidee vorschlagen

**What to build:** Eine freie Idee und eine ausdrückliche Kontextauswahl erzeugen einen strukturierten Agentenvorschlag mit Modellbezügen, offenen Annahmen und Vorschau.

**Type:** task

**Plan:** [Entscheidungen D1, D5, D9, D16](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 04, 10, 13

**Status:** ready-for-agent

## Umsetzungsschnitt

Die bestehende Ideation im Studio mit einem typisierten Vorschlag für die gewählte Modellbasis verbinden. Nur das jüngste Ergebnis darf die Vorschau ändern. Die Tests liefern zeitversetzte Antworten über einen Fake. Kein Zugriff auf unbestätigten Projektkontext. Für 26 den lokalen Vergleich zweier Vorschläge über 04 vorbereiten. Beide nennen Verfasser, Rolle, Ziel, Basisrevision und Änderung. Die Auswahl des zweiten bleibt nach dem Konflikt zur erneuten Prüfung erhalten. Keine Zustellung oder verteilte Übernahme.

## Abnahmekriterien

- [ ] Weiteres Tippen entwertet ältere Antworten. Der Agent liest nur bestätigte Quellen. Kein Vorschlag startet Agentenarbeit außerhalb des Entwurfs.
  - Prüfung: standard · Die ältere Antwort ändert die aktuelle Vorschau nicht · studio
- [ ] Übernehmen, teilweise Übernahme, Verwerfen und Rücknahme zeigen den Unterschied zur Ausgangsfassung. Zwei lokale Vorschläge zur gleichen Revision sind mit Verfasser, Rolle, Ziel und Änderung vergleichbar. Nach Übernahme des ersten bleibt der zweite ohne erneute Anwendung zur Prüfung ausgewählt.
  - Prüfung: standard · Zwei lokale Vorschläge ändern den Stand nur einmal. Der zweite bleibt bei Konflikt ausgewählt · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Test mit zwei vertauschten Antworten, ungültigem Vorschlag und privater Quelle · studio

## Comments

21.12.2026 · bb998bd02, 0da893efc und cb5e92581 · Zwei lokale Vorschläge über die Studio-Idee vergleichen. Optional nach ausdrücklicher Freigabe Claude im isolierten Einmallauf anfragen. Der Dialog nennt die vollständigen Nutzdaten. Keinen gewöhnlichen Projektlauf als Ersatz starten. Die Adapterprüfung verwendet zeitversetzte Antworten und einen Testanbieter. Keine Teamübergabe und kein echter Anbieteraufruf in der Prüfung.

21.12.2026 · Übergabe an den Autopilot. Modellantworten mit Testadapter reproduzierbar.
