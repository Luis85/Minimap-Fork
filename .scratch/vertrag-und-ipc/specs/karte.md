# Karte: Vertrag und IPC

Stand: `main` bei 6b987b634, erfasst am 18. Dezember 2026. Beschreibt den Ist-Zustand. Ticket: [01](../issues/01-baustein-erfassen.md).

## Verantwortung

Der Baustein trägt jeden Verkehr zwischen Oberfläche und Hauptprozess:

- Er beschreibt jeden Eintrag als Daten: Kanal, Art (`request`, `message`, `event`), Eingabe, Ergebnis oder Wert als Valibot-Schema, dazu `reads` und optional `key` (`src/shared/contract/define.ts:36-94`).
- Er prüft vor jedem Handler Absender und Eingabe, auch im ausgelieferten Build (`src/main/ipc/router.ts:85-93`), und Ergebnisse und Ereignisse je nach Build (`src/main/page/outgoing.ts:26-33`).
- Er bringt Fehler mit ihrer Art über die Grenze: `ipcError` im Hauptprozess, `remoteFailure` und `failureFrom` in der Oberfläche (`src/shared/failure.ts:127-166`).
- Er baut aus dem Vertrag in einer Schleife die API der Oberfläche (`createApi`, `src/shared/contract/client.ts:184`), die Fake-API der Tests und die Handler-Pflicht der Routen (`router.area`, `src/main/ipc/router.ts:96-110`).

Was er nicht tut: Fachlogik (gehört in die Funktionen unter `src/main/<bereich>/` und in `src/shared`), Lebenszyklus der Fenster und Bereiche je Seite (`src/main/page/window-scope.ts`, Baustein „Prozesse und Zusammenbau“), Zustand der Oberfläche (Stores).

## Aufbau

| Modul | Pfad | Aufgabe |
| --- | --- | --- |
| Bausteine | `src/shared/contract/define.ts` | `request`, `message`, `event`, `schemaOf<T>()`, `ApiOf`, `outgoingProblem`; Kopfkommentar regelt Anfrage oder Nachricht. |
| Vertrag je Bereich | `src/shared/contract/<bereich>.ts` (40 Bereiche) | Je Bereich ein Objekt aus Einträgen; Kanal `bereich.eintrag` in kebab-case. |
| Gesamtvertrag | `src/shared/contract/index.ts` | `contract`, `contractEntries`, `ContractApi`, `MinimapApi`. |
| Gemeinsame Werte | `src/shared/contract/values.ts`, `workflow-values.ts`, `stored-layout.ts` | Wiederverwendete Schemas: Marken (`entry`, `sessionId`), `fileProblemFields`, Text mit Grenze. |
| Client | `src/shared/contract/client.ts` | `Transport` mit seinen Zusagen, `connect` (Hub je Ereigniskanal, Schlange bis alle Anmeldungen gelten), `createApi`. |
| Ereignis je Schlüssel | `src/shared/contract/by-key.ts` | Verteilt ein Ereignis nach einem Feld (`terminalId`, `sessionId`); je Wert gilt die letzte Anmeldung. |
| Rückfrage beim Schließen | `src/shared/contract/leave.ts` | `onLeaveRequested`; antwortet selbst mit Ja, solange die Oberfläche nichts angemeldet hat. |
| Folgen | `src/shared/contract/follow-value.ts` | „Erst anmelden, dann fragen“ mit Zähler `revision`. |
| Router | `src/main/ipc/router.ts` | `createRouter`: `handle`, `on`, `area`; prüft Absender und Eingabe, markiert Fehler, Kennung je Vorgang. |
| Absender | `src/main/ipc/sender.ts` | `fromAppWindow`: nur der Hauptrahmen eines Fensters der App mit der Adresse der App. |
| Routen | `src/main/ipc/routes/<bereich>.ts` (54 Dateien) | Je Bereich `router.area(contract.x, { … })`; reichen an Funktionen weiter. |
| Sammlung | `src/main/ipc/routes/all.ts` | `RouteDependencies` und `routeAll`: steckt jede Route mit ihren Teilen zusammen. |
| Helfer der Routen | `src/main/ipc/routes/window.ts`, `start-cancels.ts`, `manual-reservation.ts`, `terminal-focus.ts`, `extension-flow.ts`, `git-writer.ts`, `handoff-terminal.ts`, `native-automation.ts`, `start-direct.ts` | Teile, die mehrere Routen nutzen oder die eine Route ausgelagert hat; einige halten Zustand (siehe Schulden). |
| Preload | `src/preload/index.ts`, `src/preload/electron-transport.ts` | `window.minimap` = `createApi(electronTransport(ipcRenderer, boot))` plus `pathOfFile`; der Transport entfernt Electrons Vorsatz vor Fehlern. |
| Zugang der Oberfläche | `src/renderer/src/app/api.ts` | Einzige Stelle mit `window.minimap`. |
| Fehler | `src/shared/failure.ts`, `src/renderer/src/errors/readable-error.ts` | `Failed`, `ipcError`, `remoteFailure`, `failureFrom`; Text für den Nutzer. |
| Ereignisse senden | `src/main/page/publish.ts`, `src/main/page/outgoing.ts` | `publish`, `broadcaster`; `checkOutgoing` je Build (`throw`, `log`, `off`). |

