---
schema_version: 3
id: "pr-feature-architektur-kennzahlen-66a27a4"
title: "Kennzahlen im Architekturbericht"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-29T17:29:02.542Z"
blocked_by: []
arbeitsstand: null
branch: "feature/architektur-kennzahlen"
base: "main"
worktree: ".claude/worktrees/feature-architektur-kennzahlen"
created_at: "2026-12-29T17:29:02.542Z"
updated_at: "2026-12-29T17:29:02.542Z"
github: null
---

# Kennzahlen im Architekturbericht

`pr-feature-architektur-kennzahlen-66a27a4` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Der Architekturbericht bekommt Kennzahlen: Gesamtnote, lange Funktionen, Kopplung, komplexe und oft geänderte Dateien sowie Dateien aus verschiedenen Ordnern, die sich immer gemeinsam ändern. Jeder Bericht hält seine Werte fest, der nächste vergleicht damit.

**Nutzen:** Bisher zeigt der Bericht, welche Regel verletzt ist, aber nicht, wo Änderungen teuer sind. Die Kennzahlen zeigen, wo sich ein genauer Blick lohnt, und ob es besser oder schlechter wird.

**Outcome:** Annahme – Verbesserungspläne beginnen dort, wo Änderungen am meisten kosten. Erkennbar daran, dass Schritte im Plan auf eine Kennzahl verweisen und sie im nächsten Bericht besser ist.

**Vorhaben:** neben der Roadmap

## Tickets

Keine; Auftrag des Nutzers vom 29.12.2026, folgt auf #406.

## Von Hand prüfen

- `npm run architektur -- --metriken` aufrufen und den Abschnitt „Kennzahlen“ lesen.

## Offen

- Der Vergleich beginnt mit dem ersten Bericht, der die Zeile mit den Werten enthält.
- Die Kennzahlen sperren nichts, mit Absicht: Eine Gesamtnote lässt sich schönrechnen.
- Regeln ohne vollständige Prüfung in Rule Packs oder Tests überführen: eigener Schritt.
- Der Wechsel auf fallow 4 ändert womöglich die Form seines Berichts; der Befehl meldet das dann als Lücke.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `scripts/architektur/kennzahlen.ts` (Regeln, Ausgabe) und `messen.ts` (Aufruf von `fallow health`); keine neue Abhängigkeit.
- Die Werte stehen als Kommentar `<!-- kennzahlen: … -->` im Bericht unter `docs/review/`.
- Skill `steer-architecture`: Messen als Schritt der Konformitätsprüfung, Abschnitt in der Berichtsvorlage.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Zugehörige Unit-Tests: 191 von 191, Typen der neuen Dateien
- [x] `npm run quality:change`: kein sicherer neuer Befund
- [ ] `npm run check:push`: alles grün außer oxlint über das ganze Projekt, das der Rechner beendete (SIGKILL); für die eigenen Dateien grün
- [ ] `node tests/e2e/run.mjs --affected`: nicht gelaufen, an der App ändert sich nichts
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
