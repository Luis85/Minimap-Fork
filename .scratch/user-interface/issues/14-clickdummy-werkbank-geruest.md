---
stage: build
---

# 14: Clickdummy-Werkbank: Gerüst mit Dev-Server und Kit

**Früher:** `technik/249`

**What to build:** `npm run clickdummy -- <bereich>/<thema>` startet einen Vite-Dev-Server, der `.scratch/<bereich>/prototype/<thema>/main.ts` lädt. Der Einstieg setzt mit `mountClickdummy` aus `scripts/clickdummy/` echte Komponenten der App mit dem falschen Transport aus `tests/web/` zusammen.

Plan: [Clickdummy-Werkbank](../specs/clickdummy-werkbank.md). Entscheidungen 1, 4, 5 (ohne Panel und Hash), 6, 7.

**Type:** task

**Status:** needs-triage

## Abnahmekriterien

- [ ] `npm run clickdummy -- <bereich>/<thema>` startet einen Dev-Server mit Neuladen. Ein fehlender Ordner oder Einstieg gibt eine klare Meldung und Exit 1.
- [ ] `mountClickdummy({ root, data, language })` richtet Pinia, Katalog (de/en), `styles.css` und `window.minimap` aus `createApi` mit dem falschen Transport ein. `data` ergänzt oder ersetzt die Beispieldaten aus `tests/web/sample-data.ts`, ohne sie zu kopieren.
- [ ] Ein Clickdummy importiert Komponenten über dieselben Aliase wie die App, und ein `.vue` im Ordner des Clickdummys funktioniert.
- [ ] `src/` importiert nie aus `.scratch/` oder `scripts/clickdummy/`. fallow (Grenzen) oder eine Lint-Regel prüft das, mit einem Test, der einen Verstoß zeigt.
- [ ] Ein Beispiel unter `scripts/clickdummy/beispiel/` zeigt eine echte Komponente mit eigenen Daten. Ein Unit-Test prüft, dass `mountClickdummy` sie mit diesen Daten zeichnet.
- [ ] `npm run check` und `npm run quality:change` sind grün.

## Comments

2026-12-17 (Orchestrator): Gebaut in Welle 1 (a724d45c8, 1900bbd2e, 642c0b54f, bc692b05a), Prüfung am Ende. check:fast, ESLint und quality:change grün; `npm run check` folgt am Ende. Hinweise des Schreibers: `root` ist ein Lader (`() => import(...)`), `mountClickdummy` einmal je Seite, Grenze über ESLint (fallow liest `.scratch/` nicht), eigenes Vitest-Projekt `clickdummy`; AGENTS.md nennt das Projekt noch nicht (user-interface/18).