```mermaid
flowchart LR
  subgraph shared["src/shared/contract"]
    define[define.ts] --> areas["&lt;bereich&gt;.ts"]
    areas --> index[index.ts: contract]
    index --> client[client.ts: createApi]
    client --> bykey[by-key.ts]
    failure[../failure.ts]
  end
  subgraph preload["src/preload"]
    pre[index.ts] --> et[electron-transport.ts]
  end
  subgraph renderer["src/renderer"]
    api[app/api.ts] --> stores[Stores, Komponenten]
  end
  subgraph main["src/main"]
    router[ipc/router.ts] --> sender[ipc/sender.ts]
    all[ipc/routes/all.ts] --> routes["ipc/routes/&lt;bereich&gt;.ts"]
    routes --> funcs["Funktionen src/main/&lt;bereich&gt;"]
    funcs --> publish[page/publish.ts]
    router --> outgoing[page/outgoing.ts]
    publish --> outgoing
    compose[app/compose.ts] --> router
    compose --> all
  end
  pre --> client
  et --> failure
  router --> failure
  routes --> areas
  api -. window.minimap .-> pre
  et == ipcRenderer.invoke/send ==> router
  publish == webContents.send ==> et
```

## Schnittstellen

Bietet an:

- `contract`, `contractEntries`, `MinimapApi` (`src/shared/contract/index.ts`); Stores rufen `api.<bereich>.<eintrag>(…)` und `api.<bereich>.on<Ereignis>(…)`.
- `Transport` und `createApi` (`src/shared/contract/client.ts:36`, `:184`) für jeden Weg zum Hauptprozess: Electron, Fake-Transport (`tests/support/fake-transport.ts`), Clickdummy (`scripts/clickdummy/workbench.ts`).
- `createRouter` und `Router.area` (`src/main/ipc/router.ts:76`), `fromAppWindow` (`src/main/ipc/sender.ts:25`), `routeAll` (`src/main/ipc/routes/all.ts:213`); aufgerufen in `src/main/app/compose.ts:294` und `:375`.
- `publish`, `broadcaster` (`src/main/page/publish.ts:10`, `:20`) für jede Funktion, die der Oberfläche etwas meldet.
- `ipcError`, `remoteFailure`, `failureFrom` (`src/shared/failure.ts:127`, `:137`, `:160`).

Hängt ab von:

- Valibot (Schemas), `src/shared` (Typen, Marken in `src/shared/brands.ts`, Kataloge in `src/shared/i18n` für die Meldungen des Routers).
- Port `Page` (`src/main/ports/page.ts`) und `RouterIpc` (`src/main/ports/app-shell.ts`) statt Electron.
- `WindowRegistry`, `ScopeOf`/`WindowPart` (`src/main/page/window-scope.ts`) für das Fenster und seine Umgebung.
- Kontext der Vorgänge (`src/main/diagnostics/request-context.ts`) für die Kennung je Anfrage.
- Electron nur im Preload (`contextBridge`, `ipcRenderer`, `webUtils`) und über `RouterIpc` im Zusammenbau.

## Datenfluss und Abläufe

Anfrage aus der Oberfläche (Beispiel `api.git.openFolder({ path })`):

```
Store → api.git.openFolder(input)                       renderer/src/app/api.ts
  → connection.invoke(channel, input)                   shared/contract/client.ts:124 (Schlange bis ready)
    → electronTransport.invoke → ipcRenderer.invoke     preload/electron-transport.ts:32
      → ipcMain.handle(channel) → withRequest(id)        main/ipc/router.ts:113
        → admit: isAppFrame(event) → checked(schema)     main/ipc/router.ts:85-93, ipc/sender.ts:25
        → handler(input, sender)                        main/ipc/routes/git.ts
          → Funktion in src/main/git                    (über index.ts)
        → Fehler: ipcError(error), unexpected → log      main/ipc/router.ts:124-133
        → checkOutgoing(entry, output)                  main/page/outgoing.ts:46
  ← Ablehnung: withoutPrefix → remoteFailure            preload/electron-transport.ts, shared/failure.ts:137
```

