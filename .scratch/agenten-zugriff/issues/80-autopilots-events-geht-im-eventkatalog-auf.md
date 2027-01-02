# 80: `autopilots.events` geht im Eventkatalog auf

**What to build:** Ereignisse für Autopiloten schlägt ein Agent im Eventkatalog nach; `autopilots.events` bleibt nur für den Übergang.

**Type:** task

**Blocked by:** 79

**Status:** needs-triage

Plan: [Eventkatalog](../specs/ereigniskatalog.md) · Entscheidung K4

**Anforderungen:** A4

Entfernen braucht nach ADR 0034 eine neue Hauptnummer und eine ADR. Bis dahin liest `autopilots.events` aus dem Eventkatalog.

## Abnahmekriterien

- [ ] `autopilots.events` hat keine eigene Liste mehr und antwortet in seiner heutigen Form.
  - Prüfung: critical · bestehende Tests bleiben grün
- [ ] Seine Beschreibung nennt es veraltet und verweist auf `events.list` mit Verwendung `autopilot`.
  - Prüfung: standard · Test
- [ ] Die Beschreibungen von `autopilots.propose` und `chat.subscribe`, die Skills und `docs/workflows.md` nennen den neuen Weg.
  - Prüfung: standard · Suche ohne Treffer außerhalb der Operation selbst
- [ ] Der geplante Wegfall steht in `docs/breaking-changes.md`.
  - Prüfung: review · Diff

## Comments
