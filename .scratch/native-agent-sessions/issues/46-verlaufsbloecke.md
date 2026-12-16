# 46: Verlauf um typisierte Inhaltsblöcke ergänzen

**What to build:** Die vorhandene Timeline zeigt strukturierte Inhalte, ohne die Zuordnung zum Nutzerauftrag oder die Sprechblasen zu verlieren.

**Type:** task

**Blocked by:**

**Status:** needs-triage

[Entwurf und Prüffälle](../../agent-driven-interactions/specs/chatverlauf.md) · [Prüfrundgang](../../agent-driven-interactions/prototype/auswahlseiten/README.md)

## Abnahmekriterien

- [ ] Nutzerbeiträge stehen rechts, Antworten und Ergebnisse auf der Leseachse. Bestehende Zitate, Anhänge, Suche, Wiederholung und Abzweigen bleiben erreichbar.
- [ ] Valibot prüft Fremddaten. Eine unbekannte Variante fällt auf lesbaren Text zurück. Markdown, Code, Mathematik und Diagramme haben sichere Darstellungen oder explizite Rückfälle.
- [ ] Tests prüfen Duplikate, verspätete Deltas, Abbruch, Sessionwechsel und Wiederöffnung. Historische Beiträge können keine Aktionen eines anderen Laufs auslösen.

## Comments