Ereignis vom Hauptprozess (Beispiel Branch):

```
branch-watch (poll) → publish(page, git.branch, value)  main/page/publish.ts:10
  → page.isDestroyed()? → checkOutgoing → page.send
    → ipcRenderer.on(channel) → connect.dispatch         shared/contract/client.ts:82 (Kopie der Abonnenten)
      → byKey (bei key) → Listener im Store
Store: followValue(subscribe, request, apply)           shared/contract/follow-value.ts
```

Nachricht (Beispiel `settings.set`): wie die Anfrage, aber `ipc.on`; scheitert der Handler, protokolliert der Router und ruft `onMessageFailed` (Hinweis an das Fenster, `src/main/ipc/router.ts:155-168`).

## Regeln und Leitplanken

| Regel | Werkzeug |
| --- | --- |
| `src/shared/contract` importiert nur `src/shared`, kein Node, kein Electron | fallow-Zonen (`.fallowrc.jsonc`), `tests/lint/richtungen.test.ts` |
| Preload importiert nur `shared`; nur app und ipc importieren `src/main/ipc` | fallow (`.fallowrc.jsonc:190-193`), `tests/lint/richtungen.test.ts` |
| `ipcMain` nur im Zusammenbau, `electron` nur in `app/`, `adapters/electron/`, `preload/` | ESLint `allowedCalls`, `allowedModules.electron`; `tests/lint/grenzen.test.ts` |
| `window.minimap` nur in `src/renderer/src/app/` | ESLint (`eslint.config.js:522`) |
| Komponenten rufen nur Einträge mit `reads: true` | ESLint `componentApi` (`eslint.config.js:375`), `tests/lint/komponenten-ohne-schreiben.test.ts` |
| Jede Anfrage und Nachricht hat einen Handler | Typprüfung über `router.area`; `tests/unit/main/ipc/routes/coverage.test.ts` (jeder Bereich in `routeAll`) |
| Kanalname `bereich.eintrag`, kebab-case, einmalig | `tests/unit/shared/contract/channels.test.ts` |
| Schema und Typ gleich, wo der Typ in `src/shared` steht | `schemaOf<T>()` beim Übersetzen (`define.ts:164`) |
| Ergebnisse und Ereignisse passen zum Vertrag | `checkOutgoing`: wirft in Vitest, protokolliert im Entwicklungs- und E2E-Build, `tests/e2e/run.mjs:241` lässt die Stufe scheitern; aus im ausgelieferten Build |
| Transport hält Anmelden, Reihenfolge, Fehlerform | `tests/unit/shared/contract/transport-conformance.ts` für Fake und Electron |
| Alte Ergebnisformen nicht neu | `tests/lint/ergebnisformen.test.ts` (architecture/110) |
| Jede Eingabe hat Grenzen | nur Regel in `src/shared/contract/CLAUDE.md:12`, kein Werkzeug (Ticket 02) |
| `v.object`, nie `v.strictObject` | nur Regel in `src/shared/contract/CLAUDE.md:13`, kein Werkzeug, 71 Verstöße (Ticket 03) |
| Routen reichen nur weiter, Entscheidungen in `src/shared` | ADR 0015, kein Werkzeug (Tickets 04, 05) |

## Erweiterungspunkte

- Neue Anfrage, Nachricht oder neues Ereignis, neuer Bereich: [Anfrage oder Ereignis](../../../docs/howto/anfrage-oder-ereignis.md). Drei bis fünf Dateien: Vertrag, Route, Store, dazu Typ und Logik.
- Ein Ding, das ein Fenster zeigt und das sich ändert: [Beobachtetes Ding](../../../docs/howto/beobachtetes-ding.md) (`event` mit `revision`, `follow` oder `poll`, `followValue` in der Oberfläche).
- Neues Teil für eine Route: Feld in `RouteDependencies` (`src/main/ipc/routes/all.ts:97`) und [Port mit Adapter](../../../docs/howto/port-mit-adapter.md).
- Neuer Transport: `Transport` implementieren und die Konformitätssuite laufen lassen (`tests/unit/shared/contract/transport-conformance.ts`); Zielbild ADR 0024.

