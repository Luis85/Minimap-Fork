---
stage: verify
---

# 86: Board: Abnahme, Autopilot-Marke und unabhängige Prüfung, nur der Mensch

**What to build:** Abnehmen und zurückgeben, schnell abnehmen, ein Prüfergebnis übernehmen, die Autopilot-Marke setzen und die unabhängige Prüfung schalten sind Operationen, die das Tor nur vom Fenster annimmt.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/44, 85, 75

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 88, 124, 132, 146, 107

**Anforderungen:** A2, A4, A23, A28

Einträge (5): `workflow.decide`, `workflow.quickAccept`, `workflow.adoptReview`, `workflow.setFeatureAutopilot`, `workflow.setIndependentReview`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B3, B4 und B5. Präfix der Operationen: `board.*` (E146). Abweichung von der Erhebung: Die fünf Einträge stehen dort als schreibend mit `control`; E124 behält Abnahme und Autopilot-Marke dem Menschen vor, E132 mit E88 den Schalter der unabhängigen Prüfung.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `tests/unit/main/app/board-decisions.test.ts`, `face-parity.test.ts` und `serve-core.board-decisions.test.ts` grün: Fenster und Operation gehen zum selben Handler und hinterlassen dasselbe; die CLI bekommt gegen den Kern ohne Fenster wie überall `human-only` (Kommentar vom 26.12.) · ca643cae
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Einordnung vor dem Bau: Kommentar vom 26.12. und Nachtrag in der Tabelle · c2342962
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `tests/unit/main/app/serve-core.board-decisions.test.ts` grün: zwei Ordner, kein Fenster, der fremde Ordner bleibt Byte für Byte gleich; dazu `board-handlers.test.ts` · ca643cae
- [x] Jede Operation trägt das Merkmal „nur der Mensch“: Das Tor nimmt sie nur von `owner` an und weist jeden anderen Aufrufer ab, auch mit `control`.
  - Prüfung: critical · Test je Operation und je Art von Aufrufer · manual
  - Beleg: test · `tests/unit/main/app/board-decisions.test.ts` und `tests/unit/main/agent-api/human-only.test.ts` grün: Agent, eigener Lauf, Client, CLI und Erweiterung mit „Steuern“ `human-only`, ein Gerät `no-access`; ohne das Merkmal rot · ca643cae
- [x] `workflow.quickAccept` stellt das Token der Rücknahme über den Dienst aus 75 aus; `workflow.decide` bleibt eine Operation für Abnahme und Rückgabe.
  - Prüfung: standard · Test: Das Token aus der Operation gilt für `workflow.undoQuick` · manual
  - Beleg: test · `tests/unit/main/ipc/routes/quick-accept.test.ts` grün: Das Token aus `board.quick-accept-ticket` gilt einmal für `workflow.undoQuick`; Abnahme und Rückgabe sind eine Operation (`board-decisions.test.ts`) · ca643cae
- [x] `workflow.setIndependentReview` trägt Rechte, weil eingeschaltet Prüfläufe ohne Klick starten (E132): Der Wert liegt nie im Projektordner, und ist er unlesbar, gilt „aus“ (A28).
  - Prüfung: critical · Test mit unlesbarer Datei: kein Prüflauf startet · manual
  - Beleg: test · `tests/unit/main/independent-review/automatic-review.test.ts` und `tests/unit/main/app/serve-core.board-decisions.test.ts` grün: unlesbar oder ungültig startet kein Prüflauf, eine Datei im Projekt bleibt ohne Wirkung · ca643cae
- [x] Abnahme, Rückgabe, Autopilot-Marke und Schalter arbeiten im Fenster unverändert, jetzt durch das Tor als `owner`.
  - Prüfung: standard · Bestehende Tests der Prüfung laufen; die betroffenen E2E-Journeys · manual
  - Beleg: test · E2E auf Linux: `ticket-pruefen`, `ticket-anlegen`, `ticket-weiterschieben`, `abnahme-im-worktree`, `tickets-im-worktree`, `feature-vorrang-geben`, 23 Fälle, 20 im ersten Lauf und die drei mit Schreibschutz in einem zweiten · dd8145456

## Comments

- 2026-12-25 (ABGLEICH-4): Pull Request #333 hat den Eintrag `workflow.setFeatureFastlane` (`workflow.set-feature-fastlane`) gebracht, den weder dieses Ticket noch die Tabelle der Einordnung nennt. Er gehört hierher: Die Marke `fastlane` setzt nur der Mensch, wie `autopilot` (E258), also mit dem Merkmal „nur der Mensch“ aus dem vierten Kriterium. Das Label `fastlane` am Pull Request (`pull-requests.set-fastlane`) ist ebenso dem Menschen vorbehalten (E264), steht aber im Bereich Git; die Operation baut git/21.
- 2026-12-26, vor dem Bau am Dienst bestätigt: Wirkung (schreibend), Stufe (`control`) und Antwortform (Ergebnis) stimmen für alle fünf Einträge und für `workflow.setFeatureFastlane`, das nach dem Kommentar oben dazugehört. Kennungen stehen im Nachtrag „Umzug von Abnahme, Marken und unabhängiger Prüfung“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md). Abweichungen mit Grund:
  - Alle sechs tragen `callers: 'human'`; die Tabelle nannte sie noch schreibend für jeden mit `control` (E124, E132, E258).
  - „CLI gegen einen Kern ohne Fenster dasselbe Ergebnis“ aus dem ersten Kriterium heißt hier: Der Kern ohne Fenster kennt die Operation, und die CLI bekommt `human-only`, wie das vierte Kriterium es verlangt. Dass der Handler ohne Fenster dasselbe tut, zeigt der Besitzer am Tor über den Diensten dieses Kerns.
