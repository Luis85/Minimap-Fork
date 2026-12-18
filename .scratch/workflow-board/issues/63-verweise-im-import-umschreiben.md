# 63: Verweise im Import umschreiben

**What to build:** Wikilinks im Text, die auf andere importierte Einträge zeigen (`[[Name]]`, `[[Name|Text]]`), werden beim Import zu relativen Markdown-Links auf die neue `spec.md` oder das neue Ticket; andere Wikilinks bleiben unverändert ([Spec](../specs/anforderungen-importieren.md), Offene Fragen).

**Type:** task

**Blocked by:** 60

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ein Wikilink auf einen importierten Eintrag öffnet nach dem Import das richtige Ticket oder Feature; Text nach `|` bleibt der Linktext.
  - Prüfung: standard · Unit-Test je Form, Klick im Board · manual
- [ ] Wikilinks auf nicht importierte Dateien, in Codeblöcken und im Abschnitt `## Herkunft` bleiben unverändert.
  - Prüfung: standard · Unit-Test · manual

## Comments
