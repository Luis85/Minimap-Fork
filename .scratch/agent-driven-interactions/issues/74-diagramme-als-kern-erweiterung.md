# 74: Diagramme als Kern-Erweiterung

**What to build:** Eine Diagrammdatei öffnet sich in Minimap als Story in Bildern; die Erweiterung lässt sich abschalten.

**Type:** task

**Status:** claimed

Plan: [Diagramme ohne laufende App](../specs/diagramme-ohne-app.md)

## Abnahmekriterien

- [ ] Eine Datei auf `.diagrams.json` zeigt im Feld ihre Schritte mit Bild, Verbindungen und Belegen; „Quelltext“ zeigt die Datei.
- [ ] Ein Beleg öffnet seine Datei an der Zeile.
- [ ] Eine ungültige oder gekürzte Datei zeigt den Quelltext mit einem Hinweis.
- [ ] Abgeschaltet zeigt das Feld den Text; Kommandos und Skill laufen weiter.
- [ ] `npm run probe:remove -- diagrams` ist grün.
- [ ] Container-, Komponenten- und Deployment-Sichten bleiben auf 800 Pixel lesbar, ohne Linie durch einen fremden Kasten.

## Comments
