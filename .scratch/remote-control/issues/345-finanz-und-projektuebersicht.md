# 345: Kosten nach Projekten und für die Finanzen aufschlüsseln

**What to build:** Eine Übersicht über alle Projekte zeigt Kosten je Monat, Projekt, Anbieter und Modell und lässt sich für die Buchhaltung exportieren.

**Type:** task

**Blocked by:** 343

**Status:** needs-triage

Meldung: FB-129 · Verwandt: kosten/03 und kosten/08 (Preise), kosten/06 (Übersicht), kosten/09 (Momentaufnahme fürs Team), agent-providers/31 (Abo, Kontingente), 344

Plan: [Kosten und Analytics](../../kosten/spec.md)

## Anlass

Der Nutzer am 28.12.2026: „Wir wollen […] Finance und Projekt Breakdowns anbieten können“ (ganzes Zitat in 343)

**Nutzen:** Kosten lassen sich einem Projekt zuordnen, weitergeben und über Monate vergleichen.

## Befund

**Belegt** (nur gelesen):

- Kostenbuch und Kostenseite gelten je Projekt. Eine Sicht über alle Projekte gibt es nicht.
- Export gibt es als CSV je Seite.
- Beträge sind geschätzt nach API-Preisen oder vom Anbieter gemeldet. Wer ein Abo nutzt, zahlt diesen Betrag nicht; die tatsächlichen Kosten eines Abos kennt Minimap nicht.

## Offene Entscheidung

Was gilt bei einem Abo als Kosten? **a)** nur der Gegenwert nach API-Preisen, deutlich so benannt; **b)** zusätzlich der bezahlte Monatsbetrag, den der Nutzer einträgt und der nach Verbrauch auf die Projekte verteilt wird. Annahme bis zur Antwort: a.

## Abnahmekriterien

- [ ] Vor dem Bau zeigt ein Clickdummy Übersicht und Export; der Nutzer bestätigt ihn.
  - Prüfung: critical · Nutzer
- [ ] Die Übersicht zeigt alle Projekte des Rechners mit Kosten, Token, Turns und Anteil am Ganzen, für Monat, Quartal und freien Zeitraum, mit Vergleich zum vorigen Zeitraum.
  - Prüfung: standard · Komponententest, Unit-Test der Summen · Nutzer
- [ ] Jedes Projekt lässt sich nach Epic, Feature, Anbieter, Modell und Auslöser aufschlüsseln. „Ohne Zuordnung“ steht als eigene Zeile da.
  - Prüfung: standard · Komponententest
- [ ] Abo und Abrechnung nach Verbrauch stehen getrennt. Ein Gegenwert ist nie als bezahlter Betrag bezeichnet.
  - Prüfung: critical · Komponententest, Texte auf Deutsch und Englisch
- [ ] Ein abgeschlossener Monat ändert sich nicht, wenn sich später Preise ändern; wer neu rechnet, sieht das am Stand der Preise.
  - Prüfung: critical · Unit-Test
- [ ] Der Export als CSV enthält je Zeile Monat, Projekt, Anbieter, Modell, Token je Art, Betrag, Währung und Art des Betrags. Wahlweise geht er bis auf den Turn. Summen in Export und Ansicht sind gleich.
  - Prüfung: critical · Unit-Test
- [ ] Der Export enthält keine Inhalte, Titel, Pfade oder Kontonamen und entsteht nur auf Klick.
  - Prüfung: critical · Vertragstest
- [ ] Es gibt keine Auswertung je Person.
  - Prüfung: review

## Comments

- 28.12.2026, Feedback: Das letzte Kriterium übernimmt die Entscheidung des Nutzers vom 22.12.2026 aus den Entwicklungsmetriken. Budgets und Warnungen sind laut Spezifikation der Kosten nicht vorgesehen und hier nicht enthalten.
- 28.12.2026, Projektleitung: Angenommen, wartet auf den Umbau der Architektur und den neuen Session-Kern. Zieht bei der neuen Planung nach `kosten` um; bis dahin bleibt es hier, damit keine Nummern springen.
