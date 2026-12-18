---
stage: verify
---

# 03: Ablage, Lesen und Tokens der Designsysteme

**What to build:** Designsysteme als Ordner `.minimap/studio/design-systems/ds-<id>/` lesen, `DESIGN.md` mit Valibot prüfen, `tokens.css` erzeugen und den Standard in `design-systems.json` führen (D2, D3, D5, D10, D13, D20, D22).

**Type:** task

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [x] Ordner je Designsystem mit IDs nach S7; verknüpfte Datei (D13) als Verweis im Ordner; Fixtures unter `fixtures/design-systems/` (gültig, ungültig, verknüpft, neuere Fassung).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · alle Fixtures lesen sich wie erwartet · manual
- [x] Frontmatter-Prüfung nachsichtig: `name` und `colors` Pflicht, `typography`, `spacing`, `rounded`, `components` optional, unbekannte Schlüssel bleiben; ungültig ergibt einen Grund aus geschlossener Menge, nie eine Ausnahme (D20).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · jeder Fall liefert Wert oder Grund · manual
- [x] `tokens.css` deterministisch aus dem Frontmatter (`--ds-*`); bei ungültigen Tokens bleibt die letzte gute Datei (D10, D20).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · gleiche Eingabe gleiche Datei, ungültig ändert nichts · manual
- [x] `default` in `.minimap/studio/design-systems.json` lesen und schreiben, nur im Hauptprozess, mit `expect` auf den Hash (D3, S2).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · fremder Stand wird nie überschrieben · manual
- [x] Änderungen von außen an `DESIGN.md` werden beobachtet und erzeugen `tokens.css` neu (D5).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · Watcher-Ereignis führt zu neuer Datei · manual
- [x] Abweichung im Worktree der Session wird erkannt und mit Worktree-Namen gemeldet; maßgeblich bleibt der Ordner des Fensters (D22, D33).
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: test · Worktree-Stand ändert Liste und Tokens nicht · manual
- [x] Vertrag (`src/shared/contract/`) für Liste, Standard setzen und Ereignisse; Ergebnisse statt Ausnahmen.
  - Beleg: test · Unit-, Komponenten- und Routentests des Bereichs (Spezifikationsreview mit Datei:Zeile); npm test 1870 Dateien, 18222 bestanden · 1b68713d6
  - Prüfung: review · Gründe geschlossen, keine freien Texte · manual
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 1 (9edad8982, f7bdff093, 44c9bcc40; Merge e901f2541), Prüfung am Ende. Offen für 04: `worktreeOf` ist in der Produktion noch ein Platzhalter (Designsystem → Prototyp → Session).
- 2026-12-18: Ende des Laufs (implement-feature), Stand 1b68713d6. Ergebnisse, je Schritt einzeln, weil `npm run check` als Ganzes auf diesem Rechner (7 GB) am Speicher scheitert: `npm ls` und `format:check` grün; `npm test` 1870 Dateien, 18222 bestanden, 27 übersprungen (mit Lint-Regeln und Abdeckung); Typen (Hauptprozess, Oberfläche, E2E, scripts) grün; oxlint grün; ESLint auf den 161 geänderten Dateien grün (ganzes Repo braucht 6 GB, läuft in der CI); `build` und `budget` grün; `npm run quality` und `quality:change -- --base 2dacd0f12` ohne Befund; E2E fake 178 von 178 bestanden (zweimal, keine Flakes). Darum bleibt das Kriterium „`npm run check` grün“ offen, bis die CI den ganzen Lauf bestätigt. Drei Reviews (Spezifikation, Zusammenspiel, Standards) ohne P0; alle P1 behoben.

