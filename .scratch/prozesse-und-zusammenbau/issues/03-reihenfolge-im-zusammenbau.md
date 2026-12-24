---
stage: build
---

# 03: Vorwärtsverweise im Zusammenbau auflösen

**What to build:** Entscheiden und umsetzen, wie `compose` Teile verbindet, die sich gegenseitig brauchen, ohne über Pfeilfunktionen auf Konstanten zuzugreifen, die erst weiter unten entstehen.

**Type:** grilling

**Status:** needs-triage

## Befund

- `src/main/app/compose.ts` greift vor der Deklaration zu: `settings` und `claudeStatus` in `composeProviders` (`:123-124`, entstehen `:182`, `:301`), `later` auf `sessions` und `registry` (`:142`), `worktrees.rootsOf` (`:153`, entsteht `:224`), `windows`, `quitting`, `autopilot`, `hostProcess` in `composeContributions` (`:162`), `broadcast` (`:163`, entsteht `:210`), `worktrees.viewsOf` (`:172`), `sessions` (`:174`), `registry`, `nativeSessions`, `historyGuard` (`:186-187`, entstehen `:208`, `:271`, `:296`), `quitting` (`:204`, `:310`, entsteht `:413`), `sessions.schedulePush` (`:228`, entsteht `:234`).
- Dazu `let appMenu` (`:314`): Der Befehl `app.runCommand` läuft ins Leere, solange das Menü fehlt.
- Ruft ein Teil einen dieser Rückrufe schon beim Bauen, scheitert der Start mit einem `ReferenceError` und landet in `failStart` (`src/main/app/start-failure.ts:20`). Kein Typ und keine Lint-Regel zeigt das; nur Kommentare wie „Erst beim Schließen oder Wechseln gelesen“ (`compose.ts:184`) halten die Reihenfolge.

## Abnahmekriterien

- [ ] Die Entscheidung steht unter Comments: etwa Phasen mit ausdrücklicher Übergabe, ein spät gebundenes Objekt mit Prüfung „noch nicht bereit“, oder Umordnen, wo es geht; mit Grund.
  - Prüfung: standard · Entscheidung nennt Optionen und Grund · manual
- [ ] Nach dem Umbau greift kein Rückruf in `compose.ts` auf eine Konstante zu, die weiter unten deklariert ist, oder jeder verbleibende Fall ist im Code begründet und durch einen Test abgedeckt, der den frühen Aufruf zeigt.
  - Prüfung: standard · Durchsicht von `compose.ts` und neuer Test · manual
- [ ] Start, Abbau und Beenden verhalten sich wie vorher.
  - Prüfung: standard · `tests/unit/main/app/compose.test.ts`, `quit-flow.test.ts` grün; `npm run test:e2e:kern` grün · manual

## Comments

- 2026-12-18: PR #49 ist gemergt (94b02eb4a), Ticket kann beginnen. Befund auf den gemergten Stand nachgeführt; PR #49 hat neue Vorwärtsverweise gebracht (`hostProcess`, `sources` auf `sessions`, `quitting` für den Erweiterungs-Host).
- 2026-12-24: Entschieden mit dem Nutzer: Phasen mit ausdrücklicher Übergabe. Geprüfte Wege:
  1. **Phasen mit Übergabe (gewählt):** Jede Phase bekommt die Ergebnisse der früheren als Parameter. Was schon da ist, steht damit im Typ.
  2. Alles über ein spät gebundenes Objekt: weniger Umbau, aber jede Verbindung bliebe unsichtbar und fiele erst zur Laufzeit auf.
  3. Nur umordnen: reicht nicht, weil sich manche Teile gegenseitig brauchen.
- 2026-12-24: Gebaut in Pull Request 344.
  - Fünf Phasen unter `src/main/app/phases/`: `base.ts`, `providers.ts`, `windows.ts`, `work.ts`, `surface.ts`. Ohne Fenster endet der Zusammenbau nach der vierten.
  - Durch Umordnen aufgelöst: Einstellungen, Sprache und Prompttexte entstehen vor der Programmsuche, diese vor dem Endpunkt; die Konten nach den Terminals.
  - 15 echte Kreise bleiben. Sie stehen mit Grund in `phases/late-parts.ts`; ein zu früher Aufruf scheitert mit `compose: not ready: <name>`. `late-parts.test.ts` prüft jeden Platz, `compose-abbau.test.ts` den frühen Aufruf im ganzen Start.
  - `no-use-before-define` gilt jetzt für `compose.ts` und `phases/`: Ein neuer Vorwärtsverweis ist ein Lint-Fehler.
  - Start und Abbau verglichen: Die Liste aller angemeldeten Ressourcen und die Schritte beim Beenden sind vor und nach dem Umbau gleich; `compose-abbau.test.ts` hält die Schritte fest.
  - Geändertes Verhalten: Scheitert schon der Bau von Profil oder Einstellungen, geschieht das jetzt vor dem Endpunkt. Ohne Fenster bekommt Ollama keine Werkzeuge der Erweiterungen, statt beim Fragen zu scheitern.
