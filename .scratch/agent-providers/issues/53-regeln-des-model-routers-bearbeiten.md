# 53: Regeln des Model-Routers in den Einstellungen bearbeiten

**What to build:** In den Einstellungen steht eine Tabelle: je Aufgabentyp die bevorzugten Anbieter und Modelle in Reihenfolge, dazu der Schalter „lokal bleiben“.

**Type:** task

**Blocked by:** 48, 49

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen E407, E410 · [ADR 0069](../../../docs/adr/0069-model-router-im-kern.md)

**Anforderungen:** A29

Die Seite zeigt, welche Regel mitgeliefert ist und welche aus dem Projekt kommt.

## Abnahmekriterien

- [ ] Der Nutzer ändert die Reihenfolge je Aufgabentyp und stellt die mitgelieferte Regel wieder her.
  - Prüfung: standard · Komponententest
- [ ] Ist „lokal bleiben“ an, sind Cloud-Modelle als gesperrt benannt, nicht nur farblich.
  - Prüfung: standard · Komponententest
- [ ] Alles geht mit der Tastatur; Texte deutsch und englisch.
  - Prüfung: review · Live-Prüfung

## Comments
