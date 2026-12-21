---
stage: build
---

# 37: Index und Detailseite automatisch erzeugen

**What to build:** Jeder eingebaute, importierte oder selbst angelegte Objekttyp erhält dieselbe Detailseite mit Index der tatsächlich vorhandenen und erlaubten Instanzen.

**Type:** task

**Plan:** [Entscheidungen D1, D2](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 03, 36

**Status:** ready-for-agent

## Umsetzungsschnitt

Aus den registrierten Schemas jedes Typs dieselbe lesende Index- und Detailansicht erzeugen. Zuordnung nach Typ und Umgebung. Bei Rechteentzug Treffer, Zähler und Verlauf neu berechnen. Sortierung bei gleichem Titel stabil über ID. Neue Typen sind ohne zusätzliche Modulkodierung indexierbar.

## Abnahmekriterien

- [ ] Ein leerer Index bietet Anlegen an. Suche, Filter und Sortierung finden einen Eintrag unter 1.000 Objekten. Der Rückweg stellt Auswahl und Position wieder her.
  - Prüfung: standard · Die Suche findet den erwarteten Eintrag und erhält den Filter · studio
- [ ] Detailansicht und Index zeigen dieselbe Revision. Ein Rechtewechsel entfernt die gesperrte Instanz auch aus Suche, Zählung und Verlauf.
  - Prüfung: standard · Nach Widerruf bleibt kein Rückschluss über die Anzahl · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Test mit zwei Umgebungen, gleichen Namen, leerem Index und Rechtewechsel während der Anzeige · studio

## Comments

21.12.2026 · 945f90d5e · Der Index filtert aus zugelassenen Instanzen. Test mit 1000 Einträgen und Rechteentzug. Das gemeinsame Schreibrecht über den Operationskatalog gehört zu 38.

21.12.2026 · Übergabe an den Autopilot. Index aus freigegebenen Typen und Daten.
