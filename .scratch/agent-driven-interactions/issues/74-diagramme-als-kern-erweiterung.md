---
stage: verify
---

# 74: Diagramme als Kern-Erweiterung

**What to build:** Eine Diagrammdatei öffnet sich in Minimap als Story in Bildern; die Erweiterung lässt sich abschalten.

**Type:** task

**Status:** claimed

Plan: [Diagramme ohne laufende App](../specs/diagramme-ohne-app.md)

## Abnahmekriterien

- [x] Eine Datei auf `.diagrams.json` zeigt im Feld ihre Schritte mit Bild, Verbindungen und Belegen; „Quelltext“ zeigt die Datei.
  - Beleg: befehl · `npm run live`: Schritte 1, 2, 4 und 6 mit C4, Ablauf und Mermaid angesehen, breites und schmales Feld · 7781cb225
  - Beleg: test · tests/unit/renderer/src/components/diagrams/DiagramStoryView.test.ts in der CI bestanden · 7781cb225
- [x] Ein Beleg öffnet seine Datei an der Zeile.
  - Beleg: befehl · `npm run live`: Beleg öffnet `src/main/index.ts` · a66532958
  - Beleg: test · DiagramStoryView.test.ts („öffnet einen Beleg an seiner Zeile“) in der CI bestanden · 7781cb225
- [x] Eine ungültige oder gekürzte Datei zeigt den Quelltext mit einem Hinweis.
  - Beleg: befehl · `npm run live`: defekte Datei zeigt Hinweis und Quelltext · 7781cb225
  - Beleg: test · DiagramStoryView.test.ts in der CI bestanden · 7781cb225
- [x] Abgeschaltet zeigt das Feld den Text; Kommandos und Skill laufen weiter.
  - Beleg: befehl · `npm run live`: Erweiterung abgeschaltet, Feld zeigt den Text; die Kommandos laufen ohne App · 7781cb225
- [x] `npm run probe:remove -- diagrams` ist grün.
  - Beleg: test · CI-Job „Probe Entfernen (diagrams)“ bestanden · 7781cb225
- [x] Container-, Komponenten- und Deployment-Sichten bleiben auf 800 Pixel lesbar, ohne Linie durch einen fremden Kasten.
  - Beleg: test · tests/unit/shared/diagrams/tier-scene.test.ts (Beispielmodell und 150 gewürfelte Modelle) in der CI bestanden · 7781cb225

## Comments

- 2026-12-23: `CI grün` auf 7781cb225 ([Lauf](https://github.com/MichaelKayos/Minimap/actions/runs/51431547614)). Er deckt Linux ab; macOS, Windows und das Paket liefen noch nicht.
- 2026-12-23: Eine gekürzte Datei prüft nur der Unit-Test, nicht die laufende App. Eine E2E-Journey für die Ansicht fehlt noch; `DEFINITION_OF_DONE.md` verlangt sie vor dem Review.
