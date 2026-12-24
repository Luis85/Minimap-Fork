# 44: Was nur der Mensch auslöst: Abweisung am Tor

**What to build:** Das Tor nimmt eine Operation mit dem Merkmal „nur der Mensch“ nur von `owner` an und weist sie für jeden anderen Aufrufer mit einem geschlossenen Grund ab, gleich mit welcher Stufe.

**Type:** task

**Blocked by:** 43, 40, 35

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 84, 85, 87, 107

**Anforderungen:** A3, A4, A23

## Abnahmekriterien

- [ ] Ein Aufrufer der Art `minimap-agent` oder `external` bekommt für eine Operation mit Merkmal einen eigenen geschlossenen Grund, auch mit der Stufe `control`.
  - Prüfung: critical · Test je Art und Stufe · manual
- [ ] Zugriff erteilen, eine Stufe heben, Client-Tokens anlegen und widerrufen sind Operationen mit Merkmal; das Fenster ruft sie durch das Tor, die alten Routen entfallen oder zeigen darauf.
  - Prüfung: standard · Bestehende Tests der Karte im Fenster und der Token-Verwaltung laufen · manual
- [ ] `catalog.list` zeigt Operationen mit Merkmal nur einem Aufrufer der Art `owner`.
  - Prüfung: standard · Test mit `owner` und `external` · manual
- [ ] Die Befehle `minimap token …` und `minimap stop` bleiben die benannte Ausnahme: Sie laufen an der Tür, nicht durch das Tor, und nur an einem interaktiven Terminal (A3).
  - Prüfung: review · Test: derselbe Befehl ohne interaktives Terminal wird abgewiesen · manual

## Comments
