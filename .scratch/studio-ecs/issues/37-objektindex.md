# 37: Index und Detailseite automatisch erzeugen

**What to build:** Jeder eingebaute, importierte oder selbst angelegte Objekttyp erhält dieselbe Detailseite mit Index der tatsächlich vorhandenen und erlaubten Instanzen.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 36

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein leerer Index bietet Anlegen an. Suche, Filter und Sortierung finden einen Eintrag unter 1.000 Objekten. Der Rückweg stellt Auswahl und Position wieder her.
  - Prüfung: standard · Die Suche findet den erwarteten Eintrag und erhält den Filter · studio
- [ ] Detailansicht und Index zeigen dieselbe Revision. Ein Rechtewechsel entfernt die gesperrte Instanz auch aus Suche, Zählung und Verlauf.
  - Prüfung: standard · Nach Widerruf bleibt kein Rückschluss über die Anzahl · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Test mit zwei Umgebungen, gleichen Namen, leerem Index und Rechtewechsel während der Anzeige · studio

## Comments
