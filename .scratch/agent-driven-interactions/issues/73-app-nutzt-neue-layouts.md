---
stage: verify
---

# 73: App und Export zeichnen Kontext und Ablauf im neuen Layout

**What to build:** Der Baustein `architecture` und sein Export zeigen Systemkontext und Ablauf so wie die Bilder ohne App.

**Type:** task

**Status:** ready-for-human

Plan: [Diagramme ohne laufende App](../specs/diagramme-ohne-app.md)

## Abnahmekriterien

- [x] App, Export und Kommandos zeigen dieselbe Anordnung.
  - Beleg: test · tests/unit/renderer/src/components/interactions/ArchitectureBlock.test.ts, tests/unit/main/interaction-frame/export-architecture.test.ts · e80ae4271
  - Beleg: manuell · Baustein auf der Clickdummy-Werkbank angesehen, 100 % und 150 % Zoom · e80ae4271
- [x] Es gibt nur noch einen SVG-Zeichner für C4.
  - Beleg: commit · `src/shared/diagrams/scene-svg.ts`; der Export zeichnet über `drawPicture` · e80ae4271

## Comments

- 2026-12-24: gebaut in [PR 353](https://github.com/MichaelKayos/Minimap/pull/353). `Entwurf grün` auf e80ae4271 ([Lauf](https://github.com/MichaelKayos/Minimap/actions/runs/51564437484)), `npm run quality:change` ohne neuen Befund. Proben „Entfernen“ für `interactions` und `diagrams` grün auf `d64e5d412`.
- `c4/layout.ts` ordnet nur noch den Baustein `impact` an.
- Nicht geprüft: der Baustein in einer laufenden Session der App.
