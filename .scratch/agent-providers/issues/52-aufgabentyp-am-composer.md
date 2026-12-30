# 52: Aufgabentyp am Composer sehen und ändern

**What to build:** Am Composer steht der Aufgabentyp als Wort; ein freier Prompt gilt als „Umsetzen“, bis der Nutzer etwas anderes wählt.

**Type:** task

**Blocked by:** 50

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen E408, E409 · [ADR 0069](../../../docs/adr/0069-model-router-im-kern.md)

**Anforderungen:** A29

Minimap rät den Typ nicht mit einem Modell.

## Abnahmekriterien

- [ ] Ohne Wahl des Nutzers ist der Typ „Umsetzen“, sichtbar vor dem Senden.
  - Prüfung: standard · Komponententest
- [ ] Der Nutzer ändert den Typ mit Maus und Tastatur und sieht den gewählten Anbieter mit Grund.
  - Prüfung: standard · Komponententest; Live-Prüfung
- [ ] Vor der Wahl des Anbieters geht kein Text des Prompts an ein Modell.
  - Prüfung: critical · Test: Fake-Anbieter ohne Aufruf
- [ ] Texte aus dem Katalog, deutsch und englisch.
  - Prüfung: review · Diff

## Comments
