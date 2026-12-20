# 02: Ideen lesen

**What to build:** Minimap liest Ideen aus `.scratch/ideen/NN-slug.md` (Titel, Beschreibung, Status) und die Zeile `ideas:` in der `spec.md` eines Features, leitet *verfolgt* und *umgesetzt* ab und beschreibt das Format für Menschen und Agenten.

**Type:** task

**Plan:** Entscheidungen 7, 12, 13 und 24 der [Spec](../spec.md); [ADR 0036](../../../docs/adr/0036-ideen-und-pull-requests-in-markdown.md).

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ein Schema liest eine Idee (`title`, `description`, `**Status:**` mit `offen` oder `verworfen`); Ungültiges fällt auf Vorgaben zurück, eine unlesbare Datei fehlt nur selbst.
  - Prüfung: standard · Fixtures gültig, ohne Frontmatter, unbekannter Status, doppelte Nummer · manual
- [ ] `ideas:` in der `spec.md` wird gelesen wie `epic:`; eine Idee, die es nicht gibt, bleibt am Feature als unbekannt stehen und bricht nichts.
  - Prüfung: standard · Feature mit gültiger, fehlender und doppelter Idee · manual
- [ ] Der Status *verfolgt* (ein Feature nennt sie) und *umgesetzt* (alle ihre Features geschlossen) ist eine reine Funktion in `src/shared/`; *verworfen* gewinnt immer.
  - Prüfung: standard · Tabelle der Fälle in `fixtures/projektkarte/` · manual
- [ ] Das Board übergeht den Ordner `ideen/`: Er erscheint nicht als Feature im Feature Backlog.
  - Prüfung: standard · Board mit `.scratch/ideen/` zeigt kein Feature „ideen“ · manual
- [ ] `docs/agents/issue-tracker.md` beschreibt das Format der Idee und `ideas:` (Begriffe schon in `GLOSSARY.md`); die Vorlage von „Projekt einrichten“ bekommt dieselbe Beschreibung.
  - Prüfung: standard · Text entspricht ADR 0036 · manual
- [ ] Ideen werden über den Wächter des Ordners beobachtet; eine geänderte Idee erzeugt ein Ereignis des Katalogs (ADR 0027), kein eigenes Polling.
  - Prüfung: standard · Änderung von außen erreicht die Oberfläche · manual

## Comments

- 2026-12-20: Aus dem Grilling (Entscheidungen 7, 12, 13; [ADR 0036](../../../docs/adr/0036-ideen-und-pull-requests-in-markdown.md)).
- 2026-12-20: Übergabe an den Autopilot.
