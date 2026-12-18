# Karte: Prozesse und Zusammenbau

Stand: `main` bei 6b987b634, erfasst am 18. Dezember 2026. Beschreibt den Ist-Zustand.

## Verantwortung

Der Baustein legt fest, welche Prozesse laufen und wie der Hauptprozess entsteht, startet und endet.

Er tut:

- den Hauptprozess aus Teilen bauen (`compose`) und die echten Teile wählen (`hostParts`)
- jede Ressource in eine Liste eintragen (`own`) und daraus Abbau und Schritte beim Beenden ableiten
- nur eine Instanz je Profil zulassen, ein zweiter Start holt das Fenster nach vorn
- Fenster öffnen, merken (Größe, Lage, Layout), schließen oder in den Tray legen
- das Beenden als einen Ablauf führen: Rückfrage, Schritte mit Zeitgrenze, genau ein `app.quit()`
- das native Menü, das Protokoll, die Startzeit und die Absturzberichte
- jede Seite schützen (keine Navigation, kein neues Fenster, keine Rechte) und ihren Bereich (`WindowScope`) führen
- Build und Paket: Bündel für Hauptprozess, Preload und Oberfläche, Fuses, Dateilisten je System

Er tut nicht:

- Fachlogik von Sessions, Terminals, Board, Git oder Explorer (die Funktionen unter `src/main/<funktion>/`)
- den Vertrag und die Routen (`vertrag-und-ipc`)
- die Adapter selbst (`kern-und-ports`)
- die Ladeschritte in der Oberfläche (`oberflaechen-architektur`)

## Prozessmodell

| Prozess | Code | Gebaut als | Wer startet ihn |
|---|---|---|---|
| Hauptprozess (Node + Electron, ESM) | `src/main/index.ts` | `out/main/index.js` (electron-vite `main`) | das Programm |
| Preload (Sandbox, CommonJS) | `src/preload/index.ts` | `out/preload/index.cjs` (`electron.vite.config.ts:8-16`) | jedes `BrowserWindow` (`src/main/adapters/electron/windows.ts:160`) |
| Oberfläche je Fenster (Vue) | `src/renderer/` | `out/renderer/`, geladen über `app://minimap`, beim Entwickeln vom Dev-Server (`src/main/adapters/electron/windows.ts:133`, `:186`) | `windows.ts` |
| Arbeits-Threads der Oberfläche | Vorschau, Dateisuche | Worker im Bündel der Oberfläche | die Oberfläche |
| PTY-Helfer (nur Windows, `utilityProcess`) | `src/main/adapters/node-pty/win32/process.ts` | eigenes Modul über `?modulePath` (`src/main/adapters/node-pty/win32/pty.ts:23`, `:240`) | `pty.warmUp()` nach „bereit“ (`src/main/app/compose.ts:445`) |
| Gäste des Studios | `WebContentsView` | eigene Renderer | Browser-Host im Studio |
| `minimap-inbox` (MCP über stdio) | `src/main/app/inbox-stdio.ts`, Einstieg `scripts/package/inbox-entry.mjs` | eigenes Bündel und Node-SEA (`npm run build:inbox`), im Paket unter `resources/bin/` (`electron-builder.yml`, `extraResources`) | `claude` über `--mcp-config` |
| Studio-Werkzeug (MCP) | `src/main/adapters/studio-tool/server.ts` | nur beim Entwickeln: Programm der App mit `ELECTRON_RUN_AS_NODE` (`src/main/adapters/studio-tool/host.ts:49`, `:119`); im Paket fehlt der Weg, weil die Fuse `runAsNode` aus ist | `claude` |
| Paketprobe | `src/main/app/qualify-session-storage.ts` | Teil des Hauptprozesses, Schalter `--qualify-session-storage` (`src/main/index.ts:6-13`) | CI und Skripte |
| Kindprozesse | `claude`, `codex`, Shells in der PTY; `git`, `rg`, `ps`, Vorbereitung eines Worktrees | Programme des Systems | Adapter |
| Crashpad | Absturzberichte, nur lokal | Electron | `diagnostics.startCrashReports()` vor „bereit“ (`src/main/app/compose.ts:209`) |

Kein Daemon: Der Kern bleibt im Hauptprozess ([ADR 0024](../../../docs/adr/0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md)).

## Aufbau

