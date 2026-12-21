# 01: Identität und Verweise je Umgebung

**What to build:** Ein Flow-Schritt bleibt über Umbenennung und Verschieben hinweg identifizierbar. Der Vertrag unterscheidet Objekt, Platzierung, Kopie und Revision.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Status:** needs-triage

## Abnahmekriterien

- [ ] Zwei Platzierungen verweisen auf S. Eine folgt Revision 8, die andere bleibt bei 7. Eine unabhängige Kopie bekommt eine neue Kennung.
  - Prüfung: standard · A und B zeigen 8 und 7 bei unveränderter Schrittkennung · manual
- [ ] Entfernen und Wiederverbinden einer Quelle erhält beide Positionen. Gleichnamige Objekte aus zwei Umgebungen werden nie zusammengelegt.
  - Prüfung: standard · Die zweite Umgebung erhält keine Verknüpfung · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Tabellentests zu S, A und B mit zwei Umgebungen und einer fehlenden Revision · manual

## Comments
