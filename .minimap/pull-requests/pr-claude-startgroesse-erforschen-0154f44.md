---
schema_version: 3
id: "pr-claude-startgroesse-erforschen-0154f44"
title: "Einstieg der Oberfläche verkleinern"
stage: "refinement"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-24T20:56:22.989Z"
blocked_by: []
arbeitsstand: null
branch: "claude/startgroesse-erforschen-cf143f"
base: "main"
worktree: ".claude/worktrees/startgroesse-erforschen-cf143f"
created_at: "2026-12-24T20:56:22.989Z"
updated_at: "2026-12-24T20:56:22.989Z"
github: null
---

# Einstieg der Oberfläche verkleinern

`pr-claude-startgroesse-erforschen-0154f44` · noch nicht auf GitHub · Stufe: refinement

## Worum es geht

**Was:** Minimap lädt vor dem ersten Bild nur noch die Texte, die die Startseite braucht. Alle anderen Texte kommen mit der ersten Ansicht, die sie zeigt. Bisher ist nur der Plan da, gebaut ist noch nichts.

**Nutzen:** Wer Minimap entwickelt, muss die erlaubte Startgröße nicht mehr bei fast jedem neuen Text anheben und trifft dort nicht mehr auf Merge-Konflikte. Für Nutzer ändert sich nichts Sichtbares.

**Outcome:** Der Einstieg schrumpft von 992.189 auf höchstens 425.000 Bytes, und das Budget steigt in den vier Wochen nach dem Merge höchstens einmal (seit dem 21. Dezember: 13 Änderungen). Ein schnellerer Start ist kein Ziel, die Messungen geben ihn nicht her.

```mermaid
flowchart LR
  subgraph Heute
    A["Start"] --> B["alle Texte, zwei Sprachen"] --> C["erstes Bild"]
  end
  subgraph Danach
    D["Start"] --> E["Texte der Startseite"] --> F["erstes Bild"] --> G["übrige Texte mit der ersten Ansicht"]
  end
```

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/performance/issues/07-budget-in-stufen.md` · offen
- `.scratch/performance/issues/08-texte-mit-einem-leser.md` · offen, wartet auf PR 333
- `.scratch/performance/issues/09-worker-nur-seine-texte.md` · offen
- `.scratch/performance/issues/10-texte-der-erweiterungen-loesen.md` · offen
- `.scratch/performance/issues/11-startseite-eigener-textzugang.md` · offen, nach 10
- `.scratch/performance/issues/12-textmodule-im-einstieg-pruefen.md` · offen, nach 07 und 11

## Von Hand prüfen

Noch nichts, es gibt nur Recherche und Plan.

## Offen

- Anforderungen (G3) und die Entscheidungen 4 bis 6 des Plans (G5) warten auf Bestätigung.
- Ob der Start auf einem ruhigen Rechner gleich schnell bleibt, ist erst nach dem Bau messbar.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Recherche: `.scratch/performance/research/einstieg-verkleinern/bericht.md`
- Plan: `.scratch/performance/specs/einstieg-verkleinern.md`
- Kein Produktcode geändert

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:push`
- [ ] `Entwurf grün` auf dem letzten Commit

</details>

## Kommentare