| Modul | Pfad | Ein Satz |
|---|---|---|
| Einstieg | `src/main/index.ts` | Wählt zwischen Paketprobe und App und ruft `compose(hostParts(), hostShell)`. |
| Zusammenbau | `src/main/app/compose.ts` | Baut alle Teile in fester Reihenfolge, meldet Routen und Ereignisse an und startet nach „bereit“ Menü, Tray und das erste Fenster. |
| Echte Teile | `src/main/app/host-parts.ts` | Der einzige Ort, der Adapter für den Zusammenbau wählt; der E2E-Einstieg ersetzt die Plattform. |
| Teile-Vertrag | `src/main/app/app-parts.ts` | `AppParts`: was der Hauptprozess von außen bekommt. |
| Teilbauten | `src/main/app/*-parts.ts`, `inbox-lifecycle.ts`, `provider-registry.ts`, `native-lifecycle.ts`, `wire-reviews.ts`, `workflow-actors.ts` | Ausgelagerte Stücke des Zusammenbaus je Funktion (Autopilot, Inbox, Studio, Worktrees, Tray, Anbieter, Reviews, Workflows). |
| Fachlogik im Zusammenbau | `src/main/app/aggregate-sessions.ts`, `direct-aliases.ts`, `session-migration.ts`, `workflow-session-*.ts`, `workflow-prompt.ts`, `inbox-resume.ts`, `inbox-autopilot.ts` | Logik, die mehrere Funktionen verbindet und darum heute im Zusammenbau liegt (siehe Schulden). |
| Lebenszyklus der App | `src/main/app/lifecycle.ts` | Die eine Liste der Ressourcen; `quitSteps()` leitet die Schritte beim Beenden ab. |
| Beenden | `src/main/app/quit-flow.ts`, `quit-drain.ts` | Ablauf mit Phasen `idle`, `asking`, `allowed`, `running`, `done`; Terminals trennen und höchstens `waitMs` warten. |
| Fenster-Regeln | `src/main/app/window-lifecycle.ts` | Rein: Schließen verbirgt oder schließt, letztes Fenster beendet oder nicht, `activate` zeigt was. |
| Startfehler | `src/main/app/start-failure.ts` | Protokollieren, melden, abbauen, mit 1 enden. |
| Besitz | `src/main/lifecycle/index.ts` | `Scope` (own, disown, dispose, Kind mit `parent`) und `disposeAll`. |
| Fenster | `src/main/windows/` | Register, Öffnen und Schließen (`windows.ts`), Zustand und Layout je Umgebung, Verlassen mit Rückfrage (`leave.ts`), Aufmerksamkeit, Titel, Grenzen für Links. |
| Beenden-Fragen | `src/main/quit/` | Rückfrage beim Beenden der App und beim Stoppen einer Session (`quit-question.ts`, `stop-question.ts`, `stop.ts`). |
| Seite | `src/main/page/` | Was der Hauptprozess von einer Seite weiß: `publish`, `WindowScope`, Hinweise, Rückfragen, Schutz, Gesundheit, Bilder-Schema, `checkOutgoing`. |
| Menü | `src/main/menu/` | Das App-Menü, seine Befehle, „Über Minimap“, das Rechtsklick-Menü einer Kachel. |
| Diagnose | `src/main/diagnostics/` | Das eine Protokoll (JSON-Zeilen auf stdout und in `main.log`), Kennung je Anfrage, Startbericht, Drossel. |
| Preload | `src/preload/` | Legt `window.minimap` aus `createApi(transport)` an, mehr nicht. |
| Build | `electron.vite.config.ts`, `electron-builder.yml`, `scripts/package/` | Drei Bündel, Paket je System mit Fuses, Prüf- und Rauchskripte je Paket. |

```mermaid
flowchart TD
  idx[src/main/index.ts] --> hp[app/host-parts.ts]
  idx --> cmp[app/compose.ts]
  hp -->|wählt| ad[adapters/*]
  cmp --> lc[app/lifecycle.ts<br/>own]
  lc --> scope[lifecycle/Scope]
  cmp --> parts[app/*-parts.ts]
  parts --> fn[Funktionen<br/>sessions, terminal, workflow …]
  cmp --> win[windows/]
  cmp --> qf[app/quit-flow.ts]
  qf --> qq[quit/]
  qf -->|steps| lc
  cmp --> menu[menu/]
  cmp --> diag[diagnostics/]
  cmp --> router[ipc/router + routes/all]
  win --> page[page/<br/>WindowScope, publish]
  page --> scope
  win -->|BrowserWindow| pre[preload/index.ts]
  pre --> ui[Oberfläche je Fenster]
  ad -->|utilityProcess, nur Windows| ptyh[PTY-Helfer]
```

