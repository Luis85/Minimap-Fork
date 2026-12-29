# Kanal zwischen Sessions

Ordner `.scratch/<bereich>/koordination/` im Worktree, in dem gebaut wird. Je Session eine Datei, die nur sie schreibt; alle lesen alle. `npm run lagebild` liest die fett gesetzten Stellen, darum genau so schreiben.

| Datei | Schreibt | Inhalt |
| --- | --- | --- |
| `projektleitung.md` | Produktmanagement | Reihenfolge, wer welchen Pull Request führt, Antworten des Nutzers, Regeln, Antworten an Feedback |
| `feedback.md` | Support (`support-users`) | Meldungen `FB-001`, Nutzerprobleme `NP-001`; Format in `.claude/skills/support-users/references/feedback.md` |
| `umsetzung.md` | Umsetzung | Stand, Fragen an den Nutzer |
| `integration.md` | Integration Manager (`integrate-stack`) | Reihenfolge im PR-Stapel, Übertragspause, Lieferungen, Aufträge |
| `architektur.md` | Solution Architektur (`steer-architecture`) | Nächste Schritte zur Zielarchitektur, Abstimmung, Fragen; liegt unter `.scratch/architecture/koordination/` |
| `lieferung-<nr>.md` | Delivery Manager (`deliver-pr`) | Weg eines Pull Requests nach `main`, Inkremente, Entscheidungen |

```markdown
**In Arbeit:** 121

## Reihenfolge für die Umsetzung

| Nr. | Ticket | Freigabe |
| --- | --- | --- |
| 1 | remote-control/121: App aktualisiert sich bei Ruhe | freigegeben |

## Fragen an den Nutzer

1. Eine Frage je Punkt, mit Empfehlung. Ohne Fragen steht hier „Keine.“
```

Antworten an den Support stehen in `projektleitung.md` als Zeile je Nutzerproblem; nur diese vier Wörter zählen als Antwort:

```markdown
| Problem | Antwort | Grund |
| --- | --- | --- |
| NP-001 | angenommen | verliert Arbeit, kommt als Nächstes |
| NP-002 | Rückfrage | Tritt es nur beim ersten Öffnen auf? |
```

`angenommen`, `verschoben`, `abgelehnt` oder `Rückfrage`.

- `feedback.md` gibt es einmal, unter `.scratch/support/koordination/`; die übrigen liegen beim Bereich, an dem gebaut wird.
- Vor jedem Schreiben neu lesen und nur die eigene Datei ändern.
- Code, Commits und Push macht nur die Umsetzung, auch wenn das Produktmanagement sie als eigenes Team führt. Sie nimmt die Kanaldateien mit auf.
- Gebaut wird nur, was `ready-for-agent` ist und in der Reihenfolge steht. Feedback legt Tickets mit `needs-triage` an.
- **Eine Datei weckt niemanden.** Eine Session im Terminal kann im Hintergrund auf eine Änderung warten; ein Chat in der App kann das nicht. Wer nicht warten kann, braucht einen Anstoß vom Nutzer; das sagt der Lagebericht.
- Prozesse anderer Sessions beenden oder in ihr Terminal schreiben: nur mit Zusage für genau diesen Fall.
- Das Repository kann öffentlich sein: keine Zugangsdaten, privaten Inhalte oder Namen Dritter.
