---
stage: build
---

# 45: `check:full` prüft das macOS-Paket

**What to build:** `npm run check:full` baut unter macOS das Paket, prüft seinen Inhalt und startet es kurz, wie unter Windows (`check-win-package.mjs`, `smoke-win-package.mjs`).

**Type:** task

**Blocked by:** 44

**Status:** ready-for-agent

## Hintergrund

`install-app` baut das macOS-Paket und installiert es, prüft es aber nicht. 44 führt die Auswahl nach `process.platform` in `check:full` ein und macht Linux; dieses Ticket ergänzt macOS.

## Abnahmekriterien

- [ ] Paketprüfung für macOS (Inhalt der `.app`, wie unter Windows).
- [ ] Starttest für macOS.
- [ ] `check:full` nutzt beide unter macOS; die README nennt sie.
- [ ] Auf einem Mac gelaufen; das Ergebnis steht unter Comments.

## Comments

- Abgeteilt aus technik/44 bei der Triage am 2026-12-08.
- Hinweis aus 44 (2026-12-08): `scripts/check-package.mjs` wählt nach `process.platform`; für macOS fehlt dort nur ein Eintrag `darwin` mit Bau und Starttest. Der Ablauf des Starttests steht in `scripts/lib/smoke.mjs` (nachgebautes `claude`, Terminal anhängen, Beenden prüfen); Vorlage für macOS ist `smoke-linux-package.mjs` (Login-Shell: eigenes HOME/ZDOTDIR, WebGL aus).

- 2026-12-10, Hinweis aus technik/184: Das erste Kriterium ist teilweise vorbereitet. `scripts/package/check-mac-package.mjs` prüft die Fuses des Programms in `Minimap.app/Contents/MacOS`, es gibt `build:mac`, und `check-package.mjs` hat einen Eintrag `darwin` ohne Starttest. Der Rest der Inhaltsprüfung (node-pty, Lizenzen, asar), der Starttest und der Lauf auf einem Mac fehlen. Nichts abgehakt.

- 2026-12-12, Welle 0, Basis `47ca5910c`. 1. Die vorhandene Paketprüfung für Apple Silicon in check:full einbinden und das Paket mit isoliertem Profil kurz starten. 2. Keine Installation oder Änderung der Nutzerdaten. Ausführung auf dem Mac bleibt getrennt nachzuweisen.

- 2026-12-12, Gebaut in Welle 4, Prüfung am Ende. `d8b8bfcc4`, `e3a73833c`, `72bb8601c`. Paketinhalt und Start im eigenen Profil sind verdrahtet. 14 Windows-Tests mit Modellpaketen bestanden, Unix-Ausführrechte wurden übersprungen. Echte Ausführung auf Apple Silicon und Linux erforderlich.
