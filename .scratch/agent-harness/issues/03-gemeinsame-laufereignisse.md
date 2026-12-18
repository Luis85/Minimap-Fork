# 03: Ein Katalog für Laufereignisse

**What to build:** Können Autopilot, Workflows, Agentenaufträge und Arbeitsstände ihre Läufe mit einem typisierten Ereigniskatalog und einem Journal beschreiben, statt jeder Bereich mit einem eigenen?

**Type:** research

**Status:** needs-triage

[B7 der Recherche](../research/freehand/uebernahme.md#übernahme-je-baustein) · ADR-Entwurf 0027 „Ereignisse als typisierter Strom mit Journal“ (Draft-PR #49) · M15-Ticket 62 (Draft-PR #100) · [workflows/12](../../workflows/issues/12-laufjournal-und-wiederaufnahme.md) · [always-on-agents/07](../../always-on-agents/issues/07-verlauf-der-laeufe.md) · [architecture/120](../../architecture/issues/120-logs-als-strom.md) · [ADR 0014](../../../docs/adr/0014-ausgaben-und-ereignisse-als-schemas.md)

## Abnahmekriterien

- [ ] Die Ereignisse der genannten Quellen sind in einer Tabelle gegenübergestellt: Name, Nutzlast, Zustellung, Aufbewahrung.
  - Prüfung: standard · jede Quelle mit Stand und Commit oder Branch · manual
- [ ] Ein Vorschlag für die Laufereignisse eines Agentenlaufs liegt vor: Start, Turn, Rückfrage, Freigabe, Grenze erreicht, Ende mit Ergebnis. Er nennt eine Schemaversion und die Regel, dass Leser unbekannte Felder ignorieren.
  - Prüfung: review · Vorschlag passt in den Katalog aus #49 oder benennt den Konflikt · manual
- [ ] Der Ereignisstrom aus #49 und die Ereigniszuordnung aus M15-Ticket 62 sind aufeinander bezogen: ein Katalog, ein `EventSink`, oder ein benannter Grund für zwei.
  - Prüfung: review · Ergebnis als Kommentar für beide PRs vorbereitet · manual
- [ ] Ergebnis und offene Fragen stehen in der Spec. Eine entschiedene Umsetzung bekommt ein eigenes Bauticket im zuständigen Bereich.
  - Prüfung: standard · Link vom Ergebnis zum Bauticket · manual

## Comments
