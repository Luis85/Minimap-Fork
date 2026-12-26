# Kanal zwischen Sessions

Ordner `.scratch/<bereich>/koordination/` im Worktree, in dem gebaut wird. Je Session eine Datei, die nur sie schreibt; alle lesen alle. `npm run lagebild` liest die fett gesetzten Stellen, darum genau so schreiben.

| Datei | Schreibt | Inhalt |
| --- | --- | --- |
| `projektleitung.md` | Produktmanagement | Reihenfolge, Antworten des Nutzers, Regeln, Antworten an Feedback |
| `feedback.md` | Feedback, Support | Meldungen mit Kennung `FB-001`, Fragen an die Projektleitung |
| `umsetzung.md` | Umsetzung | Stand, Fragen an den Nutzer |

```markdown
**In Arbeit:** 121

## Reihenfolge für die Umsetzung

| Nr. | Ticket | Freigabe |
| --- | --- | --- |
| 1 | remote-control/121: App aktualisiert sich bei Ruhe | freigegeben |

## Fragen an den Nutzer

1. Eine Frage je Punkt, mit Empfehlung. Ohne Fragen steht hier „Keine.“
```

- Vor jedem Schreiben neu lesen und nur die eigene Datei ändern.
- Code, Commits und Push macht nur die Umsetzung. Sie nimmt die Kanaldateien mit auf.
- Gebaut wird nur, was `ready-for-agent` ist und in der Reihenfolge steht. Feedback legt Tickets mit `needs-triage` an.
- **Eine Datei weckt niemanden.** Eine Session im Terminal kann im Hintergrund auf eine Änderung warten; ein Chat in der App kann das nicht. Wer nicht warten kann, braucht einen Anstoß vom Nutzer; das sagt der Lagebericht.
- Prozesse anderer Sessions beenden oder in ihr Terminal schreiben: nur mit Zusage für genau diesen Fall.
- Das Repository kann öffentlich sein: keine Zugangsdaten, privaten Inhalte oder Namen Dritter.
