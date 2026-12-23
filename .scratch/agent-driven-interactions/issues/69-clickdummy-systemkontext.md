# 69: Layout des Systemkontexts als Clickdummy

**What to build:** Ein Clickdummy zeigt das neue Layout des Systemkontexts als Bild und in der Zeichnung der App, mit dem Modell von Minimap und mit vielen Nachbarn.

**Type:** prototype

**Status:** claimed

Plan: [Diagramme ohne laufende App](../specs/diagramme-ohne-app.md)

## Abnahmekriterien

- [ ] Mit einem, sieben und 18 Nachbarn läuft keine Linie durch einen Kasten oder eine Beschriftung, und kein Text verlässt seinen Kasten.
- [ ] Das Bild hat Titel, Stand und Legende und steht ohne App für sich.
- [ ] Der Nutzer hat das Layout angenommen.

## Comments

- 2026-12-23: [Clickdummy](../prototype/systemkontext/README.md) gebaut.
- 2026-12-23: Geometrie im Browser gemessen (Chromium, Windows, alle Randfälle und Lastdaten): keine Linie durch Kasten oder Beschriftung, kein Text außerhalb seines Kastens. `vue-tsc` für `tsconfig.web.json` ist grün. Verbindungen der Nachbarn untereinander können einander kreuzen (`#bild&untereinander`). `npm run check` lief nicht, darum sind die Kriterien offen.
