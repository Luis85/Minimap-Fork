---
stage: refine
---

# 111: Die Typprüfung der Oberfläche braucht weniger Speicher

**What to build:** `vue-tsc` über `tsconfig.web.json` prüft nicht mehr alles in einem Lauf, damit es nicht mit dem nächsten Paket an seiner Speichergrenze abbricht.

**Type:** task

**Blocked by:** 110

**Status:** needs-triage

Der Lauf umfasst 8.740 Dateien und belegte am 27. Dezember 2026 6,06 GB bei einer Grenze von 6 GB für den Heap (`--max-old-space-size=6144`). Beim Überschreiten bricht er rot ab, er verschweigt nichts. `vue-tsc` meldet aber keinen Teilstand, und die CI prüft danach nichts weiter. Die Aufteilung aus 110 (`scripts/quality/typecheck-part.mjs`) lädt nur TypeScript, keine `.vue`-Dateien.

## Abnahmekriterien

- [ ] Kein Lauf braucht mehr als 4 GB, und jede Datei wird weiter geprüft.
  - Prüfung: standard · Messung und Liste der Dateien vorher und nachher · manual
- [ ] Kein Typfehler, den der eine Lauf meldete, bleibt unbemerkt, auch nicht zwischen den Teilen.
  - Prüfung: review · Gegenproben wie in 110: globale Typen, Komponenten mit Props aus einem anderen Teil · manual
- [ ] `npm run typecheck` dauert nicht länger als vorher.
  - Prüfung: standard · Messung im Ticket · manual

## Comments

27.12.2026 · Angelegt nach der Prüfung von 110.
