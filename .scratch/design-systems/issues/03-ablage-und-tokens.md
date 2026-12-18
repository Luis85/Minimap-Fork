---
stage: build
---

# 03: Ablage, Lesen und Tokens der Designsysteme

**What to build:** Designsysteme als Ordner `.minimap/studio/design-systems/ds-<id>/` lesen, `DESIGN.md` mit Valibot prüfen, `tokens.css` erzeugen und den Standard in `design-systems.json` führen (D2, D3, D5, D10, D13, D20, D22).

**Type:** task

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [ ] Ordner je Designsystem mit IDs nach S7; verknüpfte Datei (D13) als Verweis im Ordner; Fixtures unter `fixtures/design-systems/` (gültig, ungültig, verknüpft, neuere Fassung).
  - Prüfung: test · alle Fixtures lesen sich wie erwartet · manual
- [ ] Frontmatter-Prüfung nachsichtig: `name` und `colors` Pflicht, `typography`, `spacing`, `rounded`, `components` optional, unbekannte Schlüssel bleiben; ungültig ergibt einen Grund aus geschlossener Menge, nie eine Ausnahme (D20).
  - Prüfung: test · jeder Fall liefert Wert oder Grund · manual
- [ ] `tokens.css` deterministisch aus dem Frontmatter (`--ds-*`); bei ungültigen Tokens bleibt die letzte gute Datei (D10, D20).
  - Prüfung: test · gleiche Eingabe gleiche Datei, ungültig ändert nichts · manual
- [ ] `default` in `.minimap/studio/design-systems.json` lesen und schreiben, nur im Hauptprozess, mit `expect` auf den Hash (D3, S2).
  - Prüfung: test · fremder Stand wird nie überschrieben · manual
- [ ] Änderungen von außen an `DESIGN.md` werden beobachtet und erzeugen `tokens.css` neu (D5).
  - Prüfung: test · Watcher-Ereignis führt zu neuer Datei · manual
- [ ] Abweichung im Worktree der Session wird erkannt und mit Worktree-Namen gemeldet; maßgeblich bleibt der Ordner des Fensters (D22, D33).
  - Prüfung: test · Worktree-Stand ändert Liste und Tokens nicht · manual
- [ ] Vertrag (`src/shared/contract/`) für Liste, Standard setzen und Ereignisse; Ergebnisse statt Ausnahmen.
  - Prüfung: review · Gründe geschlossen, keine freien Texte · manual
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 1 (9edad8982, f7bdff093, 44c9bcc40; Merge e901f2541), Prüfung am Ende. Offen für 04: `worktreeOf` ist in der Produktion noch ein Platzhalter (Designsystem → Prototyp → Session).
