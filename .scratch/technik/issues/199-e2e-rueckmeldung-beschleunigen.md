---
stage: verify
---

# 199: E2E-Suite messen und Rückmeldung beschleunigen

**What to build:** Die E2E-Suite braucht seriell 20 Minuten. Agenten sollen in wenigen Minuten wissen, ob ihre Änderung die Hauptwege bricht, und die ganze Suite soll den Rechner ausnutzen.

**Type:** task

**Status:** ready-for-agent

## Entscheidungen

1. Messen statt schätzen: `run.mjs` legt den Playwright-Bericht je Stufe und Teil unter die Protokolle, `scripts/measure/e2e-timings.mjs` liest daraus Zeiten je Datei und Fall.
2. Parallel auf einem Rechner: `tests/e2e/parallel.mjs` teilt die erste Stufe mit `--shard` in Teile mit eigenem Profil und eigener App, daneben laufen die übrigen Stufen. Die Zahl der Teile richtet sich nach Kernen und freiem Speicher.
3. Mehrere Apps auf einem Bildschirm nehmen sich den Fokus: Im parallelen Lauf emuliert Chromium den Fokus (`MINIMAP_E2E_FOCUS_EMULATION=1`). Der serielle Lauf bleibt ohne.
4. Schnelle Auswahl: `--kern` (Hauptwege) und `--files=<anfänge>` an `run.mjs`.

## Abnahmekriterien

- [x] Messung je Stufe und Datei liegt vor: [Messung und Plan](../research/e2e-messung.md).
- [x] Plan für Komponententests, eine App je Datei, parallele Teile, betroffene E2E und Rauchstufe steht in der Notiz; größere Punkte sind Tickets (200, 201, 202).
- [x] Parallel: 20 min 10 s → 6 min 45 s, alle 233 Fälle grün.
- [x] Kern: 40 Fälle in 2 min 38 s.
- [x] `AGENTS.md` und `docs/electron-testing.md` nennen den schnellen Weg.

## Comments
