# Architekturakte

Eine Datei, `.scratch/architecture/koordination/architektur.md`. Nur die Solution Architektur schreibt sie. Sie folgt den Regeln des Kanals (`.claude/skills/manage-product/references/kanal.md`): `npm run lagebild` liest „In Arbeit“ und „Fragen an den Nutzer“, darum genau so schreiben. Kein Protokoll: Erledigtes fällt weg. Ziel und Stand gehören ins Architekturdokument, Befunde in den Bericht.

```markdown
# Architektur

**In Arbeit:** geteilte-domaene/04 (Umsetzung)

## Nächste Schritte

| Nr. | Ziel | Tickets | Wer | Fertig, wenn |
| --- | --- | --- | --- | --- |
| 1 | Domäne kennt den Vertrag nicht | geteilte-domaene/04 | Umsetzung | die Regel im Linter schlägt bei einem neuen Import an |

## Abgestimmt

| Mit | Was | Stand |
| --- | --- | --- |
| Produktmanagement | Schritt 1 vor den nächsten Features | gefragt |

## Fragen an den Nutzer

Keine.
```

- Freigegeben ist ein Schritt erst, wenn seine Tickets `ready-for-agent` sind und in der Reihenfolge des Produktmanagements stehen.
- Das Repository kann öffentlich sein: keine Kontonamen, Zugangsdaten, Pfade vom eigenen Rechner.
