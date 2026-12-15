---
stage: build
---

# 227: macOS entlasten, WebKit nur auf macOS

**What to build:** In `checks.yml` läuft macOS Node 26 nur Typprüfung und `npm test`. Lint, fallow, PTY und `test:web` laufen auf macOS nur unter Node 24. Unter Windows läuft `test:web` nur mit Chromium (Projekt `chromium` in `tests/web/playwright.config.mjs` auswählbar, z. B. `npm run test:web -- --project=chromium`). Die Typprüfung bekommt genug Heap, damit Node 24 auf macOS nicht überläuft. Spec: `.scratch/technik/specs/ci-tempo.md` (Entscheidungen 4 und 5).

**Type:** task

**Blocked by:** 225

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Je Push laufen in `checks.yml` höchstens 2 volle macOS-Jobs; Node 26 prüft nur Typen und Unit-Tests.
- [ ] `windows-web` startet kein WebKit.
- [ ] Die Typprüfung setzt `NODE_OPTIONS=--max-old-space-size=…` (oder Gleichwertiges) auf allen Systemen.
- [ ] `docs/electron-testing.md` nennt, wo WebKit geprüft wird.

## Comments
