# Integrationsakte

Eine Datei je Stapel, `.scratch/<bereich>/koordination/integration.md` neben den anderen Kanaldateien. Nur der Integration Manager schreibt sie. Sie folgt den Regeln des Kanals (`.claude/skills/manage-product/references/kanal.md`): `npm run lagebild` liest „In Arbeit“ und „Fragen an den Nutzer“, darum genau so schreiben. Kein Protokoll: Erledigtes fällt weg, der Verlauf steht in Git. Zahlen zu Abstand und CI gehören nicht hinein, die zeigt `npm run stapel` frisch.

```markdown
# Integration ab #369

**In Arbeit:** #384: #369 hineinholen (Umsetzung)
**Bezugspunkt:** #369 auf `<voller Commit>`
**Übertragspause:** ja, bis #384 grün ist

## Reihenfolge

| Nr. | Schritt | Wer | Beginnt, wenn |
| --- | --- | --- | --- |
| 1 | #369 in #384 mergen | Umsetzung | läuft |
| 2 | #384 in #372 aufgehen lassen | Integration, mit Ja des Nutzers | 1 grün ist |

## Aufträge

| An | Was | Fertig, wenn |
| --- | --- | --- |
| Umsetzung | #357 nachziehen, Lösungen aus #384 übernehmen | `stapel` nennt für #357 keinen Konflikt |

## Lieferungen

| Pull Request | Lieferant | Zuletzt übertragen | Wartet |
| --- | --- | --- | --- |
| #369 | Cloud, `pr-369/uebertrag` | `<Commit>` | keine |

## Fragen an den Nutzer

Keine.
```

- **Übertragspause:** `nein` oder `ja, bis …`; ohne Ende ist es keine Pause, sondern ein Hindernis.
- Ein Eintrag hier ersetzt das Ja des Nutzers zu einem Push oder Merge nie.
- Das Repository kann öffentlich sein: keine Kontonamen, Zugangsdaten, Pfade vom eigenen Rechner.
