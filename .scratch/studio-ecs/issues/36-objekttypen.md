# 36: Objekttypen und Eigenschaften ohne Code definieren

**What to build:** Designer beschreiben ein Objekt in eigenen Worten. Im Studio lassen sich benannte Eigenschaften für Text, Zahl, Datum, Status und Verweis anlegen und sortieren.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 02, 04, 09

**Status:** needs-triage

## Abnahmekriterien

- [ ] Eine Kundenanfrage erhält Absender, Frist und Status. Doppelte Feldnamen, fehlende Pflichtwerte und unerlaubte Verweise werden am Feld erklärt.
  - Prüfung: standard · Fehler stehen an den betroffenen Feldern · studio
- [ ] Eine Umbenennung behält die Feldkennung. Bei inkompatiblen Änderungen zeigt die Vorschau betroffene Einträge und verlangt eine Entscheidung zur Migration.
  - Prüfung: standard · Nach Umbenennung bleiben vorhandene Werte lesbar · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Test mit zwei Objekttypen, einem Querverweis und bestehender Instanz vor der Feldänderung · studio

## Comments
