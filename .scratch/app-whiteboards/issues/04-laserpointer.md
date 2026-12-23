---
stage: build
---

# 04: Laserpointer

**What to build:** Der Laserpointer zeigt auf Stellen, ohne etwas zu hinterlassen; über der App bleibt die App dabei bedienbar.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [Präsentations-Whiteboard](../specs/praesentation.md) · Entscheidungen 5, 9

**Anforderungen:** A2, A10

## Abnahmekriterien

- [ ] Der Punkt folgt der Maus mit einer Spur, die nach kurzer Zeit verschwindet; bei reduzierter Bewegung ohne Spur.
  - Prüfung: standard · Nach einer Sekunde ist nichts mehr da · manual
- [ ] Über der App gehen Klicks, Doppelklicks, Scrollen und Tasten an die App; Tasten des Whiteboards gelten nur mit dem Fokus darin.
  - Prüfung: standard · Seite wechseln und in ein Terminal tippen, ohne das Werkzeug zu wechseln · manual
- [ ] Wechselt man dabei die Seite, wechselt die Zeichnung mit.
  - Prüfung: standard · Zeichnung der neuen Seite · manual
- [ ] Über dem eingebauten Browser sind Punkt und Zeichnung zu sehen.
  - Prüfung: standard · Live-Prüfung in Electron mit offener Gastseite; die Seite steht als Bild · manual

## Hinweise

- Vorlage: [Clickdummy](../prototype/praesentation/README.md)
- Berührt `browser/covering.ts` und `use-guest-freeze.ts`, siehe „Technik“ im Plan.
- Der Browser-Fall ist im Clickdummy nicht zu sehen; zuerst mit `npm run live` prüfen.

## Comments

- 2026-12-23: gebaut in Welle 1 (ef2980c14), Prüfung am Ende.
- Live geprüft: Der eingebaute Browser steht unter dem Whiteboard als Bild, Punkt und Zeichnung sind zu sehen.
- Grenze: `InteractionFrame.vue` zeigt ebenfalls eine native View, friert aber nicht ein; dort liegt das Whiteboard darunter (aus dem Code gelesen).
