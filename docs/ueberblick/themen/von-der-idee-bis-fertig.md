---
title: "Von der Idee bis fertig"
revision: 72fe200df
sources:
  - docs/wertstrom.md
  - docs/agents/issue-tracker.md
  - DEFINITION_OF_DONE.md
---

# Von der Idee bis fertig

**Eine Idee wird zu einem Ticket, ein Agent baut es, die Technik prüft es, und fertig ist es erst, wenn du es abnimmst.**

```mermaid
flowchart LR
  I["Idee"] --> T["Ticket: Was soll gehen?"]
  T --> B["Ein Agent baut es"]
  B --> P["Automatische Prüfung"]
  P -->|"rot"| B
  P -->|"grün"| D["Du nimmst ab"]
  D -->|"passt noch nicht"| B
  D -->|"passt"| F["Fertig"]
```

Es ist wie beim Handwerker: Du sagst, was du brauchst, er baut und prüft es selbst, aber die Abnahme unterschreibst du.

## Wo du entscheidest

- **Am Anfang:** was gebaut wird und warum. Das steht in der [Roadmap](../roadmap.md).
- **Am Ende:** ob es passt. Nur du schließt ein Ticket; ein Agent legt es dir in die Spalte „Verify“.
- **Dazwischen**, wenn viel daran hängt: Der [Wertstrom](../../wertstrom.md) hat dafür elf feste Stellen, G1 bis G11. Eine kleine Korrektur überspringt die meisten.

## Was oft verwirrt

- **Gebaut ist nicht fertig.** Ein Ticket in „Verify“ läuft vielleicht schon in Minimap, aber niemand hat gesagt, dass es passt.
- **Gemergt ist nicht abgenommen.** Ein Pull Request bringt den Code ins Produkt; die Tickets darin warten weiter auf dich.