## Kennzahlen

| Ordner | Dateien | Zeilen |
| --- | --- | --- |
| `src/shared/contract` | 52 (`.ts`) | 5937 |
| `src/main/ipc` (ohne `routes`) | 2 | 213 |
| `src/main/ipc/routes` | 54 | 5714 |
| `src/preload` | 2 | 72 |
| `page/publish.ts`, `page/outgoing.ts`, `shared/failure.ts` | 3 | 247 |

Größte Dateien: `src/shared/contract/workflow.ts` (487), `src/shared/contract/git.ts` (460), `src/main/ipc/routes/workflow.ts` (434), `src/main/ipc/routes/all.ts` (417), `src/main/ipc/routes/native.ts` (331), `src/main/ipc/routes/inbox.ts` (302).

Tests: `tests/unit/main/ipc/routes/` 75 Dateien, `tests/unit/main/ipc/` dazu Router und Manifest, `tests/unit/shared/contract/` 20 Dateien, `tests/unit/preload/electron-transport.test.ts`. Ohne gespiegelte Testdatei: 15 Routendateien (etwa `all.ts`, `canvas.ts`, `environments.ts`, `extension-flow.ts`, `manual-reservation.ts`, `review-assets.ts`, `settings.ts`, `studio-check.ts`; einige laufen über andere Tests, `extension-flow.ts` über `tests/unit/main/ipc/routes/native-extensions.test.ts`, `git-writer.ts` und `handoff-terminal.ts` unter `tests/unit/main/app/`), `src/main/ipc/sender.ts`, `src/preload/index.ts` und 33 Vertragsdateien, die nur Schemas halten und über Routentests und `channels.test.ts` laufen.

## Schulden und Reibung

- `src/shared/contract/git.ts:263` und `src/shared/contract/workflow-review.ts:102`: Eingaben `path` und `hash` als `v.string()` ohne Obergrenze. Die Regel „jede Eingabe hat Grenzen“ (`src/shared/contract/CLAUDE.md:12`) prüft kein Werkzeug, Lücken fallen erst im Review auf.
- `v.strictObject` steht 71-mal in 14 Vertragsdateien, etwa `src/shared/contract/inbox.ts:57`, `src/shared/contract/shell.ts:43`, `src/shared/contract/native.ts:40`, `src/shared/contract/interviews.ts` (17), `src/shared/contract/personas.ts` (11). Das widerspricht `src/shared/contract/CLAUDE.md:13`; ein Feld zu viel lässt eine Eingabe scheitern statt es wegzulassen, und zwei Tests (`tests/unit/shared/contract/app.test.ts:22`, `settings.test.ts:25`) sichern die Regel nur für zwei Bereiche.
- Einmal-Freigaben mit Ablauf dreimal von Hand in Routen: `src/main/ipc/routes/extension-flow.ts:30-53` (Token, 120 s), `src/main/ipc/routes/ideation.ts:37-83` (Freigabe, 60 s, höchstens 8), `src/main/ipc/routes/terminal-focus.ts:22-99` (3 s). Jede liest `Date.now()` selbst; ein Test kann den Ablauf nur mit falscher Uhr von Vitest prüfen, und eine Korrektur am Muster muss dreimal geschehen.
- `src/main/ipc/routes/workflow.ts:105-146`: `seedSet`, `keepsConfigPrompts` und `rootProblem` entscheiden über Vorlagen und den Ordner der Tickets in der Route. ADR 0015 will Entscheidungen in `src/shared` oder in der Funktion `src/main/workflow/`; die Datei ist mit 434 Zeilen die größte Route.
- `src/main/ipc/routes/all.ts:326-340`: `routeInbox` bekommt 13 Argumente nach Position (Signatur `src/main/ipc/routes/inbox.ts:62-76`, mit einem Standardwert, der einen Schreiber baut, `:70`); `routeProviders` (`all.ts:260`), `routeNative` (`all.ts:250`), `routeGit` (`all.ts:283`) ebenfalls nach Position. Andere Routen nehmen ein Objekt. Wer eine Route erweitert, muss Reihenfolgen zählen.
- `src/main/ipc/routes/all.ts:224`, `:370`, `:384`, `:390`: `parts.policy?.…`, `list?.holdBackground`, `sessions?.resume`, obwohl `policy` (`:173`), `list` (`:176`) und `sessions` (`:112`) Pflichtfelder sind. Entweder lügt der Typ, oder die Ketten sind tot; beides verwirrt beim Lesen.
- `src/main/ipc/routes/all.ts:201-210`: `setupPolicy` entscheidet über Vertrauen und Provider in der Sammlung der Routen, nicht in `src/main/providers/`.
- `src/main/ipc/routes/all.ts:174`: `ownership: import('../../providers').SessionOwnership` als Typ-Import mitten in der Schnittstelle; `all.ts:1` steht ein Import vor dem Kopfkommentar.
- `src/main/page/publish.ts:12`: Eine Abweichung eines Ereignisses geht an `console.error`, nicht an den `Logger` wie beim Router (`src/main/ipc/router.ts:136`). Sie steht darum nicht in der Protokolldatei und trägt keine Kennung des Vorgangs.
- `tests/unit/shared/contract/channels.test.ts:9`: Der Ausdruck erlaubt mehrere Punkte (`(\.[a-z0-9-]+)+`), die Regel nennt `bereich.eintrag`. Klein; kein eigenes Ticket.

