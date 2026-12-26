# Lieferakte

Eine Datei je Pull Request, `.scratch/<bereich>/koordination/lieferung-<nr>.md` auf seinem Head-Branch. Nur der Delivery Manager schreibt sie. Sie folgt den Regeln des Kanals (`.claude/skills/manage-product/references/kanal.md`): `npm run lagebild` liest „In Arbeit“ und „Fragen an den Nutzer“, darum genau so schreiben. Kein Protokoll: Erledigtes fällt weg, der Verlauf steht in Git.

```markdown
# Lieferung #391

**Nach dem Merge:** Was der Nutzer dann kann, in einem Satz.
**Stand:** unterwegs
**In Arbeit:** Inkrement 2
**Grenze:** höchstens … Kontingent oder Kosten; Rechner: …

## Weg nach main

| Hürde | Am Zug | Nächster Schritt |
| --- | --- | --- |
| #369 zuerst | Nutzer | Entscheidung über den Merge am … |

## Inkremente

| Nr. | Was es bringt | Wer baut | Stand |
| --- | --- | --- | --- |
| 1 | … | factory-worker, Paket 01 | geprüft, `abc1234567` |

## Fragen an den Nutzer

Keine.

## Entscheidungen des Nutzers

- 26.12.2026: Umfang ohne …, weil …

## Nicht geprüft

- macOS
```

- **Stand:** `unterwegs`, `wartet auf den Nutzer`, `bereit zum Merge` oder `geliefert`.
- Eine Zeile unter „Entscheidungen“ hält fest, was der Nutzer im Chat gesagt hat. Sie ersetzt sein Ja zum Merge nicht.
- Das Repository kann öffentlich sein: keine Kontonamen, Zugangsdaten, Pfade vom eigenen Rechner.