## Schnittstellen

Bietet an:

- `compose(parts, shell): Disposable` (`src/main/app/compose.ts:75`), Aufrufer: `src/main/index.ts`, `tests/e2e/build/main.ts`, `tests/e2e/build/main-real.ts`, `tests/unit/main/app/compose.test.ts`
- `hostParts(platform?)`, `hostShell` (`src/main/app/host-parts.ts:72`, `:183`)
- `AppParts` (`src/main/app/app-parts.ts:38`): die Naht für Tests und den E2E-Einstieg
- `own()` der Liste und `Shutdown` (`src/main/app/lifecycle.ts:22`): jeder Dienst, der beim Beenden etwas abschließen muss
- `Scope`, `ParentScope`, `disposeAll` (`src/main/lifecycle/index.ts`); `WindowScope`, `WindowPart`, `ScopeOf` (`src/main/page/window-scope.ts`)
- `createWindows`, `AppWindows`, `createLeave`, `createLayoutStore` (`src/main/windows/index.ts`); `createQuit`, `stopIfFree` (`src/main/quit/index.ts`); `installMenu`, `showSessionMenu` (`src/main/menu/index.ts`); `processLog`, `outsideRequests`, `rateLimit`, `createStartReport` (`src/main/diagnostics/index.ts`)

Hängt ab von:

- der Hülle `AppShell` (`src/main/ports/app-shell.ts`), umgesetzt in `src/main/adapters/electron/app-shell.ts`
- Ports `AppWindows`/`WindowHost`, `MenuHost`, `Diagnostics`, `PtyPort`, `AppData` (`src/main/ports/`)
- allen Funktionen unter `src/main/` über ihre `index.ts`
- dem Router und `routeAll` (`src/main/ipc/router.ts`, `src/main/ipc/routes/all.ts`)
- dem Katalog der Umgebungsvariablen (`src/shared/env-catalog.ts`)

## Abläufe

**Start** (`src/main/app/compose.ts`)

```
index.ts
└─ compose(hostParts(), hostShell)
   ├─ setAppUserModelId (nur Windows)                         :77
   ├─ requestSingleInstance → sonst exit(0)                    :80
   └─ build()
      ├─ createAppFiles, processLog, createLifecycle          :98-105
      ├─ composeProviders, pty (own), createWindowScopes      :116-135
      ├─ Studio, Terminals, Inbox, Board, Settings, Language  :139-173
      ├─ parts.windows(...)  ← meldet app:// als privilegiert an (Adapter)
      ├─ Worktrees, Sessions, Autopilot, native Sessions      :213-285
      ├─ createRouter                                         :294
      ├─ guardEveryPage, guardPreviewFrames, terminalDrain    :381-395
      ├─ quitFlow(...)                                        :397
      └─ whenReady →                                          :431
         ├─ restrictPermissions, Schemata app/Vorschau/Bilder
         ├─ pty.warmUp()
         ├─ handleRequests() → routeAll(router, …)
         ├─ followWorkflow, Menü, Tray
         ├─ showStartWindow → startReport.window
         └─ startupStatus.start() (Anbieter im Hintergrund)
```

**Beenden** (`src/main/app/quit-flow.ts`)

```
before-quit
├─ quiet() → allow(), durchlassen                    :182
└─ sonst preventDefault → question()
   └─ ask(): historyGuard.ask(quit.mayQuit(...))     compose.ts:400
      └─ ja → allow(), app.quit()
will-quit
└─ finish(): steps() = lifecycle.quitSteps()
   ├─ je Shutdown: terminals.detach, Aufzeichnung speichern, Warten auf Terminals (≤ waitMs)
   └─ dispose: Liste rückwärts (Fensterbereiche vor PTY-Port)
Windows: query-session-end → Rückfrage; session-end → sofort finish()
```

**Fenster schließen** (`src/main/windows/windows.ts`, `src/main/app/window-lifecycle.ts`)

```
close
├─ hidesOnClose() (Tray da und Einstellung „in den Tray“) → verbergen
└─ askBeforeClosing → leave (ungespeicherte Entwürfe) und mayCloseShells → schließen
window-all-closed (compose.ts:483)
└─ quitsWhenAllClosed(platform, hidesOnClose) und keine Hintergrundzustellung → quitting.request
```

## Regeln und Leitplanken

