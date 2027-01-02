# 51: Ausfall und leeres Kontingent beim Model-Router

**What to build:** Fällt der gewählte Anbieter aus oder ist sein Kontingent leer, nimmt Minimap vor dem Start den nächsten erlaubten und sagt es als Satz.

**Type:** task

**Blocked by:** 50

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen E411 · [ADR 0069](../../../docs/adr/0069-model-router-im-kern.md)

**Anforderungen:** A29

Im laufenden Gespräch bleibt der Anbieter, weil ein Wechsel eine neue, verknüpfte Session bedeutet (E372).

## Abnahmekriterien

- [ ] Vor dem Start nimmt der Router den nächsten erlaubten Anbieter und zeigt den Wechsel als Satz.
  - Prüfung: critical · Test mit Fake-Anbieter
- [ ] Der Ersatz verletzt nie „lokal bleiben“.
  - Prüfung: critical · Test
- [ ] Wird der Ersatz je Aufruf bezahlt, fragt Minimap vorher. Läuft niemand mit, wartet die Aufgabe, und der Grund steht da.
  - Prüfung: critical · Test mit und ohne Nutzer
- [ ] Im laufenden Gespräch bietet Minimap eine neue, verknüpfte Session an und wechselt nicht selbst.
  - Prüfung: critical · Test

## Comments
