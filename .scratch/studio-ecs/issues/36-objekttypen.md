---
stage: build
---

# 36: Objekttypen und Eigenschaften ohne Code definieren

**What to build:** Designer beschreiben ein Objekt in eigenen Worten. Im Studio lassen sich benannte Eigenschaften für Text, Zahl, Datum, Status und Verweis anlegen und sortieren.

**Type:** task

**Plan:** [Entscheidungen D1, D2, D3](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 02, 04, 09

**Status:** ready-for-agent

## Umsetzungsschnitt

Im Typeditor wird jeder Feldbezug durch eine stabile Kennung identifiziert. Text, Zahl, Datum, Status und Verweis bilden die erste geschlossene Typmenge. Kommagetrennte Namen aus dem Prototyp sind keine produktiven IDs. Umbenennung erhält Werte, ein verlustbehafteter Wechsel verlangt einen bestätigten Migrationsweg.

## Abnahmekriterien

- [ ] Eine Kundenanfrage erhält Absender, Frist und Status. Doppelte Feldnamen, fehlende Pflichtwerte und unerlaubte Verweise werden am Feld erklärt.
  - Prüfung: standard · Fehler stehen an den betroffenen Feldern · studio
- [ ] Eine Umbenennung behält die Feldkennung. Bei inkompatiblen Änderungen zeigt die Vorschau betroffene Einträge und verlangt eine Entscheidung zur Migration.
  - Prüfung: standard · Nach Umbenennung bleiben vorhandene Werte lesbar · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Test mit zwei Objekttypen, einem Querverweis und bestehender Instanz vor der Feldänderung · studio

## Comments

21.12.2026 · 9aad5d37d und 0da893efc · Eigenschaften behalten ihre Kennungen. Prüfung fremder Dokumente, Pflichtwerte und Migrationsvorschau im gemeinsamen Schema.

21.12.2026 · Übergabe an den Autopilot. Geschlossene Feldtypen und Migrationsvorschau.
