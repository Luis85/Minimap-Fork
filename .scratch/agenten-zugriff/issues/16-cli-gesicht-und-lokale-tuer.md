# 16: Agenten-API: CLI-Gesicht und lokale Tür

**What to build:** Das eigene schlanke Programm `minimap` (Node SEA, Q5) leitet `minimap <bereich> <verb>` aus dem Katalog ab und spricht mit der laufenden App über eine versionierte lokale Tür (Q4); Operationen mit `needsApp: false` laufen ohne App.

**Type:** task

**Blocked by:** 14, 15

**Status:** ready-for-agent

## Abnahmekriterien

- [x] Befehle, Flags und Hilfe kommen aus dem Katalog; keine Operation ist von Hand in der CLI gepflegt.
  - Prüfung: standard · Test: jede Operation hat einen Befehl, keiner mehr · manual
- [x] `--json` gibt eine Zeile `{ apiVersion, ok, result | reason }` auf stdout (mit `--out -` auf stderr, denn stdout trägt dann das Bild); ohne `--json` die Textfassung, Gründe als Wort aus dem i18n-Katalog.
  - Prüfung: standard · Schnappschusstest beider Formen · manual
- [x] Exitcodes je Klasse der Gründe: 0 Erfolg, 1 sonst, 2 Eingabe, 3 Zugriff, 4 nicht da, 5 App, 6 Konflikt (Nachtrag zu ADR 0024).
  - Prüfung: standard · Test je Klasse · manual
- [ ] Die lokale Tür spricht nur den Katalog mit `AGENT_API_VERSION`, nicht den internen Vertrag; Socket oder Named Pipe nur für den Nutzer (ADR 0024 „Auth“); eine andere Hauptnummer ergibt `api-version-mismatch`.
  - Prüfung: review · Konformitätstest der Tür, Nachtrag zu ADR 0024 · manual
- [x] Ohne laufende App antwortet eine Operation mit `needsApp: true` sofort `app-not-running` (Exitcode 5), ohne die App zu starten.
  - Prüfung: standard · Test · manual
- [x] `the-minimap-cli/spec.md` verweist auf den Entwurf und die Entscheidungen.
  - Prüfung: standard · Verweis vorhanden · manual

## Comments

- 2026-12-20 (Prüfung, Integrationsreview P2-8): Offen: Die Adresse der Tür kann Sessions fehlen, die früh starten. `MINIMAP_AGENT_DOOR` kommt aus `door.variables()`, und die Tür öffnet asynchron; eine Session, deren Prozess vor dem Öffnen startet, bekommt die Variable nicht, und ihr Server `minimap` (stdio) sowie die CLI antworten dann `app-not-running`, bis die Session neu startet. Nicht in diesem Ticket behoben.
- 2026-12-20 (Prüfung: Spec-Review, Kriterium 2): Mit `--out -` geht die Hülle auf stderr, weil stdout die Bytes des Bildes trägt. So gewollt; der Text des Kriteriums nennt es jetzt.
- 2026-12-20 (Prüfung: Spec-Review, Kriterium 3): Die Exitcodes reichen jetzt von 0 bis 6, 6 heißt Konflikt (Nachtrag zu ADR 0024, `REASON_EXIT_CODES`); der Text des Kriteriums ist angepasst.
- 2026-12-20 (Prüfung: Spec-Review, Kriterium 4): Offen: Unter Windows hat die benannte Pipe die Vorgabe-DACL von Windows (Everyone darf lesen), ohne `PIPE_REJECT_REMOTE_CLIENTS`; `net` von Node lässt die Zugriffsliste nicht setzen. Ein Handle nur zum Lesen kann keine Anfrage senden (ADR 0024, Nachtrag zur lokalen Tür). „Nur für den Nutzer“ gilt damit unter Windows nur über den zufälligen Namen in `%APPDATA%`.
- 2026-12-21 (Prüfung: Übergabe, Orchestrator): CI grün auf 2f6a7c3f5 ([Lauf 50675038144](https://github.com/MichaelKayos/Minimap/actions/runs/50675038144): Format, Typen, oxlint, ESLint, Unit-Tests mit Coverage, fallow, Build, E2E der betroffenen Specs unter Linux; HEAD b1a039ea1 ändert danach nur die Notiz in Ticket 17); lokal `node tests/e2e/run.mjs --affected=7918934d2` 190/190 bestanden, `npm run quality:change -- --base origin/main` ohne neue Befunde. 16.1 `tests/unit/shared/agent-api/cli-face.test.ts` („jede Operation hat genau einen Befehl, keiner mehr“). 16.2 `cli-face.test.ts` und `tests/unit/main/app/minimap-cli.test.ts` (beide Formen mit festen Erwartungen statt Schnappschuss, `--out -` mit Hülle auf stderr). 16.3 `cli-face.test.ts` und `minimap-cli.test.ts` (Exitcode je Klasse 0 bis 6). 16.5 `minimap-cli.test.ts` („ohne laufende App sofort app-not-running, Exitcode 5“, auch ohne Gegenstelle an `MINIMAP_AGENT_DOOR`). 16.6 `.scratch/the-minimap-cli/spec.md` verweist auf den Entwurf, ADR 0034 und den Nachtrag zu ADR 0024. Offen: 16.4, Konformität der Tür (`tests/agent-door/conformance.ts`, `tests/unit/main/agent-api/door.test.ts`, `api-version-mismatch`) und Nachtrag zu ADR 0024 liegen vor, aber unter Windows hat die Pipe keine Zugriffsliste nur für den Nutzer; der Nachtrag sagt das selbst, und die CI lief ohne Windows. Darum kein `stage`. Weiter offen: P2-8 (Sessions, die vor dem Öffnen der Tür starten, haben kein `MINIMAP_AGENT_DOOR`). Von Hand: unter macOS oder Linux Rechte des Sockets prüfen.
- 2026-12-21 (Umsetzung, Writer): P2-8 behoben: Die Adresse der Tür steht beim Zusammenbau fest (`AgentDoorHost.address`, `reserveLineAddress` in `src/main/adapters/pipe-lines.ts`: Name der Pipe, unter macOS und Linux ein Socket in einem Ordner, den `listenForLines` erst beim Lauschen neu anlegt, 0700, und der noch nicht da sein darf). `variables()` nennt sie ab dann jeder Session; bis die Tür lauscht, antwortet die CLI `app-not-running`, scheitert das Öffnen, fällt die Variable weg. Gewählt statt „Tür vor jeder Session öffnen“, weil das Öffnen Zeit braucht (unter Windows mit der Zugriffsliste, 16.4, etwa 2 s) und Sessions sonst warten müssten. Tests: `tests/unit/main/app/agent-door-parts.test.ts` (Adresse vor dem Lauschen), `tests/unit/main/adapters/agent-api-door/door.test.ts`, Konformität `tests/agent-door/conformance.ts`.