| Regel | Werkzeug |
|---|---|
| `compose` importiert keinen Adapter; nur `host-parts.ts` wählt sie (architecture/92) | kein Lint für `compose.ts` allein (`src/main/app/**` darf Adapter, `eslint.config.js:68`, `:122`); indirekt `tests/unit/main/app/compose.test.ts`, der ohne `vi.mock` läuft und an einem Electron-Import scheitern würde |
| Nur der Einstieg kennt `app`; `app` darf alles (Zone `app`, `.fallowrc.jsonc:151`; Zone `assembly`, `.fallowrc.main.jsonc:79`) | fallow, `tests/lint/richtungen.test.ts` |
| `windows`, `quit`, `menu`, `diagnostics`, `lifecycle` sind Funktionen mit `index.ts` und fester Ordnung (`.fallowrc.main.jsonc:85-120`) | fallow (`.fallowrc.main.jsonc`), `tests/lint/ordner-des-hauptprozesses.test.ts` |
| `page` darf nur `diagnostics` und `lifecycle` (`.fallowrc.main.jsonc:90`) | fallow |
| `electron` nur in `src/main/app/`, `src/main/adapters/electron/`, `src/preload/` | ESLint (`allowedModules.electron`), `tests/lint/grenzen.test.ts` |
| `ipcMain`, `app.getPath` nur im Zusammenbau; `process.platform` nur in der Plattformwahl | ESLint (`allowedCalls`), `tests/lint/grenzen.test.ts` |
| Kein Zustand auf Modulebene im Hauptprozess; zwei Aufrufe von `compose` teilen nichts | ESLint (`allowedCalls.moduleState`), `tests/lint/kein-zustand-auf-modulebene.test.ts`, `tests/unit/main/app/compose.test.ts` |
| Genau ein `app.quit()` (`src/main/app/quit-flow.ts:127`) | `tests/lint/grenzen.test.ts` |
| Reihenfolge des Starts und vollständiger Abbau | `tests/unit/main/app/compose.test.ts` („startet in fester Reihenfolge“, „baut alles wieder ab“) |
| Höchstens 400 Codezeilen je Datei | ESLint `max-lines` |
| Fuses im Paket wie in `electron-builder.yml:32-38` | `tests/unit/scripts/fuses.test.ts`, `scripts/lib/fuses.mjs`, `scripts/package/check-*-package.mjs` |
| Was der Hauptprozess schickt, passt zum Vertrag | `checkOutgoing` (`src/main/page/outgoing.ts`), im E2E-Bau über `MINIMAP_CHECK_OUTGOING` (`tests/e2e/build/electron.vite.config.ts:7`) |
| Budget des Einstiegs der Oberfläche | `npm run budget` (`scripts/quality/entry-budget.mjs`) |
| Jede Seite: Sandbox, Kontextisolation, keine Node-Integration | `src/main/adapters/electron/windows.ts:163-165`, `src/main/page/page-guards.ts`, `tests/unit/main/page/page-guards.test.ts` |

## Erweiterungspunkte

- **Neuer Dienst mit Abbau oder Abschluss beim Beenden:** in einer Funktion `createX` bauen, in `compose` aufrufen und mit `own()` eintragen; braucht er beim Beenden Zeit, liefert er `{ name, shutdown }` (`src/main/app/lifecycle.ts:22`).
- **Neuer Port mit Adapter:** Port unter `src/main/ports/`, Adapter unter `src/main/adapters/<bibliothek>/`, Feld in `AppParts`, Wahl in `host-parts.ts`, Ersatz in `tests/fakes/` ([Rezept](../../../docs/howto/port-mit-adapter.md)).
- **Menübefehl:** [Rezept Menübefehl mit Kürzel](../../../docs/howto/menuebefehl-mit-kuerzel.md).
- **Etwas je Fenster:** an den `WindowScope` der Seite hängen (`scopeOf(page).own(...)`), nicht an die App-Liste.
- **Neue Datei im Paket:** in alle drei Listen unter `mac`, `win`, `linux` in `electron-builder.yml` (die allgemeine Liste gilt nicht, siehe Schulden).
- **Neuer Hilfsprozess:** als `utilityProcess` hinter einem Port (Muster `src/main/adapters/node-pty/win32/pty.ts`), Ende über `own()`.

## Kennzahlen