## Laufende Änderungen

PR #49 (Bau-Branch `feature/erweiterungen`, Stand 45972c53d) baut den Baustein stark um, 119 Dateien in diesen Pfaden:

- ADR 0024 umgesetzt: Port `Connection` (`src/main/ports/connection.ts`), `connection-scope.ts` statt `window-scope.ts`, `clients` je Eintrag in `define.ts`, Rahmen (`src/shared/contract/frames.ts`, `frame-transport.ts`, `message-port.ts`), `src/main/ipc/frame-server.ts`. Das sind architecture/112 bis 115 (Commits „architecture/114: gebaut in Welle 7“, „architecture/115: gebaut in Welle 8“).
- Ereignisse und Journal: `src/shared/contract/events/` und `src/main/page/event-sink.ts`.
- Erweiterungen: `src/main/ipc/plugins/` (Canvas, Inbox, Worktrees, Systemmonitor als Erweiterungen), neue Vertragsbereiche `extension-*`, `user-extensions`, `worktrees`, `manifest.ts`; `all.ts` wächst auf 444 Zeilen, `router.ts` wird umgebaut.
- Nicht gelöst von PR #49: `strictObject` (71 Stellen auch dort), Positionsargumente und tote `?.` in `all.ts`, `console.error` in `publish.ts`. Die Tickets 03, 06 und 07 beginnen darum erst nach dem Merge von PR #49, um Konflikte zu sparen.

Offene Pläne: [Kern und Client](../../architecture/specs/kern-und-client.md) (ADR 0024), Live-Zugriff von außen (architecture/116 bis 118).

## Bestehende Tickets zu diesem Baustein

Stand 18. Dezember 2026, nach der Konsolidierung ins Epic „Software Design“ (Zuordnung in [software-design.tsv](../../../docs/agents/scratch-migration/software-design.tsv)). Offen heißt: Status nicht `resolved`, `archived` oder `wontfix`; die Prüfspalte ist `stage: verify`. Der Status hinter jedem Ticket ist der Stand beim Erfassen der Karte.

### In der Prüfspalte (bleibt)

Umgesetzt, warten auf die Abnahme; sie bleiben in ihrem Bereich, bis sie geschlossen sind.

