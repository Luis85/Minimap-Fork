---
stage: backlog
---
# 23: Aufräumen nach dem Review der Erweiterungs-Architektur

**What to build:** Kleine Mängel der Plugin-API beheben: eine Prüfung statt vier, eine Startfunktion statt zwei, ein Manifest und ein Plan, die zum Code passen, ein Typenpaket mit kleiner Reichweite und Listen, die nach `id` statt nach Reihenfolge zusammenpassen. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 7).

**Type:** task

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q15, Q22, Q23, Q27), [Architektur](../specs/architektur.md) §2 und §4, `docs/breaking-changes.md` §Erweiterungs-API.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. **`checkPlugin`** (`src/shared/plugins/define.ts:201`) läuft in 4 von 9 Ableitungen erneut: `contractOf`, `menuCommandsOf`, `uiCommandsOf` und `ribbonAreasOf` (`src/shared/plugins/registry.ts:140, 174, 208, 233`). Die übrigen prüfen nicht. Geprüft wird künftig einmal, dort, wo die Liste entsteht. Die Ableitungen setzen eine geprüfte Liste voraus.
2. **`startMainPlugins`** (`src/main/ipc/plugins/define.ts:210`) rufen nur Tests (`tests/unit/main/ipc/plugins/define.test.ts`, `probe.test.ts`). Die App startet über `switchMainPlugins` (`src/main/ipc/routes/all.ts:268`). Die Funktion fällt weg, die Tests nutzen den Schalter mit leerem `disabledPlugins`.
3. **`provides` im Manifest** (`src/shared/extension-api/manifest.ts:128`) liest niemand. Die Daten der Kern-Erweiterungen sagen ausdrücklich, dass es kein `provides` braucht (`src/shared/plugins/define.ts:139-144`), Q22 und Architektur §2 nennen es aber.
   Frage: Was geschieht mit `provides`?
   - (a) aus Manifest und Plan streichen;
   - (b) behalten, aber für die Fähigkeiten aus [26](26-faehigkeiten-statt-einzel-haken.md) reservieren: bis dahin macht ein nicht leeres `provides` das Manifest ungültig (`invalid-manifest`, Pfad `provides`);
   - (c) so lassen.
   Empfehlung: (a) aus dem Manifest streichen und Q22 auf `uses` kürzen, weil die Daten den Dienst nach der `id` benennen. (c) scheidet aus: Ein Feld, das angenommen und still übergangen wird, täuscht den Autor. (b) gilt nur, wenn der Nutzer in 26 (Entscheidung 2) Option (a) wählt, also `provides` für Fähigkeiten.
4. **Gründe des Abschaltens:** Architektur §4 nennt `crashed`, `load-failed`, `needs-dependency`, `untrusted`, `incompatible-version`. Der Code hat `crashed`, `load-failed`, `incompatible-version`, `invalid-manifest`, `reserved-id`, `too-slow` (`src/shared/plugins/failure.ts:9-16`). „braucht X“ ist ein Zustand (`needs` in `src/shared/plugins/order.ts`), „nicht vertraut“ einer der Vertrauensfrage. Der Plan folgt dem Code. (Die Gründe stehen in `src/shared/plugins/failure.ts`, nicht in `src/shared/failure.ts`; das ist der `FailureKind` der Session-Aktionen.)
5. **Typenpaket:** `packages/extension-api/index.d.ts:13-17` importiert aus `../../src/shared/`. Das ist Absicht: `scaffold_extension` schreibt die Pfade auf `./types/shared/` um (`src/main/adapters/extension-tools/vendor.ts:37-38`). Das Problem ist die Reichweite. Die erzeugten Deklarationen (`packages/extension-api/types/shared/`, 29 Dateien) tragen Typen des Kerns weiter, die nicht zur API v1 gehören. `api.d.ts` holt `TicketChange` aus `workflow/model.d.ts` (mit `check-plan` und `evidence`), `contract/client.d.ts` holt `HostInfo` und `Language`. Dazu liegen dort Dateien, die im Paket niemand importiert: `session.d.ts`, `commands.d.ts`, `git/*.d.ts` und `setup/model.d.ts` (Grep am 18. Dezember 2026). Die API bekommt eigene, schmale Typen an diesen Stellen, und der Erzeuger (`scripts/lib/extension-api-types.mjs`) schreibt nur, was `index.d.ts` erreicht.
6. **Drei Listen in gleicher Folge:** `corePlugins` (`src/shared/plugins/index.ts`), `mainPlugins` (`src/main/ipc/plugins/index.ts`) und `rendererPlugins` (`src/renderer/src/plugins/index.ts`) müssen in derselben Reihenfolge stehen, weil `MainPartsOf` und `RendererPartsOf` nach Index abbilden (`src/main/ipc/plugins/define.ts:88-90`, `src/renderer/src/plugins/define.ts:163`). Künftig passen Teile nach `id` zusammen: Ein Teil fehlt oder steht doppelt → Typfehler; die Folge zählt nur in `corePlugins`.

## Abnahmekriterien

- [ ] `checkPlugin` läuft genau einmal je Liste: in `corePlugins` beim Laden und für jede Liste, die ein Test baut. Keine Ableitung in `registry.ts` ruft es. Prüfweg: Grep nach `checkPlugin` in `src/shared/plugins/registry.ts` ohne Treffer; `tests/unit/shared/plugins/registry.test.ts` prüft eine ungültige ID beim Bau der Liste.
- [ ] `startMainPlugins` ist entfernt; `define.test.ts` und `probe.test.ts` laufen über `switchMainPlugins` mit denselben Erwartungen. Prüfweg: Grep nach `startMainPlugins` in `src/` und `tests/` ohne Treffer; die beiden Tests grün.
- [ ] `provides` im Manifest folgt der Entscheidung 3; Q22 in `spec.md`, Architektur §2 und `docs/erweiterungs-api.md` sagen dasselbe. Prüfweg: Unit-Test in `tests/unit/shared/extension-api/manifest.test.ts` für den gewählten Fall; Grep nach `provides` in den drei Dokumenten.
- [ ] Architektur §4 nennt die Gründe aus `FAILURE_REASONS` und trennt sie von den Zuständen „braucht X“ und „nicht vertraut“. Prüfweg: Lint-Test `tests/lint/failure-reasons-doc.test.ts` vergleicht die Liste im Plan mit `FAILURE_REASONS`.
- [ ] Unter `packages/extension-api/types/shared/` stehen nur Deklarationen, die `index.d.ts` erreicht und die die API v1 braucht. `session.d.ts`, `commands.d.ts`, `git/` und `setup/` fehlen; `TicketChange` und `HostInfo` sind schmale Typen der API oder Platzhalter (`unknown`). Prüfweg: `tests/lint/typenpaket.test.ts` bekommt eine Erlaubnisliste der Dateien und scheitert bei jeder weiteren.
- [ ] Haupt- und Renderer-Teile passen nach `id` zu `corePlugins`, nicht nach Index: Fehlt ein Teil oder steht einer doppelt, scheitert die Typprüfung; eine andere Folge in `mainPlugins` oder `rendererPlugins` übersetzt und ändert nichts. Prüfweg: Typtest mit `@ts-expect-error` in `tests/unit/shared/plugins/parts-by-id.test.ts`.
- [ ] `docs/breaking-changes.md` nennt jede Änderung an Manifest und Typenpaket mit Datum und Weg für bestehende Erweiterungen (Q27). Prüfweg: Grep nach „erweiterungen/23“ in `docs/breaking-changes.md`.

## Comments
