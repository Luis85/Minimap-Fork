---
stage: backlog
---
# 24: Inhaltsarten der Felder für Nutzer-Erweiterungen: verdrahten oder streichen

**What to build:** `contributes.paneKinds` in `extension.json` wird geprüft, bewirkt aber nichts. Entweder öffnet eine Nutzer-Erweiterung Dateien ihrer Endungen in einer eigenen Ansicht im Feld, wie die Canvas, oder das Feld verschwindet aus dem Manifest. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 2).

**Type:** task

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q8, Q13, Q15, Q17), [Architektur](../specs/architektur.md) §5 (Behälter „Inhaltsart eines Felds“), `src/shared/extension-api/manifest.ts:115-126`, `src/shared/extension-api/api.ts:240-259` (`ExtensionModule`), Vorbild Canvas: `src/shared/plugins/canvas/index.ts:20`, `src/renderer/src/plugins/canvas/index.ts:12`, `src/renderer/src/frame/plugin-slots.ts:11-16` (`PaneKindView`).

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code: Das Schema prüft `contributes.paneKinds` (Endungen `^\.[a-z0-9]{1,16}$`). Gelesen wird es nur in `titlesOf` (`manifest.ts:144-155`). `ExtensionModule` hat kein Feld für die Ansicht. `paneKindOf` (`src/shared/plugins/registry.ts:262`) und der Store `plugin-slots` kennen nur Kern-Erweiterungen.
2. Frage: Verdrahten oder streichen? Entscheidet der Nutzer.
   - (a) **Verdrahten:** `ExtensionModule.paneKinds` bringt je Art aus dem Manifest eine Vue-Komponente (Props `path`, `pane`, `active`, `context`) und einen Satz für den Hinweis aus dem eigenen Katalog. Das Feld lädt das Bündel beim ersten Öffnen einer passenden Datei (Q17). Läuft die Erweiterung nicht, zeigt es die Datei als Text. Q8 und Q13 sprechen dafür: Nutzer erreichen, was der Kern nutzt, und die Inhaltsart ist ein Behälter des Plans.
   - (b) **Streichen:** `paneKinds` fällt aus dem Manifest; ein Manifest mit dem Feld ist ungültig (`invalid-manifest`, Pfad `contributes.paneKinds`). Das spart Arbeit, bis jemand den Behälter braucht.
   Empfehlung: (a), aber erst nach [25](25-ein-beschreiber-fuer-kern-und-nutzer.md). Mit einem Beschreiber für beide ist (a) fast nur die Ansicht im `ExtensionModule`; vorher wäre es ein dritter Sonderweg neben `paneKindOf` und dem Store. Bis 25 fertig ist, gilt (b), damit kein Autor sich auf ein totes Feld verlässt.
   Folgen der Wahl: Bei (a) gilt `Blocked by: 25`, und das Ticket gehört in Lieferstufe 10 (mit 28 und 29). Bei (b) bleibt es ohne Blocker in Lieferstufe 8. Die Tabelle „Lieferstufen“ in `spec.md` nennt 24 darum in beiden Stufen als bedingt.
3. Frage: Was gilt, wenn zwei Erweiterungen dieselbe Endung beanspruchen? Heute gewinnt die erste der Liste (`registry.ts:259-260`).
   - (a) die erste in der Folge Kern → Nutzerdaten → Ordner (Q16);
   - (b) die zweite startet nicht mit Grund aus der geschlossenen Menge;
   - (c) der Nutzer wählt je Endung.
   Empfehlung: (a). Kern-Endungen sind reserviert wie Kern-IDs (Q16), ein Konflikt unter Nutzer-Erweiterungen steht als Wort in der Liste der Erweiterungen.

## Abnahmekriterien

Bei der Triage bleiben nur die Kriterien der gewählten Variante stehen; die der anderen werden gelöscht. Wählt der Nutzer (a), kommt `**Blocked by:** 25` dazu.

Variante (a), verdrahten:

- [ ] Eine Nutzer-Erweiterung mit `contributes.paneKinds.<art>.files` und `paneKinds.<art>` im Renderer-Bündel zeigt eine passende Datei im Feld in ihrer Ansicht. Das Bündel lädt erst beim Öffnen der Datei. Prüfweg: Komponenten-Test mit Probe-Erweiterung aus `fixtures/erweiterungen/`; E2E-Journey nach `docs/howto/e2e-journey.md`.
- [ ] Ist die Erweiterung aus, fehlgeschlagen oder nicht vertraut, zeigt das Feld die Datei als Text. Geht sie während des Öffnens aus, schließt das Feld mit dem Hinweis als Wort wie bei der Canvas. Prüfweg: Unit-Test im Projekt `renderer-node` für die Auswahl der Ansicht.
- [ ] Eine Endung, die eine Kern-Erweiterung belegt, macht das Manifest ungültig. Bei zwei Nutzer-Erweiterungen gilt Entscheidung 3. Prüfweg: Unit-Test in `tests/unit/shared/extension-api/`.
- [ ] Fehlt im Bündel die Ansicht zu einer Art aus dem Manifest, steht die Erweiterung als `load-failed`, und die Datei öffnet als Text. Prüfweg: Unit-Test.
- [ ] `docs/erweiterungs-api.md`, die Vorlage unter `packages/extension-api/template/` und `docs/breaking-changes.md` nennen das Feld. Prüfweg: Grep nach `paneKinds` in allen dreien.

Variante (b), streichen:

- [ ] `contributes.paneKinds` steht nicht mehr im Schema; ein Manifest mit dem Feld liefert `invalid-manifest` mit Pfad `contributes.paneKinds`. Prüfweg: Unit-Test in `tests/unit/shared/extension-api/manifest.test.ts`.
- [ ] `validate_manifest` meldet denselben Pfad. Prüfweg: Unit-Test der MCP-Werkzeuge unter `tests/unit/main/adapters/extension-tools/`.
- [ ] `docs/breaking-changes.md` nennt das gestrichene Feld; `docs/erweiterungs-api.md` und die Vorlage erwähnen es nicht mehr. Prüfweg: Grep nach `paneKinds` in `docs/erweiterungs-api.md` und `packages/extension-api/template/` ohne Treffer.

## Comments
