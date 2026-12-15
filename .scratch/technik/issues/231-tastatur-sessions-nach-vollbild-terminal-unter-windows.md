# 231: Unter Windows fehlt nach dem Vollbild-Terminal die Überschrift „Sessions“

**What to build:** Unter Windows scheitert der E2E-Fall „führt aus dem Vollbild-Terminal mit jedem Kürzel zum Ziel, ohne dass die PTY etwas bekommt“ sporadisch: Nach Strg+Umschalt+R aus dem Vollbild-Terminal ist die Überschrift „Sessions“ nicht sichtbar.

**Type:** bug

**Status:** needs-triage

## Was passiert

Unter Windows scheitert der E2E-Fall „führt aus dem Vollbild-Terminal mit jedem Kürzel zum Ziel, ohne dass die PTY etwas bekommt“ sporadisch: Nach Strg+Umschalt+R aus dem Vollbild-Terminal ist die Überschrift „Sessions“ nicht sichtbar.

Der Fall heißt auf `main` „Mit der Tastatur durch die App (Feinschliff 13) › führt aus dem Vollbild-Terminal mit jedem Kürzel zum Ziel, ohne dass die PTY etwas bekommt“ (`tests/e2e/fake/15-tastatur.e2e.mjs`). Mit der Umstellung auf Journeys heißt er „Mit einer Session arbeiten › Aus dem Terminal mit Kürzeln weiter“ (Job 03, `kuerzel-aus-dem-terminal.e2e.mjs`). Er läuft nur unter Windows. Die Erwartung `expect(find('h1=Sessions')).toBeVisible()` läuft nach 10 s ab.

Als mögliche Auslöser genannt, noch nicht belegt: die Commits `d441e100` (Git-Leiste zeigt Diffs und Remote-Branches als Overlay über der Ansicht davor, ändert `src/renderer/src/frame/main-view.ts` und das Schließen mit Esc) und `eb4cc038` (Git-Leiste sucht den Checkout nach den Pfadregeln der Plattform).

## Was passieren sollte

Strg+Umschalt+R aus dem Vollbild-Terminal führt zurück ins Raster, und „Sessions“ ist sichtbar, unter Windows wie unter macOS, in jedem Durchgang des Flake-Laufs (technik/230).

## Schritte zum Nachstellen

1. Unter Windows: `npm run build:e2e`, dann den Fall mehrfach einzeln fahren, etwa `node tests/e2e/run.mjs --files=15` in einer Schleife, oder den Flake-Lauf (`flakes.yml`) für Windows starten.
2. Im gescheiterten Durchgang das Fehlerbild und das Renderer-Log unter `artifacts/e2e/run-*` lesen: Welche Ansicht liegt statt des Rasters vorn?

## Abnahmekriterien

- [ ] Die Ursache ist benannt und unter `## Comments` mit Beleg (Fehlerbild, Log oder Test) beschrieben.
- [ ] Ein Test reproduziert das Fehlerbild auf der niedrigsten Ebene, die es zeigt, und besteht nach der Behebung.
- [ ] Der Fall läuft in einem Flake-Lauf unter Windows mit mindestens 5 Durchgängen ohne Fehler; steht er bis dahin in `test.fixme`, nimmt dieses Ticket ihn wieder heraus.

## Comments
