# 43: Die Prüfung vor dem Push richtet sich nach dem Umfang

**What to build:** `npm run check:push` prüft bei gestapelten Pull Requests nur die eigenen Änderungen und läuft bei reiner Dokumentation kürzer.

**Type:** task

**Status:** needs-triage

Meldung: FB-073 (Feedback zu Remote Control, zwei Meldungen) · Verwandt: 31 (Prüfung vor dem Push)

## Anlass

- Ein Pull Request mit #369 als Basis: Gegen `main` zählt die Prüfung 2795 geänderte Dateien, gegen die richtige Basis 31.
- Ein Pull Request nur mit Markdown und `.minimap/workflow.json`: zwei volle Läufe mit 60,1 s und 61,9 s, davon 45,6 s und 47,2 s für oxlint. Zwei, weil die Akte ihre Nummer erst nach dem Öffnen bekommt.

**Nutzen:** Kürzere Wartezeit und weniger Speicher auf kleinen Rechnern, und keine Befunde aus fremden Änderungen.

## Befund

**Belegt** (nur gelesen):

- `check-push.mjs` ruft `changedFiles` ohne Basis auf und vergleicht darum mit `main`. `changedFiles` in `scripts/lib/change-scope.mjs` nimmt eine Basis schon an, und `quality:change` hat dafür `--base`. `check:push` kennt nur `--voll`.
- Format und oxlint laufen immer über alles. `touchesCode` in derselben Datei erkennt reine Dokumentation bereits.

**Gemeldet, nicht nachgemessen:** die Zahlen oben. Ein Lauf brach mit Exit 137 ab; ein Zusammenhang mit der Größe ist nicht belegt.

## Abnahmekriterien

- [ ] `npm run check:push -- --base <Ref>` vergleicht mit dieser Basis. Eine unbekannte Basis bricht mit klarer Meldung ab.
  - Prüfung: standard · Unit-Test
- [ ] Ohne Angabe nimmt die Prüfung die Basis aus der Akte des Pull Requests zum Branch, sonst `main`, und nennt sie in der ersten Zeile.
  - Prüfung: standard · Unit-Test je Fall
- [ ] Ändert der Branch nur Dokumentation, entfällt oxlint. Format und die Regeltests, die Dokumentation prüfen, laufen weiter.
  - Prüfung: critical · Test: ein Formatfehler und ein toter Verweis in Markdown machen die Prüfung rot
- [ ] Die Ausgabe nennt, was ausgelassen wurde und warum.
  - Prüfung: standard · Unit-Test
- [ ] Bei Änderungen am Code gegen `main` läuft dasselbe wie heute.
  - Prüfung: critical · vorhandene Tests bleiben grün

## Comments

- 27.12.2026, Feedback: Aus den Meldungen zweier anderer Sessions zusammengefasst, weil beide dieselbe Stelle ändern.
