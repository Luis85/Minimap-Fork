---
references:
  - .scratch/app-rahmen/specs/einstellungen-neu.md
  - .scratch/app-rahmen/prototype/einstellungen-neu/README.md
---

# 84: Einstellungen: ein Abschnitt zur Zeit, Gliederung mit Filter

**What to build:** Die Seite Einstellungen zeigt genau einen Abschnitt; die Gliederung in der Seitenleiste wählt ihn, zweistufig für Gruppen mit Unterpunkten, mit Filterfeld darüber. Ohne Gliederung (Seitenleiste eingeklappt oder schmal) stehen Filter und Auswahlfeld „Gruppe › Abschnitt“ oben auf der Seite. Strg+, (macOS Cmd+,) öffnet die Seite mit dem Fokus im Filter. Dazu das gemeinsame Gerüst: die Zeile (`SettingsRow`), sofort speichern mit einer Frist und Schreiben beim Verlassen, ungültige Zahlen als Wort.

**Type:** task

**Status:** ready-for-agent

## Ausgangslage

Plan: Entscheidungen 2, 3, 4, 7, 8, 16. Entwürfe zum Umzug nach `src/` (wie sie sind, Rezept `implement-ticket` Schritt 1): `Seite.vue`, `Gliederung.vue`, `SettingsRow.vue`, `abschnitte.ts`, `eintraege.ts`, `speichern.ts`, `tooltips.ts`, `einstellungen.css`, die Wörter aus `texte.ts` in den Katalog. Ersetzt werden `components/frame/SettingsPage.vue`, `SettingsOutline.vue`, `settings-groups.ts` und `components/settings/settings.css`. Im Clickdummy hängt der Rahmen (`Fenster.vue`) die Entwürfe per Teleport ein und fängt Strg+, ab; in der App gehören Seite und Gliederung an die Stellen der alten Komponenten, das Kürzel ins Register der Befehle (`src/shared/app-menu-commands.ts`, Menü).

Bis 85 bis 89 ihre Abschnitte liefern, zeigt jeder Abschnitt die heutigen Inhalte der alten Gruppen, damit nichts verloren geht.

## Abnahmekriterien

- [ ] Die Seite zeigt genau einen Abschnitt; `h1` als „Gruppe / Abschnitt“, für Abschnitte nur dieses Ordners „Dieser Ordner · <Name>“ rechts im Kopf (Unit-Test der Komponente)
- [ ] Die Gliederung listet die Gruppen; die Gruppe des gezeigten Abschnitts klappt ihre Unterpunkte auf, der gezeigte trägt `aria-current="page"`; jeder Eintrag ist ein eigener Tab-Stopp (Unit-Test)
- [ ] Ist die Gliederung nicht sichtbar, stehen Filter und ein Auswahlfeld mit „Gruppe › Abschnitt“ oben auf der Seite (Unit-Test)
- [ ] Filter: findet Einstellungen nach der Beschriftung ihrer Zeile, Enter öffnet den ersten Treffer, Pfeiltasten wandern durch die Treffer, Esc leert erst den Filter, nach der Wahl ist er leer; ohne Treffer „Keine Einstellung“; der Treffer springt zur Zeile und markiert sie kurz (Unit-Tests der reinen Logik als `*.node.test.ts` und der Komponente)
- [ ] Strg+, (macOS Cmd+,) öffnet die Seite und setzt den Fokus in den Filter, aus jeder Ansicht; das Kürzel steht im Register und im Menü (Unit-Test des Registers, bestehende Menütests grün)
- [ ] `useSaveSoon`: eine Frist für alle Abschnitte, beim Aushängen schreibt eine wartende Änderung sofort; ein ungültiges Zahlenfeld trägt `aria-invalid`, die Zeile nennt den Bereich als Wort, geschrieben wird nichts (Unit-Tests)
- [ ] Zeilen 44 px hoch, Bedienelement rechts, schmal (Container unter 520 px) gestapelt, ein Haken bleibt neben seiner Beschriftung (Unit-Test der Klassen oder E2E-Messung)
- [ ] Alle Texte aus dem Katalog de und en; keine erklärenden Sätze oder Tooltips
- [ ] E2E in `tests/e2e/fake/`: Strg+, öffnen, Filter tippen, mit Enter zur Zeile springen; Gliederung zu einem Unterpunkt
- [ ] `npm run check:fast`, betroffene E2E und `npm run quality:change` grün; CI grün

## Comments