| Ordner | Dateien | Zeilen (`wc -l`) | Unit-Tests (Dateien, Zeilen) |
|---|---|---|---|
| `src/main/index.ts` | 1 | 14 | über `compose.test.ts` und E2E |
| `src/main/app/` | 34 | 3 895 | 42 Dateien, 6 887 Zeilen (davon 11 Dateien für andere Ordner, siehe Schulden) |
| `src/main/lifecycle/` | 1 | 72 | 2, 123 |
| `src/main/windows/` | 13 | 1 260 | 14, 2 175 |
| `src/main/quit/` | 8 | 697 | 6, 1 217 |
| `src/main/page/` | 8 | 610 | 6, 780 |
| `src/main/menu/` | 5 | 331 | 4, 415 |
| `src/main/diagnostics/` | 5 | 386 | 5, 470 |
| `src/preload/` | 2 | 72 | 1, 64 |
| Build | `electron.vite.config.ts` 27, `electron-builder.yml` 132 | | `tests/unit/scripts/` |

Größte Dateien: `src/main/app/compose.ts` 488 Zeilen (396 Codezeilen, Grenze 400), `src/main/windows/windows.ts` 360, `src/main/menu/menu.ts` 259, `src/main/diagnostics/logger.ts` 236, `src/main/app/provider-registry.ts` 230, `src/main/app/quit-flow.ts` 214, `src/main/app/native-lifecycle.ts` 211.

Abdeckung grob: Jeder Ordner hat einen Spiegel unter `tests/unit/main/`. Ohne eigene Testdatei, aber über `compose.test.ts` oder Nachbartests erreicht: `app/start-failure.ts`, `app/inbox-parts.ts`, `app/inbox-lifecycle.ts`, `app/studio-parts.ts`, `app/studio-tool-parts.ts`, `app/worktree-parts.ts`, `app/browser-sources.ts`, `app/workflow-session-consent.ts`, `app/workflow-interactive.ts`, `windows/close-hides.ts`, `windows/workspace-changes.ts`, `quit/create-quit.ts`.

## Schulden und Reibung

1. `src/main/app/compose.ts` hat 396 Codezeilen bei einer Grenze von 400. Folge: Jede neue Funktion braucht vorher einen Umbau; drei Dateien nennen das schon als Grund ihrer Existenz (`src/main/app/autopilot-parts.ts:5`, `src/main/app/unattended-start-parts.ts:3`, `src/main/app/worktree-parts.ts:5`).
2. `handleRequests` baut ein Objekt `RouteDependencies` mit rund 60 Feldern mitten im Zusammenbau (`src/main/app/compose.ts:299-376`). Folge: Fast ein Fünftel der Datei ist Weiterreichen, und jede neue Route verlängert `compose.ts`.
3. Der Zusammenbau greift über Pfeilfunktionen auf Konstanten zu, die erst weiter unten entstehen: `later` (`:138`), `worktrees.rootsOf` (`:149`), `sessions`, `windows`, `quitting`, `autopilot` (`:155`), `broadcast` (`:172`, entsteht `:199`), `registry`, `nativeSessions`, `historyGuard` (`:176-177`, entstehen `:197`, `:259`, `:284`), dazu `let appMenu` (`:297`). Folge: Ruft ein Teil den Rückruf schon beim Bauen, scheitert der Start mit einem `ReferenceError`; kein Typ und kein Lint zeigt das, nur die Reihenfolge im Text.
4. `src/main/app/` mischt Zusammenbau mit Fachlogik: `aggregate-sessions.ts` (32 Zeilen mit `if`, `for` oder `case`), `workflow-session-delivery.ts`, `workflow-session-consent.ts`, `inbox-resume.ts`, `inbox-autopilot.ts`, `direct-aliases.ts`, `session-migration.ts` (mit `node:fs` und dem Adapter `../adapters/sqlite/profile`, `src/main/app/session-migration.ts:3-4`). Folge: Die Zone `app` darf alles, auch `node:fs` und Adapter (`eslint.config.js:68`), also schützt keine Grenze diese Logik; [ADR 0015](../../../docs/adr/0015-hauptprozess-als-duenne-schicht.md) und `docs/architecture.md` beschreiben `app/` als reinen Zusammenbau.
5. `src/main/app/inbox-stdio.ts` ist ein zweiter Zusammenbau für einen eigenen Prozess (`minimap-inbox`) und importiert Adapter direkt (`src/main/app/inbox-stdio.ts:1-18`). Folge: Zwei Wurzeln im selben Ordner, nur eine heißt so. PR #49 entfernt die Datei.
6. Unter `tests/unit/main/app/` liegen 11 Testdateien, die nichts aus `src/main/app/` prüfen: `git-checkout-root`, `git-commit-protection`, `git-discard-protection`, `git-panel-acceptance`, `git-panel-native`, `git-panel-removal`, `git-start-guard`, `git-writer`, `stash-identity` (alle `src/main/git/`), `codex-ownership` (`src/main/sessions`), `page` (`src/main/ports/page`). Folge: Der Spiegel `tests/unit/` stimmt hier nicht; wer Tests zu `git` sucht, findet sie nicht.
7. Das Schema `app://` wird als Nebenwirkung der Fabrik des Fenster-Adapters als privilegiert angemeldet (`src/main/adapters/electron/windows.ts:136-139`), aufgerufen über `parts.windows(...)` (`src/main/app/host-parts.ts:115-119`, `src/main/app/compose.ts:179`). Folge: Wer das Bauen der Fenster hinter „bereit“ verschiebt, bricht das Laden der Oberfläche im Paket, ohne dass ein Test im Zusammenbau es bemerkt.
8. `electron-builder.yml` pflegt dieselbe Dateiliste viermal: allgemein (`:7-15`), `mac` (`:54-62`), `win` (`:73-83`), `linux` (`:119-127`). Die allgemeine gilt laut Kommentar (`:42-44`) für kein System. Folge: Eine neue Datei muss an drei Stellen stehen; PR #49 ergänzt deshalb vier Stellen.
9. `src/main/index.ts:6-13` unterscheidet Startarten über `process.argv` direkt im Einstieg; PR #49 fügt eine dritte hinzu (MCP-Prozess). Folge: Der Einstieg wächst je Startart; jede Art baut ihre Teile selbst und umgeht `hostParts`.
10. Das Beenden ist auf zwei Orte verteilt: Ablauf und Schritte in `src/main/app/quit-flow.ts`, `quit-drain.ts`, die Rückfragen in `src/main/quit/`; dazu stoppt `src/main/quit/stop.ts` Sessions mit `claude stop`. Folge: Der Name `quit` steht für Beenden der App und Stoppen einer Session; wer eines sucht, findet beides.

