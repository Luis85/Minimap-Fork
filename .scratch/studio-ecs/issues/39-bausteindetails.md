---
stage: build
---

# 39: Eigenschaften und Aktionen im Detail untersuchen

**What to build:** Jede Komponente und jedes System hat eine eigene adressierbare Detailansicht unter Eigenschaften beziehungsweise Aktionen. Die technische Ansicht ergänzt den kanonischen Typ.

**Type:** task

**Plan:** [Entscheidungen D1, D3](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 10, 37

**Status:** ready-for-agent

## Umsetzungsschnitt

Jede einzelne Komponente unter Eigenschaften und jedes System unter Aktionen direkt adressierbar machen. Verwendungen in beide Richtungen auflösen. Bei fehlender Erweiterung den Verweis erhalten und keine Ausführung anbieten.

## Abnahmekriterien

- [ ] Von einer Eigenschaft führen Verweise zu nutzenden Objekten, Systemen und Testfällen. Von einer Aktion sind Ein- und Ausgaben, Ereignisse, Wirkungen und Eigentümer erreichbar.
  - Prüfung: standard · Der Weg von Status zur Freigabe und zurück bleibt durchgängig · studio
- [ ] An einer fehlenden oder veralteten Definition bleibt die Herkunft sichtbar. Rückkehr erhält Objekt, Eintrag und Filter. Beispieldaten sind erkennbar.
  - Prüfung: standard · Eine fehlende Aktion wird mit Herkunft angezeigt · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Rundgang von Kundenanfrage über Status zur Freigabeaktion und zurück, zusätzlich nur mit Tastatur · studio

## Comments

21.12.2026 · f33990595 und 857a4cac9 · Eigenschaft, Aktion, Beispiel und Benutzerdefinition haben getrennte Detailseiten in der Bibliothek. Der technische Name steht hinter der technischen Ansicht.

21.12.2026 · Übergabe an den Autopilot. Detail und Rückweg über stabile Bezüge.
