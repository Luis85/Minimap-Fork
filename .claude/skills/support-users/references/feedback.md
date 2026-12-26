# Die Datei `feedback.md`

Eine für das ganze Projekt, `.scratch/support/koordination/feedback.md`, damit jede Kennung nur einmal vorkommt. Nur der Support schreibt sie, das Produktmanagement antwortet in seiner `projektleitung.md` unter derselben Kennung. Es gelten die Regeln des Kanals (`.claude/skills/manage-product/references/kanal.md`). `npm run support` liest Tabelle, Überschriften und fette Felder und meldet, was es nicht lesen kann.

```markdown
# Feedback

**In Arbeit:** FB-002

## Meldungen

| Kennung | Eingang | Art | Kurz | Quelle | Stand |
| --- | --- | --- | --- | --- | --- |
| FB-001 | 2026-12-24 | Problem | Vorlage für Sessions wird nicht übernommen | #374 | beantwortet |
| FB-002 | 2026-12-26 | Frage | Laufen Sessions weiter, wenn das Fenster zu ist? | Chat | beantwortet |

## Nutzerprobleme

### NP-001 · Wer eine Vorlage wählt, startet trotzdem mit den alten Einstellungen

- **Wirkung:** kostet Zeit
- **Meldungen:** FB-001
- **Belegt:** Schritte, Fundstelle im Code, Version
- **Vermutet:** …
- **Umweg:** …
- **Vorschlag:** …
- **Stand:** gemeldet

## Fragen an den Nutzer

Keine.
```

- **Art:** `Frage`, `Problem`, `Beschwerde`, `Wunsch` oder `Lob`.
- **Wirkung:** `verliert Arbeit`, `blockiert`, `kostet Zeit` oder `stört`.
- **Stand einer Meldung** (das Gespräch): `neu`, `Antwort entworfen` (wartet auf das Ja zum Veröffentlichen), `Rückfrage gestellt`, `beantwortet` oder `gelöst`.
- **Stand eines Nutzerproblems** (der Vorgang beim Produktmanagement): `neu`, `gemeldet`, `beantwortet` (der Nutzer kennt die Antwort), `gelöst` oder `abgelehnt`.
- `gelöst` erst, wenn die Behebung veröffentlicht ist und der Nutzer es weiß.
- Kennungen werden nie neu vergeben. Erledigte Zeilen dürfen nach einem Release weg, der Verlauf steht in Git.