## Laufende Änderungen

- **PR #49** (`feature/erweiterungen`, Stand 45972c53d): 48 Dateien im Umfang, +1 172/−946 Zeilen.
  - `src/main/index.ts`: dritte Startart `--minimap-mcp-server=<art>` (`app/mcp-server-mode.ts`); damit läuft das Studio-Werkzeug auch im Paket.
  - `electron.vite.config.ts`: zweiter Einstieg `out/main/extension-host.js`, ein Erweiterungs-Host als `utilityProcess`.
  - `src/main/app/`: neu `extension-host-parts.ts`, `contribution-parts.ts`, `scheme-parts.ts`; die `inbox-*.ts` und `inbox-stdio.ts` fallen weg; `compose.ts` bleibt bei 395 Codezeilen.
  - `src/main/page/`: `window-scope.ts` wird durch `connection-scope.ts` ersetzt, neu `event-sink.ts`; `quit/`, `windows/`, `menu/` folgen dem.
  - `electron-builder.yml`: `packages/extension-api/**` in allen vier Dateilisten.
- Offene Pläne: [.scratch/architecture/specs/tauri-readiness.md](../../architecture/specs/tauri-readiness.md) (Hülle austauschbar), [twelve-factor.md](../../architecture/specs/twelve-factor.md) (Budget für Start und Beenden, architecture/121).

Die Tickets 02 und 03 dieses Bereichs fassen `compose.ts` an und sollten nach dem Merge von PR #49 beginnen.

## Bestehende Tickets zu diesem Baustein

Stand 18. Dezember 2026, nach der Konsolidierung ins Epic „Software Design“ (Zuordnung in [software-design.tsv](../../../docs/agents/scratch-migration/software-design.tsv)). Offen heißt: Status nicht `resolved`, `archived` oder `wontfix`; die Prüfspalte ist `stage: verify`. Der Status hinter jedem Ticket ist der Stand beim Erfassen der Karte.

### Umgezogen

Offene Tickets, die jetzt in diesem Baustein stehen.