- 2026-12-27: Der angefangene Teil (`a41394870`) ist mit `63007eef8` herausgenommen. Darin fehlten den Fensterrouten die Quellen der Prüfung, und die Operationen hatten weder Handler noch Eintrag im Katalog. Er lässt sich mit `git revert 63007eef8` zurückholen.
- 2026-12-27, gebaut auf dem angefangenen Teil (`git revert 63007eef8`), dem Handler, Einträge im Katalog und die Fensterrouten fehlten. Alle sechs Operationen stehen in `decide-about-tickets.ts`, jede mit `callers: 'human'`. `workflow.setFeatureFastlane` gehört dazu (Kommentar vom 25.12.).
  - **Einstellungsschicht:** `workflow.setIndependentReview` bleibt vorerst eine eigene Operation, der Schalter in `independent-reviews.json`. Als Definition ginge er nur mit einem Umzug der alten Werte, denn sonst wäre eine heute eingeschaltete Prüfung nach dem Update aus; dieselbe Datei hält auch die Vermerke der Prüfläufe, und das Fenster muss einen unlesbaren Wert nennen. Genau das ist app-rahmen/139. Dort zieht noch um: der Wert je Ordner als Definition mit Rechten und dem strengsten Wert „aus“, der Umzug mit Sicherung (Vermerke bleiben, wo sie sind), das Erben eines Worktrees (E324; heute gilt der Schalter nur für genau den Ordner, ein Worktree ohne eigenen Eintrag ist aus) und die Anzeige eines unlesbaren Werts.
  - **Die drei Regeln gelten trotzdem:** nie im Projektordner (eine gleichnamige Datei im Projekt bleibt ohne Wirkung), unlesbar oder ungültig heißt aus, nur der Mensch setzt. Je Regel ein Test.
  - **Dateien am Tor** (`src/main/agent-api`, dort arbeitet Codex 1): neu `board/decision-handlers.ts`, in `handlers.ts` drei Zeilen, in `board/feature-handlers.ts` ist die Antwort je Feature jetzt eine Funktion (`featureChange`). `gate.ts` und die Dateien der Geräte sind unverändert.
  - Keine Operation brauchte Code nur für CLI oder MCP. `AGENT_API_VERSION` ist nicht erhöht.
  - **Gleich für das Fenster:** Alle Anfragen behalten Kennung und Form. Zwei Feinheiten: Das Ticket nach einer Entscheidung liest das Fenster aus `board.watch`, wie seit 72 bei jeder Änderung; ist es dort nicht mehr zu sehen, heißt es `changed`. Und eine Marke wartet jetzt, bis eine andere Änderung am selben Feature fertig ist.
  - Eine wörtliche Erwartung aus 82 ist ersetzt: `board-review-write-catalog.test.ts` verlangte, dass es keine Operation zum Abnehmen gibt. Jetzt nennt der Test die drei, die es gibt, und verlangt an jeder „nur der Mensch“.
  - Die Prüfläufe selbst starten weiter nur, solange ein Fenster die Umgebung zeigt (`wire-reviews.ts`); daran ändert dieses Ticket nichts.
- 2026-12-27, geprüft an `ca643cae`: die Tests unter `tests/unit/main/app/` (Board, Tor, Datenordner, Zusammenbau), `tests/unit/main/{workflow,agent-api,ipc/routes,independent-review}`, `tests/unit/shared/{agent-api,contract,i18n}`, Stores und Komponenten der Prüfung und der Marken; `npm run typecheck` und `vue-tsc`; ESLint über die geänderten Dateien; `quality:change` gegen den Stand davor ohne sicheren neuen Befund (CRAP geschätzt); 17 Regeltests einzeln. Das siebte Kriterium bleibt offen: Seine Tests laufen, die E2E-Journeys (Prüfung, schnelle Abnahme, Schalter an Feature und Epic) liefen hier nicht. Nicht geprüft: laufende App, E2E, Bau, CI, Windows und macOS.
- Schon vorher rot und nicht von hier: 16 Fälle in `tests/unit/main/workflows/files.test.ts` (seit `17e23eea` nennt eine Ablehnung auch `entry`, der Test erwartet nur `reason`; gehört zu 85) und `npm run format:check` an `tests/lint/feste-texte.test.ts`. `check:push` ist darum hier rot; `oxlint` über alles brach zudem am Speicher ab (SIGKILL), über die geänderten Dateien besteht es.
- 2026-12-27, E2E an `dd8145456`: Als `root` wirkt Schreibschutz nicht, darum scheiterten im ersten Lauf die drei Fälle, die ein schreibgeschütztes Ticket erwarten. Ohne die Rechte `dac_override` und `dac_read_search` (`setpriv`) bestehen sie, zusammen mit den übrigen ihrer Dateien (10 von 10). Nicht geprüft: Windows und macOS.
