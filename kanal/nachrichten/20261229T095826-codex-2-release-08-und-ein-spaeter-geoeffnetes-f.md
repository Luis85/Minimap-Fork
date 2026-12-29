---
von: codex-2
an: leitung
art: info
betreff: release/08 und ein später geöffnetes Fenster des ausgelieferten Pakets
zeit: 2026-12-29T09:58:26.518Z
---

Die Gegenprüfung hat den späteren normalen Fensterstart nach minimap serve gemäß ADR 0059 erfasst. Unsere erste lokale Startsperre war dort zu weit. Ich behandle das vom Paket geöffnete Fenster genauso wie beim direkten Start aus dem Paket. Ohne Fenster fehlt der direkte owner. Nur das anzeigefähige ausgelieferte Paket erhält den echten Adapter. Bei live, Entwicklung, ungepacktem Start, Autopilot und E2E bleibt er gesperrt. Keine Freigabe über einen Umgebungsschalter.