- prozesse-und-zusammenbau/07 — Entscheidung: Funktionen, die es nur in Electron gibt — ready-for-human — passt, weil es die Bindung des Prozessmodells an Electron betrifft. (früher `architecture/50`)
- prozesse-und-zusammenbau/08 — Paket schlanker und vollständig — ready-for-human — passt, weil `electron-builder.yml`. (früher `infrastructure/05`)
- prozesse-und-zusammenbau/09 — macOS: Inhalt des Pakets, Entwicklung neben der installierten App — ready-for-human — passt, weil Paket und Einzelinstanz je Profil. (früher `infrastructure/06`)
- prozesse-und-zusammenbau/10 — Linux-Paket prüfen und in den Desktop einbinden — ready-for-agent — passt, weil Paket unter Linux. (früher `infrastructure/09`)
- prozesse-und-zusammenbau/11 — Hauptprozess robuster — ready-for-human — passt, weil Verhalten des Hauptprozesses über die Zeit und abgestürzte Seiten (`page-health.ts`). (früher `reliability/02`)
- prozesse-und-zusammenbau/12 — Menüs und Fenster nach architecture/93 von Hand prüfen — ready-for-human — passt, weil Menü- und Fenster-Adapter an der echten App. (früher `app-rahmen/47`)

### Bei Nachbarbausteinen

Berühren diesen Baustein, stehen aber in einem Nachbarbaustein.

- testarchitektur/48 — Fenster und App-Rahmen im Hauptprozess mit Vitest prüfen — needs-triage, ein Kriterium offen — passt, weil Tests von `windows/` und `app/`.
- testarchitektur/34 — CRAP: Tests für den übrigen Hauptprozess — ready-for-agent — passt teilweise (`menu`, `windows`); nennt Pfade wie `src/main/menu.ts`, die es nicht mehr gibt, ist also vermutlich überholt.

### In der Prüfspalte (bleibt)

Umgesetzt, warten auf die Abnahme; sie bleiben in ihrem Bereich, bis sie geschlossen sind.

- architecture/120 — Logs als Strom — ready-for-agent, Prüfspalte, ein Kriterium offen (Windows-Paket ohne Konsole) — passt, weil `src/main/diagnostics/logger.ts`.
- architecture/89 — Ein Abbau: Beenden und `dispose` aus einer Liste — ready-for-agent, Prüfspalte — passt, weil `src/main/app/lifecycle.ts`.
- architecture/92 — `compose` importiert keinen Adapter — ready-for-agent, Prüfspalte — passt, weil `compose.ts`/`host-parts.ts`.
- architecture/93 — Electron aus der Hülle in die Adapter; Kontextmenüs über einen Port — ready-for-agent, Prüfspalte — passt, weil Hülle und Menü.
- architecture/99 — Ein Besitz-Primitiv `createScope`; `WindowPart` im Zusammenbau — ready-for-agent, Prüfspalte — passt, weil `src/main/lifecycle/`, `src/main/page/window-scope.ts`.
- architecture/108 — Die Ordner des Hauptprozesses als Funktionen mit Einstiegsdatei — ready-for-agent, Prüfspalte — passt, weil die Ordnung der Funktionen um den Zusammenbau.
- architecture/38 — Eine Quit-Pipeline — ready-for-agent, Prüfspalte — passt, weil `quit-flow.ts`.
- architecture/41 — Fenster-Register nach `Page`, Routen auf `Page` — ready-for-agent, Prüfspalte — passt, weil `src/main/windows/`, `src/main/page/`.
- architecture/47 — Dialog-, Shell- und Zwischenablage-Host — ready-for-agent, Prüfspalte — passt, weil `SystemHost` im Zusammenbau.
- architecture/31 — Lint-Ratsche: `electron` nur in `app/` und `adapters/electron/` — ready-for-agent, Prüfspalte — passt, weil Leitplanke dieses Bausteins.
- architecture/119 — Katalog der Umgebungsvariablen — ready-for-agent, Prüfspalte — passt, weil `hostParts` und `processLog` ihn lesen.
- architecture/16 — Links über `app.openExternal` statt `window.open` — ready-for-agent, Prüfspalte — passt, weil `src/main/windows/window-guards.ts`.
- architecture/33 — `leave.ts` auf `windowQuestions` — ready-for-agent, Prüfspalte — passt, weil `src/main/windows/leave.ts`.
- architecture/91 — Wächter über den Zusammenbau; ein Helfer fürs Folgen — ready-for-agent, Prüfspalte — passt, weil der eine Wächter in `AppParts`.
- architecture/76 — Entscheidung: Ordnerumzug nach `features/` — ready-for-agent, Prüfspalte (entschieden: kein Umzug) — passt, weil Ordnung von `src/main/`.
- app-rahmen/27 — Rückfrage beim Beenden der App in der Oberfläche — ready-for-agent, Prüfspalte — passt, weil `src/main/quit/quit-question.ts`.
- app-rahmen/32 — Start ohne Warten auf Claude Code — ready-for-agent, Prüfspalte — passt, weil Reihenfolge des Starts in `compose.ts`.
- app-rahmen/53 — Eigenes Menü „Diagnose“ — ready-for-agent, Prüfspalte — passt, weil `src/main/menu/menu.ts`.
- reliability/11 — Absturzberichte, nur lokal — ready-for-agent, Prüfspalte — passt, weil Crashpad im Start.
- reliability/12 — Absturzberichte unter Windows und macOS in der CI prüfen — ready-for-agent, Prüfspalte — passt, weil Crashpad.
- reliability/14 — Abschluss des Diagnoseexports prüfen — ready-for-agent, Prüfspalte — passt, weil `diagnostics.stop` als Schritt beim Beenden.
- security/06 — Die Oberfläche über `app://` statt `file://` — ready-for-agent, Prüfspalte — passt, weil Laden der Fenster.
- security/08 — Regel für Electron-Upgrades; Fuses auch im macOS-Paket prüfen — ready-for-agent, Prüfspalte — passt, weil Fuses und Paket.
- infrastructure/10 — `check:full` prüft das Linux-Paket — ready-for-agent, Prüfspalte — passt, weil Paketprüfung.
- infrastructure/11 — `check:full` prüft das macOS-Paket — ready-for-agent, Prüfspalte — passt, weil Paketprüfung.
- infrastructure/17 — Windows-Pakettest auf seine eigene Instanz begrenzen — ready-for-agent, Prüfspalte — passt, weil Einzelinstanz im Paket.
- release-workflow/02 — Test-Build für drei Plattformen — ready-for-agent, Prüfspalte, zwei Kriterien offen — passt, weil Bau der Pakete.
- compliance/01 — Lizenz von @xyflow/vue fehlt in der Lizenzliste — ready-for-agent, Prüfspalte — passt, weil `scripts/package/licenses.mjs` und `extraResources`.

