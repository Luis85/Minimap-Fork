---
schema_version: 3
id: "pr-feature-produktmanagement-3981dd6"
title: "Produktmanagement: Lagebild, Vorlagen und Kanal zwischen Sessions"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-26T15:17:55.020Z"
blocked_by: []
arbeitsstand: null
branch: "feature/produktmanagement"
base: "main"
worktree: ".claude/worktrees/feature-produktmanagement"
created_at: "2026-12-26T15:17:55.020Z"
updated_at: "2026-12-26T15:17:55.020Z"
github: null
---

# Produktmanagement: Lagebild, Vorlagen und Kanal zwischen Sessions

`pr-feature-produktmanagement-3981dd6` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Ein Befehl zeigt in wenigen Sekunden, wie es um die Lieferung steht und was auffällt. Zwei Skills und ein Agent machen daraus Lageberichte, eine Reihenfolge für die Umsetzung und Entscheidungsvorlagen. Mehrere Sessions stimmen sich über Dateien ab, von denen jede nur einen Schreiber hat.

**Nutzen:** Wer viele Agenten nebeneinander steuert, sucht den Stand heute aus CI, Pull Requests und einzelnen Chats zusammen. Danach steht er auf einer Seite, und was nur ein Mensch entscheiden kann, liegt mit Belegen und Empfehlung bereit.

**Outcome:** Annahme – der Nutzer steuert die Arbeit vom Handy mit kurzen Antworten, ohne selbst in CI, Pull Requests oder Sessions nachzusehen. Der erste Lauf fand, dass 26 von 27 offenen Pull Requests an einem hängen.

```mermaid
flowchart LR
  F[Feedback] --> P[Produktmanagement]
  L[Lagebild: CI, PRs, Sessions] --> P
  P -->|Reihenfolge| U[Umsetzung]
  U -->|Stand, Fragen| P
  P -->|Bericht, Vorlage| N[Nutzer]
  N -->|Entscheidung| P
```

**Vorhaben:** neben der Roadmap

## Tickets

Keine; Auftrag des Nutzers vom 26.12.2026.

## Von Hand prüfen

- `npm run lagebild` und `npm run lagebild -- --html` im Hauptordner aufrufen.
- Den Agenten „Produktmanagement“ in der Inbox ansehen und freigeben, dann nach der Lage fragen.

## Offen

- Der Agent wacht nicht von selbst auf; ein regelmäßiger Bericht braucht einen Autopiloten oder remote-control/124.
- Der freie Speicher ist nur unter Linux bekannt, sonst steht er unter „Nicht gelesen“.
- Der Agent arbeitet nur lesend und ist in der Inbox noch nicht ausprobiert.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `scripts/lagebild/`: Regeln (`lage.ts`), Kanaldateien (`kanal.ts`), Lesen (`lesen.ts`), Ausgabe (`ausgabe.ts`). Liest nur; scheitert eine Quelle, steht sie als Lücke da.
- Skills `manage-product` und `decision-brief`, Agent `.minimap/agents/product-manager.md`.
- `docs/entscheidungen/` ist neu, mit der ersten Entscheidung zum Weg nach main.
- Roadmap: „Von unterwegs weiterarbeiten“ nach „Jetzt“, „Agenten und Mensch arbeiten über Minimap zusammen“ nach „Danach“.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
