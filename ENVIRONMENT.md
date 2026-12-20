---
version: 1
name: Minimap
docs:
  product: PRODUCT.md
  glossary: GLOSSARY.md
  decisions: docs/adr
  design: DESIGN.md
  architecture: docs/architecture.md
backlog: .scratch
setup:
  - npm install
  - npx playwright install chromium webkit
---

# Umgebung von Minimap

Minimap ist eine Desktop-App für die Produktentwicklung mit Coding-Agenten mehrerer Anbieter; dieses Repository ist zugleich ihr eigenes Projekt. Diese Datei beschreibt und konfiguriert die Umgebung ([ADR 0038](docs/adr/0038-environment-md-beschreibt-und-konfiguriert-die-umgebung.md)). Minimap zeigt und bearbeitet die Felder unter Einstellungen › Ordner.

## Einrichten

- Node.js 24 oder 26 (`.nvmrc`), dann die Befehle unter `setup` der Reihe nach. Die Browser von Playwright braucht nur der Rauchtest im Browser (`npm run test:web`).
- Starten: `npm run dev`. Prüfen beim Arbeiten: `npm run check:fast`; mehr unter „Commands“ in [AGENTS.md](AGENTS.md).

## Wo was liegt

- Produkt, Begriffe, Gestaltung: [PRODUCT.md](PRODUCT.md), [GLOSSARY.md](GLOSSARY.md), [DESIGN.md](DESIGN.md).
- Aufbau des Codes und Rezepte: [docs/architecture.md](docs/architecture.md), [docs/howto/](docs/howto/).
- Entscheidungen: [docs/adr/](docs/adr/).
- Backlog: Tickets als Markdown unter `.scratch/<bereich>/issues/`, Ablauf in [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).
- Werkzeuge des Projekts: Skills unter `.claude/skills/`, Spalten des Boards in `.minimap/workflow.json`, Agenten und Vorlagen unter `.minimap/agents/` und `.minimap/templates/`.

## Konventionen

Bezeichner englisch; Kommentare, Tests, Doku und Tickets deutsch; Texte der Oberfläche nur aus dem Katalog `src/shared/i18n/`. Alles Weitere steht in [AGENTS.md](AGENTS.md).
