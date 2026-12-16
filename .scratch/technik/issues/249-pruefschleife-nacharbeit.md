---
stage: build
---

# 249: Prüfschleife nacharbeiten: Laufzeit, Ladefehler, Störmeldungen, Luft unter 150 Zeilen

**What to build:** Die offenen Punkte nach technik/248 (PR #97) schließen. Grundlage ist der `npm run check` vom 16.12.2026 (875 s Tests; Umgebung 22 %, Importe 20 %, Setup 16 %, Tests 36 %).

Entscheidungen:

1. Verzögert geladene Komponenten (`defineAsyncComponent`) brechen keinen Testlauf mehr ab, weil ihr Import nach dem Abbau der Umgebung endet. Die Lösung sitzt an einer Stelle für alle Komponententests, nicht je Test.
2. Testläufe sind ruhig: kein `TypeError` auf stderr aus `EnvironmentView.worktree-diff.test.ts`, übersprungene Fälle nennen ihren Grund, keine CSP-Warnung `webrtc` im E2E-Log.
3. `npm run check` wird gemessen und schneller: Setup-Dateien schlanker, `isolate: false` nur, wo Tests keinen Zustand teilen, Logik-Fälle aus `dom` in `renderer-node`.
4. Komponenten mit Skript knapp unter 150 Zeilen werden nach Zuständigkeit weiter geteilt, sodass jede wieder Luft hat (Ziel: höchstens 130).
5. Große Komponententests (`EnvironmentView.*.test.ts` und ähnliche) prüfen in `dom` nur die Verdrahtung; Logik-Fälle gehen an die Composables.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Ein Komponententest mit einer verzögert geladenen Komponente endet ohne „after the environment was torn down“, ohne Vorabladen im Test.
- [ ] `EnvironmentView.worktree-diff.test.ts` schreibt nichts auf stderr; jedes `skip` nennt seinen Grund; das E2E-Log hat keine CSP-Warnung.
- [ ] `useOverviewRaster` gibt nur zurück, was die Komponente braucht.
- [ ] `npm run check` ist messbar schneller, mit Vorher/Nachher im Ticket.
- [ ] Kein Skript in `.vue` hat mehr als 130 Zeilen.
- [ ] Die größten Komponententests sind kürzer, ihre Logik-Fälle stehen in `*.node.test.ts`.
- [ ] `npm run check` und `npm run quality:change` grün.

## Comments