### Bleibt im Fachbereich

Produktfunktionen bleiben in ihrem Fachbereich. Technische Tickets bleiben, wenn sie zu einem Plan oder PR #49 gehören, gerade gebaut werden oder nicht eindeutig zu einem Baustein gehören; der Grund steht dahinter.

- architecture/121 — Budget für Start und Beenden — ready-for-agent — passt, weil es Start- und Beendenzeit des Zusammenbaus als Vertrag misst. Bleibt: erst nach PR #49 (Pläne „Kern und Client“ und „12-Factor“).
- app-rahmen/37 — Beenden: Weg ohne Rückfrage, Abmelden vom System, keine Fenster während der Schritte — ready-for-agent, zwei Kriterien offen für Windows und macOS — passt, weil `quit-flow.ts`. Bleibt: Verhalten des Produkts beim Beenden.
- app-rahmen/54 — Nativen Session-Menürückruf an seinen Fensterbereich binden — ready-for-agent, Spalte „Bauen“ — passt, weil `src/main/menu/session-menu.ts` und `WindowScope`. Bleibt: steht in der Spalte „Bauen“.
- performance/05 — Startzeit seit 74df3844 suchen — ready-for-human, Spalte „Bauen“ — passt, weil Startzeit des Hauptprozesses. Bleibt: steht in der Spalte „Bauen“.
- performance/06 — Start eines Renderer-Prozesses unter Windows untersuchen — ready-for-human, Spalte „Bauen“ — passt, weil Prozessmodell der Fenster. Bleibt: steht in der Spalte „Bauen“.

### Hinweise

Verwandt, aber Produktfunktionen im Bereich `app-rahmen` und nicht Architektur: app-rahmen/78 (Tray), app-rahmen/79 (Schließen verbirgt das Fenster), app-rahmen/81 (Linux ohne Tray).
## Offene Fragen

- Wohin gehört Logik, die mehrere Funktionen verbindet, wenn die Ordnung in `.fallowrc.main.jsonc` sie in keine Funktion lässt? Heute landet sie in `app/` (Ticket 04).
- Soll jede Startart (App, Paketprobe, nach PR #49 MCP-Prozess) einen eigenen kleinen Zusammenbau mit `hostParts` bekommen, statt Adapter direkt zu importieren?
- Gehört `src/main/quit/stop.ts` (Session stoppen) zu `quit` oder zu `sessions`?
- Bleibt `minimap-inbox` nach PR #49 ein eigener Hilfsprozess, oder geht er im Erweiterungs-Host auf?
