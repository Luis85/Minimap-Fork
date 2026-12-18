---
stage: backlog
---
# 23: Eine Prüfung je Erweiterung und kein `provides` im Manifest

**What to build:** Zwei Mängel der Plugin-API beheben, die [25](25-ein-beschreiber-fuer-kern-und-nutzer.md) braucht: `checkPlugin` läuft einmal beim Eintrag in das Register statt in vier Ableitungen erneut, und das Manifest verliert das Feld `provides`, das niemand liest. Den Rest aus Befund 7 baut [34](34-aufraeumen-startfunktion-gruende-typenpaket.md). Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 7).

**Type:** task

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q15, Q22, Q27), [Architektur](../specs/architektur.md) §2, `docs/breaking-changes.md` §Erweiterungs-API.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. **`checkPlugin`** (`src/shared/plugins/define.ts:201`) läuft in 4 von 9 Ableitungen erneut: `contractOf`, `menuCommandsOf`, `uiCommandsOf` und `ribbonAreasOf` (`src/shared/plugins/registry.ts:140, 174, 208, 233`). Die übrigen prüfen nicht. Künftig prüft es einmal beim Eintrag in das Register: Kern-Erweiterungen beim Laden der Liste, Nutzer-Erweiterungen beim Hinzufügen (25). Die Ableitungen setzen eine geprüfte Liste voraus.
2. **`provides` im Manifest** (`src/shared/extension-api/manifest.ts:128`) liest niemand. Die Daten der Kern-Erweiterungen sagen ausdrücklich, dass es dort kein `provides` braucht (`src/shared/plugins/define.ts:139-144`); den Dienst nennt die `id`. Gestrichen wird nur das Feld im Manifest. `provides` der Haupt-Teile (`src/main/ipc/plugins/define.ts:65`, die Funktion, die den Dienst baut) bleibt, und Q22 bleibt wörtlich: „`provides`/`uses`“ meint dort Dienst und Nutzung, nicht zwei Felder im Manifest. Architektur §2 und `docs/erweiterungs-api.md` sagen das. Ob Fähigkeiten ein eigenes Feld bekommen, entscheidet [26](26-faehigkeiten-statt-einzel-haken.md) (Entscheidung 2).
3. Ein Manifest mit `provides` ist danach ungültig (`invalid-manifest`, Pfad `provides`), damit kein Autor sich auf ein Feld verlässt, das nichts tut. In 09 steht dazu ein Hinweis unter `## Comments`.

## Abnahmekriterien

- [ ] `checkPlugin` läuft einmal beim Eintrag in das Register: Kern beim Laden der Liste, Nutzer beim Hinzufügen. Keine Ableitung in `registry.ts` ruft es. Prüfweg: Grep nach `checkPlugin` in `src/shared/plugins/registry.ts` ohne Treffer; `tests/unit/shared/plugins/registry.test.ts` prüft eine ungültige ID beim Eintrag in das Register.
- [ ] `provides` steht nicht mehr im Schema des Manifests; ein Manifest mit dem Feld liefert `invalid-manifest` mit Pfad `provides`, und `validate_manifest` meldet denselben Pfad. Prüfweg: Unit-Test in `tests/unit/shared/extension-api/manifest.test.ts`.
- [ ] Architektur §2 zeigt in `definePlugin` kein `provides` in den Daten mehr, und `docs/erweiterungs-api.md` nennt `provides` nicht als Feld des Manifests. Prüfweg: Grep nach `provides: \[\]` in `.scratch/erweiterungen/specs/architektur.md` ohne Treffer; Grep nach `"provides"` in `docs/erweiterungs-api.md` und `packages/extension-api/template/extension.json` ohne Treffer.
- [ ] `docs/breaking-changes.md` nennt das gestrichene Feld mit Datum und Weg für bestehende Erweiterungen (Q27). Prüfweg: Grep nach „erweiterungen/23“ in `docs/breaking-changes.md`.

## Comments