- `architecture/15` — Kopieren im Übernahme-Hinweis über den Vertrag — ready-for-agent — passt, weil es einen Weg am Vertrag vorbei schließt.
- `architecture/20` — `broadcast` in `ipc/publish.ts` — ready-for-agent — passt, weil es den Weg der Ereignisse betrifft.
- `architecture/26` — `null` statt `undefined` in Vertragswerten — ready-for-agent — passt, weil es eine Regel für Schemas des Vertrags ist.
- `architecture/27` — Jeder Vertragseintrag hat einen Handler — ready-for-agent — passt, weil es die Handler-Pflicht der Routen prüft.
- `architecture/28` — Kanalnamen einheitlich in kebab-case — ready-for-agent — passt, weil es `channels.test.ts` betrifft.
- `architecture/29` — Client-Naht `createApi(transport)` — ready-for-agent — passt, weil es `client.ts` und den Preload betrifft.
- `architecture/30` — Jeder Fehler aus dem Hauptprozess trägt die Markierung — ready-for-agent — passt, weil es `ipcError` und `remoteFailure` betrifft.
- `architecture/32` — Struktureller `Page`-Port — ready-for-agent — passt, weil die Routen nur `Page` kennen.
- `architecture/41` — Fenster-Register nach `Page`, Routen auf `Page` — ready-for-agent — passt, weil es die Absender der Routen betrifft.
- `architecture/48` — Bilder über ein eigenes Schema statt als Bytes über IPC — ready-for-agent — passt, weil es Werte über IPC regelt.
- `architecture/95` — Vertrag: ableiten statt von Hand schreiben — ready-for-agent — passt, weil `createApi`, Fake-API und `router.area` daraus entstehen.
- `architecture/110` — Sperrliste für alte Ergebnisformen; `remoteFailure` über Valibot — ready-for-agent — passt, weil es Fehler über IPC betrifft.
- `reliability/09` — Fehler von Anfragen: protokolliert, mit Grund als Daten, übersetzt an einer Stelle — ready-for-agent — passt, weil es den Fehlerweg des Routers betrifft.
- `testing/14` — `fake-api` in einen vi-freien Kern und eine Vitest-Hülle teilen — ready-for-agent — passt, weil die Fake-API aus dem Vertrag entsteht.
- `testing/29` — Der Vertrag wird in Tests und E2E wirklich geprüft — ready-for-agent — passt, weil es `checkOutgoing` je Build betrifft.
- `terminal/77` — Ein Vertrag `terminal.*` mit `TerminalId` für alle Arten — ready-for-agent — passt, weil es Ereignisse mit Schlüssel im Vertrag einführte.

### Bleibt im Fachbereich

Produktfunktionen bleiben in ihrem Fachbereich. Technische Tickets bleiben, wenn sie zu einem Plan oder PR #49 gehören, gerade gebaut werden oder nicht eindeutig zu einem Baustein gehören; der Grund steht dahinter.

- `architecture/112` — Verbindung statt Seite — needs-triage — passt, weil `Page` als Absender jeder Route zu `Connection` wird; in PR #49 gebaut. Bleibt: erst nach PR #49 (Pläne „Kern und Client“ und „12-Factor“).
- `architecture/113` — Arten von Clients im Vertrag, geprüft im Router — needs-triage — passt, weil es `define.ts` und `router.ts` ändert; in PR #49 gebaut. Bleibt: erst nach PR #49 (Pläne „Kern und Client“ und „12-Factor“).
- `architecture/114` — Router über Rahmen, mit Konformitätssuite der Serverseite — needs-triage — passt, weil es den Router vom `ipcMain` löst; in PR #49 gebaut. Bleibt: erst nach PR #49 (Pläne „Kern und Client“ und „12-Factor“).
- `architecture/115` — MessagePort-Transport für den Erweiterungs-Host — needs-triage — passt, weil es ein zweiter `Transport` ist; in PR #49 gebaut. Bleibt: erst nach PR #49 (Pläne „Kern und Client“ und „12-Factor“).
- `architecture/116` — Grilling: Live-Zugriff von außen auf die laufende App — ready-for-human — passt, weil es über einen dritten Client am Vertrag entscheidet. Bleibt: erst nach PR #49 (Pläne „Kern und Client“ und „12-Factor“).
- `architecture/117` — Spike: `dev:web` gegen das echte Backend — needs-triage — passt, weil es einen Transport über WebSocket erprobt. Bleibt: erst nach PR #49 (Pläne „Kern und Client“ und „12-Factor“).
- `architecture/118` — Lokaler Socket mit Token — needs-triage — passt, weil es eine neue Verbindung mit Auth im Router ist. Bleibt: erst nach PR #49 (Pläne „Kern und Client“ und „12-Factor“).
## Offene Fragen

- Soll `checkOutgoing` im ausgelieferten Build wenigstens protokollieren (Stichprobe), oder bleibt es bei `off` (ADR 0002: die Oberfläche vertraut dem Hauptprozess)?
- Gehören Helfer mit Zustand wie `start-cancels.ts`, `terminal-focus.ts` und `extension-flow.ts` überhaupt unter `src/main/ipc/routes/`, oder in die Funktion ihres Bereichs? Ticket 04 klärt das für die Freigaben.
- Sind Ergebnis-Vereinigungen wie `{ value } | { reason }` mit `v.strictObject` gewollt (`src/shared/contract/native.ts:40`, `shell.ts:53-54`), oder reicht `v.object` mit Pflichtfeld? Teil von Ticket 03.
- Nach PR #49: Wohin gehen Routen, die Erweiterungen werden (`src/main/ipc/plugins/`), und gilt für sie dieselbe Karte?
