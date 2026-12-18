---
stage: backlog
---
# 24: Inhaltsarten der Felder für Nutzer-Erweiterungen verdrahten

**What to build:** `contributes.paneKinds` in `extension.json` wird geprüft, bewirkt aber nichts. Künftig öffnet eine Nutzer-Erweiterung Dateien ihrer Endungen in einer eigenen Ansicht im Feld, wie die Canvas. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 2).

**Type:** task

**Blocked by:** 25

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q8, Q13, Q15, Q17), [Architektur](../specs/architektur.md) §5 (Behälter „Inhaltsart eines Felds“), `src/shared/extension-api/manifest.ts:115-126`, `src/shared/extension-api/api.ts:240-259` (`ExtensionModule`), Vorbild Canvas: `src/shared/plugins/canvas/index.ts:20`, `src/renderer/src/plugins/canvas/index.ts:12`, `src/renderer/src/frame/plugin-slots.ts:11-16` (`PaneKindView`).

## Entscheidungen

Vom Nutzer am 2026-12-18 abgenommen. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code: Das Schema prüft `contributes.paneKinds` (Endungen `^\.[a-z0-9]{1,16}$`). Gelesen wird es nur in `titlesOf` (`manifest.ts:144-155`). `ExtensionModule` hat kein Feld für die Ansicht. `paneKindOf` (`src/shared/plugins/registry.ts:262`) und der Store `plugin-slots` kennen nur Kern-Erweiterungen.
2. Verdrahten oder streichen? **Entschieden (Nutzer, 2026-12-18):** (a) verdrahten, nach [25](25-ein-beschreiber-fuer-kern-und-nutzer.md). `ExtensionModule.paneKinds` bringt je Art aus dem Manifest eine Vue-Komponente (Props `path`, `pane`, `active`, `context`) und einen Satz für den Hinweis aus dem eigenen Katalog. Das Feld lädt das Bündel beim ersten Öffnen einer passenden Datei (Q17). Läuft die Erweiterung nicht, zeigt es die Datei als Text. Q8 und Q13 sprechen dafür: Nutzer erreichen, was der Kern nutzt, und die Inhaltsart ist ein Behälter des Plans. Mit einem Beschreiber für beide ist das fast nur die Ansicht im `ExtensionModule`; vor 25 wäre es ein dritter Sonderweg neben `paneKindOf` und dem Store. Daraus folgen `Blocked by: 25` und Lieferstufe 10 (mit 28 und 29). Verworfen: (b) streichen, auch als Zwischenschritt bis 25; bis dieses Ticket fertig ist, bleibt das Feld geprüft und wirkungslos.
3. Was gilt, wenn zwei Erweiterungen dieselbe Endung beanspruchen? Heute gewinnt die erste der Liste (`registry.ts:259-260`). **Entschieden (Nutzer, 2026-12-18):** (a) die erste in der Folge Kern → Nutzerdaten → Ordner (Q16). Kern-Endungen sind reserviert wie Kern-IDs (Q16), ein Konflikt unter Nutzer-Erweiterungen steht als Wort in der Liste der Erweiterungen. Verworfen: (b) die zweite startet nicht, (c) der Nutzer wählt je Endung.

## Abnahmekriterien

- [ ] Eine Nutzer-Erweiterung mit `contributes.paneKinds.<art>.files` und `paneKinds.<art>` im Renderer-Bündel zeigt eine passende Datei im Feld in ihrer Ansicht. Das Bündel lädt erst beim Öffnen der Datei. Prüfweg: Komponenten-Test mit Probe-Erweiterung aus `fixtures/erweiterungen/`; E2E-Journey nach `docs/howto/e2e-journey.md`.
- [ ] Ist die Erweiterung aus, fehlgeschlagen oder nicht vertraut, zeigt das Feld die Datei als Text. Geht sie während des Öffnens aus, schließt das Feld mit dem Hinweis als Wort wie bei der Canvas. Prüfweg: Unit-Test im Projekt `renderer-node` für die Auswahl der Ansicht.
- [ ] Eine Endung, die eine Kern-Erweiterung belegt, macht das Manifest ungültig. Bei zwei Nutzer-Erweiterungen gilt die frühere in der Folge Nutzerdaten → Ordner (Entscheidung 3); der Eintrag der späteren in der Liste der Erweiterungen nennt den Konflikt als Wort aus dem Katalog. Prüfweg: Unit-Test in `tests/unit/shared/extension-api/`; Text im Katalog de und en (Lint `feste-texte`).
- [ ] Fehlt im Bündel die Ansicht zu einer Art aus dem Manifest, steht die Erweiterung als `load-failed`, und die Datei öffnet als Text. Prüfweg: Unit-Test.
- [ ] `docs/erweiterungs-api.md`, die Vorlage unter `packages/extension-api/template/` und `docs/breaking-changes.md` nennen das Feld. Prüfweg: Grep nach `paneKinds` in allen dreien.

## Comments
