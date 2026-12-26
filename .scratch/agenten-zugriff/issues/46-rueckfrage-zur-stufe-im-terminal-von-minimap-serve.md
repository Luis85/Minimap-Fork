---
stage: build
---

# 46: Rückfrage zur Stufe im Terminal von `minimap serve`

**What to build:** `minimap serve` zeigt offene Anfragen auf Zugriff im Terminal und nimmt die Antwort des Menschen an; so erteilt der Nutzer `control` ohne Fenster.

**Type:** task

**Blocked by:** 33, 35, 45, 30

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 13, 23, 85, 87, 97, 301

**Anforderungen:** A3, A11, A23, A25

Strg+C und das Schließen des Terminals regelt 33. Geteilte Dateien mit 32 bis 35: `src/main/app/minimap-cli.ts`, `src/main/app/agent-door-parts.ts`. Dazu `src/shared/agent-api/door-frames.ts`: Die Rückfrage ist ein weiterer Rahmen der Tür neben Aufruf und `list` (`readDoorRequest`), wie `stop` (33) und die Verwaltung der Tokens (35). Für die Frage des `serve`-Prozesses nach offenen Anfragen gibt es seit Pull Request #351 zwei Vorbilder an der Tür: die lange Abfrage des Rahmens `list` (`offered` in `src/main/agent-api/door.ts`, `LIST_WAIT_MS`) und Aufrufe mit `id`, `cancel` und `longestWaitMs` (agenten-zugriff/30). Das Ticket nimmt eines davon oder einen Strom aus 38, keinen weiteren Weg. Dem Aufrufer antwortet das Register weiter sofort mit `access-pending` (`check` in `src/main/agent-api/access-register.ts`).

**Wartet auf:** Pull Request #351 in `main` (E109, E143)

## Abnahmekriterien

- [ ] Fragt ein Aufrufer mit Client-Token nach einer Stufe, die er nicht hat, zeigt das Terminal von `serve` Halter, Ordner, Stufe und die Fristen zur Wahl (`15m`, `1h`, bis zum Ende des Kerns), auf Deutsch und Englisch aus dem Katalog `src/shared/i18n/`. Nur eine ausdrückliche Zustimmung erteilt.
  - Prüfung: standard · E2E mit einem Pseudo-Terminal unter Windows, macOS und Linux · manual
- [x] Nur die Verbindung des `serve`-Prozesses kann antworten. Ein zweiter Prozess an der Tür, der eine Antwort schickt, wird abgewiesen.
  - Prüfung: critical · Test mit einem zweiten Client an der Tür · manual
  - Beleg: test · tests/unit/main/app/serve-core.requests.test.ts grün · a082d41061
- [x] Läuft `serve` ohne interaktives Terminal, zeigt es keine Rückfrage, und die Anfrage bleibt offen (A25).
  - Prüfung: critical · Test mit umgeleitetem stdin · manual
  - Beleg: test · tests/unit/main/app/serve-core.requests.test.ts grün · a082d41061
  - Beleg: test · tests/e2e/eigenschaften/rueckfrage-ohne-fenster.e2e.mjs grün unter Linux, im Lauf der Freigabeprüfung · a866c814bf
- [x] Startet der Nutzer `serve` in einer Session von Minimap, zeigt das Terminal keine Rückfrage. Die Anfrage bleibt offen, und das Fenster kann antworten (E301).
  - Prüfung: critical · Test mit einem Token je Session in der Umgebung, an einem interaktiven Terminal; Antwort im Fenster · manual
  - Beleg: test · tests/unit/main/app/minimap-serve-host.test.ts, tests/unit/main/app/serve-core.requests.test.ts grün · a082d41061
- [x] Ist zugleich ein Fenster offen, kann die Karte im Fenster antworten; die erste Antwort gilt und schließt die Anfrage an der anderen Stelle.
  - Prüfung: review · Test beider Reihenfolgen · manual
  - Beleg: test · tests/unit/main/app/serve-core.requests.test.ts grün · a082d41061

## Comments

**Abweichung: Leitung statt Rahmen der Tür (26.12.2026).** Der Text oben nennt einen weiteren Rahmen der Tür (`door-frames.ts`). Gebaut ist die Rückfrage über die Pipes zwischen dem Kern und der CLI, die ihn gestartet hat (`src/shared/agent-api/core-events.ts`). Grund: Die Tür erreicht jeder Prozess des Kontos, und `door.json` ist lesbar; an ihr ließe sich „nur die Verbindung des `serve`-Prozesses“ nur mit einem zusätzlichen Geheimnis prüfen. Die Pipes hat allein der startende Prozess. An der Tür kann darum nichts antworten: Jeder solche Rahmen ist `invalid-input`. Festgehalten in ADR 0059, ADR 0024 und `docs/architecture.md`.

2026-12-26 (Entscheidung des Nutzers, `az46-session-token`): E301 bestätigt, dass `serve` in einer Session von Minimap nicht fragt, weil dort auch ein Agent tippen könnte, wie `minimap token` (E13). Das Kriterium dazu ist neu. Am Code gelesen, nicht ausgeführt: `hostServe` in `src/main/app/minimap-serve-host.ts` nimmt mit einem Token je Session in der Umgebung keine Eingabe an.

2026-12-26 (Belege nachgetragen): Kriterien 2 bis 5 sind belegt, die Testdateien stehen darüber. Kriterium 4 belegen zwei Tests je zur Hälfte: Mit dem Token einer Session gibt es keine Eingabe (`minimap-serve-host.test.ts`), und ohne Eingabe bleibt die Anfrage offen (`serve-core.requests.test.ts`). Einen durchgehenden Test gibt es nicht.

**Offen bleibt Kriterium 1:** Es verlangt Linux, Windows und macOS. Linux belegt die Freigabeprüfung (`tests/e2e/eigenschaften/rueckfrage-ohne-fenster.e2e.mjs`), Windows der CI-Lauf 51995831867 im Fork auf `31b3b3b805`. macOS ist nicht gelaufen. Darum bleiben Status und Spalte.
