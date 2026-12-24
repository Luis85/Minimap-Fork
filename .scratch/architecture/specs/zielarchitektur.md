# Zielarchitektur: ein Kern, ein Operationskatalog, viele Gesichter

Stand: 24. Dezember 2026. Entschieden vom Nutzer im Gespräch vom 24. Dezember 2026 (E1–E8). Ist-Erhebung auf `origin/main` `47c04a703` und den offenen Pull Requests; der Vergleich von Soll und Ist mit Hotzones steht in [`docs/review/architektur-soll-ist-2026-12-23.md`](../../../docs/review/architektur-soll-ist-2026-12-23.md).

Dieses Dokument beschreibt das Zielbild, nicht den Code. `docs/architecture.md` beschreibt weiter den Ist-Zustand.

## Problem

- **Fünf Türen nach außen, vier Auth-Modelle, getrennte Kataloge.** MCP über HTTP, lokale Tür mit CLI, MCP über stdio, Erweiterungs-Host, Remote Control. Nur der Erweiterungs-Host teilt Handler und Prüfung mit dem Fenster. Der öffentliche Katalog hat 3 Operationen, der Vertrag des Fensters 682 aufrufbare Einträge (gezählt auf `9abe6c218`, 371 Commits vor `origin/main`).
- **Ohne Fenster läuft nur der Autopilot,** und er bietet dabei keine API an.
- **Die Plugin-API ist nicht eine.** Kein Haupt-Teil einer Kern-Erweiterung nutzt die API v1; sie halten 122 einzeln begründete `core`-Sonderrechte (`tests/lint/core-glieder-erlaubt.ts`).
- **Der Weg zum Modell hat drei Laufzeiten.** `claude -p`, `codex app-server` und die eigene Schleife für Ollama. `NativeAgentProvider` abstrahiert eine ganze Agenten-Laufzeit, einen Port für ein Modell gibt es nicht. Inbox, Autopilot und Review gehen über `AgentTurns` an den nativen Sessions vorbei.
- **Sessions stehen in mehreren Registern:** Terminals, native Gespräche, die Listen der Anbieter, Aliasindex, automatische Sessions, Schreibreservierungen.

## Leitsätze

| | Leitsatz |
|---|---|
| L1 | **Headless zuerst.** Der Kern läuft, arbeitet und lässt sich bedienen, ohne dass ein Fenster offen ist. Ein Fenster ist ein Client. |
| L2 | **API zuerst.** Jede fachliche Fähigkeit ist zuerst eine Operation des Katalogs; Oberfläche, CLI, HTTP und MCP rufen sie auf. |
| L3 | **Agent zuerst.** Ein KI-Agent kann jede Operation finden, verstehen und aufrufen: Schema, Wirkung, Stufe und geschlossene Gründe stehen am Eintrag. |
| L4 | **Ein Katalog, ein Tor.** Aufrufer, Rechte und Eingabe werden an einer Stelle geprüft, gleich über welches Gesicht der Aufruf kommt. |
| L5 | **Eine Plugin-API.** Kern- und Nutzer-Plugins nutzen dieselben Operationen und Host-Dienste; sie unterscheiden sich in Vertrauen und Prozess. |
| L6 | **Ein Weg zum Modell.** Jede native Session kreuzt die Harness-Laufzeit von Minimap. |
| L7 | **Terminal ist der Pro-Modus.** Terminal-Sessions und Terminals bleiben offen; sie werden nur erweitert, nie eingeschränkt. |
| L8 | **Zurückhaltung und ein Schreiber.** Keine Hooks, keine Änderung an der Konfiguration der Agenten-Werkzeuge außer den eigenen MCP-Einträgen auf Klick (ADR 0028). Nie schreiben zwei Prozesse in eine Session. |

## Anforderungen

- **A1** · muss · Der Kern startet ohne Fenster und bietet dabei den ganzen Katalog an · Quelle: Nutzer 24.12. (L1)
- **A2** · muss · Jede fachliche Fähigkeit der Oberfläche ist eine Operation des Katalogs; privat bleibt nur, was ein Fenster braucht (Menü, Dialog, Fokus, Zwischenablage) · Quelle: Nutzer 24.12. (L2)
- **A3** · muss · HTTP, CLI, MCP und Fenster rufen dieselben Handler hinter demselben Tor · Quelle: Nutzer 24.12. (L4)
- **A4** · muss · Die CLI kann, was die Electron-App kann; die App bringt die CLI mit · Quelle: Nutzer 24.12.
- **A5** · muss · Ein Agent findet die Operationen selbst (Katalog abfragbar, JSON Schema, Wirkung `read`/`navigate`/`write`, Stufe, Gründe) und bekommt strukturierte Ergebnisse · Quelle: Nutzer 24.12. (L3)
- **A6** · muss · Jede native Session läuft über die Harness-Laufzeit, gleich welcher Anbieter · Quelle: Nutzer 24.12. (L6)
- **A7** · muss · Die Harness-Laufzeit nimmt als Backend `claude -p`, `codex app-server` und Modelle über API-Schlüssel · Quelle: Nutzer 24.12.
- **A8** · muss · Terminal-Sessions bleiben uneingeschränkt; die Harness-Laufzeit greift nicht in sie ein · Quelle: Nutzer 24.12. (L7)
- **A9** · muss · Eine zentrale Session-Verwaltung führt jede Session jeder Art mit Identität, Zustand und Besitz · Quelle: Nutzer 24.12.
- **A10** · muss · Ein Kern-Plugin braucht keine `core`-Sonderrechte: Fachliches kommt über Operationen, Technisches über Host-Dienste · Quelle: Nutzer 24.12. (L5), ADR `0021-eine-plugin-api-fuer-kern-und-nutzer`
- **A11** · muss · Prompts senden, Sessions starten und Schreiben verlangen die Stufe `control`; ohne Kopplung ist der Kern nur über Loopback erreichbar · Quelle: Nutzer 24.12.
- **A12** · soll · Ein Nutzer kann vor dem Prompt, bei einer Freigabe und nach einem Turn eingreifen, ohne Hooks in den Werkzeugen · Quelle: Nutzer 24.12. („volle Kontrolle über seine Workflows“)
- **A13** · muss · Ein geklontes Projekt lässt sich ohne installiertes Minimap abfragen: Es bringt Werkzeuge mit, die die Datei-Operationen des Katalogs ausführen · Quelle: Nutzer 24.12.

## Entscheidungen

| | Entscheidung | Löst ab |
|---|---|---|
| E1 | Die Harness-Laufzeit umschließt den Aufruf des Modells. Zwei Arten Backend: **Agent-Backend** (`claude -p`, `codex app-server`; die Schleife bleibt beim Hersteller) und **Modell-Backend** (API-Schlüssel, Ollama; Minimap führt die Schleife). | H1 und Ticket 04 aus `agent-harness`, M3 aus `minimap-agenten.md`, ADR `0019-ein-vertrag-fuer-agent-provider` (keine Schlüssel), ADR `0029-ollama-als-eigener-anbieter` (eigene Schleife nur für Ollama) |
| E2 | Je Profil läuft genau ein Kern. Er ist das Programm der App und läuft mit und ohne Fenster. Kein eigener Daemon, kein zweites Kern-Programm. | ADR `0030-minimap-ohne-fenster` („keine Verbindung von außen“) |
| E3 | Sessions, Terminal und Board werden feste Kern-Plugins (nicht abschaltbar, wie Git). | Q11 der Spec `erweiterungen` |
| E4 | HTTP lauscht ab Werk nur auf Loopback. LAN nur über die Kopplung von Remote Control. API-Schlüssel liegen im Schlüsselbund des Systems, nie in Projektdateien. | ADR `0024-ein-vertrag-ueber-jede-verbindung-kein-daemon` („kein TCP“, „Fernzugriff ist kein Ziel“) |
| E5 | Ein Katalog für alle Gesichter. Der Vertrag des Fensters schrumpft auf das, was ein Fenster braucht. | ADR `0034-agenten-api-nach-anwendungsfaellen` („der interne Vertrag bleibt privat“, „keine Operation schreibt in eine Session“) |
| E6 | Die CLI ist der Oberfläche gleichwertig und kommt mit der App. | Nachtrag vom 20.12. zu ADR `0024` bleibt (die CLI geht durch das Tor, nicht durch den Router) |
| E7 | Eine zentrale Session-Verwaltung im Kern (Abschnitt „Session-Kern“). | – |
| E8 | ACP wird ein weiteres Agent-Backend unter der Harness-Laufzeit (zuerst ein Spike), nicht der Vertrag des Ports. Minimap als ACP-Agent folgt später. Vorschlag aus der Untersuchung, vom Nutzer noch zu bestätigen. | ADR `0020-agent-provider` (ACP nur als Adapterstrategie) bleibt |
| E9 | Ein von Minimap verwaltetes Projekt bringt ein Projekt-Kit mit (Abschnitt „Projekt-Kit“). | – |

## Schichten

```mermaid
flowchart TB
  subgraph clients["Clients"]
    ui["Electron-Fenster"]
    cli["CLI minimap"]
    agents["KI-Agenten"]
    remote["Remote Control, Web"]
    userplugins["Nutzer-Plugins"]
  end
  subgraph faces["Gesichter"]
    ipc["Fenster-IPC"]
    door["Lokale Tür"]
    mcp["MCP"]
    http["HTTP und Ereignisstrom"]
    pluginapi["Plugin-API"]
  end
  subgraph kernel["Kern, ein Prozess je Profil, läuft ohne Fenster"]
    gate["Tor: Aufrufer, Stufe, Eingabe"]
    catalog["Operationskatalog"]
    events["Ereignisstrom mit Journal"]
    sessions["Session-Kern"]
    host["Plugin-Host und Host-Dienste"]
  end
  subgraph plugins["Kern-Plugins"]
    harness["Harness-Laufzeit"]
    terminal["Terminal"]
    board["Board"]
    git["Git"]
    more["Autopilot, Inbox, Studio …"]
  end
  subgraph backends["Backends"]
    agentbackend["Agent-Backend: claude -p, codex app-server"]
    modelbackend["Modell-Backend: API-Schlüssel, Ollama"]
    pty["PTY: Anbieter-CLI, Shell"]
  end
  ui --> ipc
  cli --> door
  agents --> mcp
  remote --> http
  userplugins --> pluginapi
  ipc --> gate
  door --> gate
  mcp --> gate
  http --> gate
  pluginapi --> gate
  gate --> catalog
  catalog --> plugins
  plugins --> events
  harness --> sessions
  terminal --> sessions
  harness --> agentbackend
  harness --> modelbackend
  terminal --> pty
```

| Schicht | Inhalt | Regel |
|---|---|---|
| Kern | Router und Verbindungen, Katalog und Tor, Ereignisstrom mit Journal, Session-Kern, Plugin-Host, Host-Dienste, Profilspeicher, Ports | Kennt kein Feature. Importiert kein Plugin. |
| Kern-Plugins | Harness mit nativen Sessions, Terminal, Board, Git, Anbieter, Autopilot, Inbox, Studio, … | Tragen Operationen, Ereignisse, Fähigkeiten und Plätze der Oberfläche bei. Fest oder abschaltbar. |
| Gesichter | Fenster-IPC, lokale Tür, MCP, HTTP mit Ereignisstrom, Plugin-API | Erzeugt aus dem Katalog. Kein Gesicht hat eigene Handler. |
| Clients | Electron-Fenster, CLI, Agenten, Remote Control, Nutzer-Plugins | Gleichwertig. Keiner hat einen Weg am Tor vorbei. |

## Operationskatalog und Tor

- Grundlage ist `AGENT_OPERATIONS` (`src/shared/agent-api/`) mit `defineOperation` und dem Tor `src/main/agent-api/gate.ts`. Der Katalog heißt künftig nicht mehr „Agenten-API“, sondern ist die API von Minimap.
- Plugins tragen Operationen in `definePlugin` bei, wie heute Ereignisse (agenten-zugriff/24 aus PR #351).
- Eine Operation nennt Kennung `<bereich>.<verb>`, Ein- und Ausgabe als Valibot-Schema, eigene Gründe, Stufe, Wirkung und ob sie ein Fenster braucht.
- **Zwei Arten von Operationen:** Aufruf mit Ergebnis und **Strom** (Ausgabe eines Terminals, Zeitleiste einer Session, Wächter). Ströme fehlen heute im Katalog; ohne sie ersetzt er weder `terminal.*` noch die `core`-Sonderrechte.
- **Der Vertrag des Fensters** (`src/shared/contract/`) bleibt für das, was nur ein Fenster kann. Auf `origin/main` nennen 22 von 102 Routendateien `WindowConnection`; das ist die Größenordnung des privaten Teils. Fachliche Einträge wandern Bereich für Bereich in den Katalog; das Fenster ruft sie dann über dasselbe Tor.
- **Agent zuerst (A5):** `catalog.list` und `catalog.describe` als Operationen, JSON Schema aus den Valibot-Schemas, Ergebnis immer in der Hülle `{ apiVersion, ok, result | reason }`, schreibende Operationen mit Vorschau, wo es eine gibt (Diff vor dem Schreiben).

## Ein Tor, ein Rechtemodell

| Gesicht | Transport | Wer |
|---|---|---|
| Fenster-IPC | `ipcMain` | das Fenster der App |
| Lokale Tür | Pipe oder Socket, nur für den Nutzer | CLI, MCP über stdio |
| MCP | stdio über die Tür, HTTP auf Loopback | Agenten |
| HTTP mit Ereignisstrom | Loopback; LAN nur nach Kopplung | Remote Control, Web, Skripte |
| Plugin-API | MessagePort zum Erweiterungs-Host, Kanal im Prozess | Plugins |

- Ein Token je Session (ADR `0047`), ein Token je Client, ein Gerätetoken je gekoppeltem Gerät. Alle enden im selben Register der Zugriffe.
- Stufen wie heute `view`, `see`, `control`; Prompts senden, Sessions starten und Schreiben verlangen `control` (A11).
- Remote Control wird ein Gesicht des Katalogs statt eigener Pfade (`/sessions`, `/chat`, `/prompt`, `/action`).
- Die Operationen der MCP-Server `extensions`, `inbox`, `interactions`, `studio`, `work-contexts` gehen im Server `minimap` auf (ADR `0047`, erweitert).

## Plugin-Modell

Die 122 `core`-Sonderrechte zerfallen in zwei Klassen:

| Klasse | Beispiele aus der Erlaubnisliste | Ziel |
|---|---|---|
| Fachdienste | `sessions`, `nativeSessions`, `terminals`, `board`, `git`, `worktrees`, `autopilot`, `workflows`, `providers`, `prompts`, `workContexts` | Operationen des besitzenden Plugins, aufgerufen über den Katalog |
| Technik | `files`, `appFiles`, `watcher`, `log`, `platform`, `system`, `pty`, `settings`, `scopes`, `registry`, `ports.*` | Host-Dienste: ein kleiner, typisierter Satz, den das Plugin in seinen Daten anfordert und der Host gewährt |

- Kern- und Nutzer-Plugin bekommen dieselben beiden Dinge. Ein Kern-Plugin läuft im Kernprozess und ist vertraut; ein Nutzer-Plugin läuft im Erweiterungs-Host und bekommt nur, was der Nutzer freigibt.
- Ein neues Kern-Plugin soll einen Ordner brauchen, nicht drei Teile und vier Listeneinträge.
- Einzweck-Plätze der Oberfläche (`studioFrame`, `openQuestion`, `askAutopilotQuestion`) werden zu Fähigkeiten oder Operationen.
- Die Abhängigkeit des Plugin-Hosts von `workflows` (Interzeptoren) ist das eine Feature im Kern; die Interzeptoren werden ein Dienst des Hosts.

## Session-Kern

Ein Register im Kern führt jede Session jeder Art (nativ, Terminal-Session, Shell) mit einem Eintrag, einer Kennung und einer Regel für den Besitz (A9). Vorbilder, untersucht am 24. Dezember 2026: `herdrdev/herdr-core` (eine Laufzeit ohne Oberfläche, die Desktop-App ist ihr Client) und `stablyai/orca` (eine Laufzeit hinter einem RPC-Protokoll, in Electron oder ohne Fenster). Die früheren Notizen in `research/kern-und-client/zusammenfassung.md` und ADR `0024` beschreiben herdr 1, eine andere Codebasis.

**Heute:** Zentral sind nur die Schreibreservierungen (eine Instanz `createSessionOwnership`, `src/main/app/provider-registry.ts`), der Zugang zu Terminals (`nextAccess`) und die Ereignisse `session.*`. Daneben stehen mindestens sieben Ablagen ohne gemeinsamen Eintrag: der Zustand von `SessionAccess`, das Register der nativen Gespräche mit `NativeHistory`, die Liste des Anbieters, `direct-aliases.ts`, die Datei der automatischen Sessions, Herkunft und „gestartet aus“, die Verknüpfungen der Arbeitsstände. Die Kennung hängt von der Art ab (ID des Anbieters, die sich nach `/clear` ändert; Minimap-ID über den Alias; Nummer der Shell).

**Der Eintrag**

```ts
SessionRecord {
  id            // Minimap-Kennung, stabil für jede Art
  kind: 'native' | 'terminal' | 'shell'
  backend: { provider, account, handles: ProviderId[], terminalId? }
  place: { environment, cwd, worktree? }
  origin: { startedFrom?, automatic?, parent? }
  title, createdAt, updatedAt, seq
  holder: 'core' | 'external'       // external: der Hintergrunddienst von Claude Code hält die Session
  lifecycle: 'starting' | 'live' | 'detached' | 'ended' | 'lost' | 'unreconciled'   // mit Grund aus geschlossener Menge
  activity: 'running' | 'needs-you' | 'free' | 'unknown'   // mit Quelle: harness | provider-poll
  writer: { fence, by } | null
  observers: ConnectionId[]
}
```

**Regeln**

- **Drei getrennte Felder** für Lebenszyklus, Aktivität und Besitz (Muster beider Vorbilder). „Nicht feststellbar“ wird nie zu „beendet“: Dafür gibt es `unreconciled` und `unknown`.
- **Ein Schreiber mit Zaun.** Je Session höchstens eine Schreibreservierung, vergeben nur vom Register. Jede Vergabe erhöht `fence`; ein Aufruf mit altem Zaun wird abgelehnt (Muster Orca; heute das Generationssymbol in `SessionOwnership`, künftig ein sichtbares Feld). `nextAccess` bleibt der Schiedsrichter im Weg der Terminals.
- **Beobachter tippen nicht und ändern keine Größe** (Muster herdr-core: ein Anführer je Terminal).
- **Die Kette der Anbieter-Kennungen** (`handles`) ersetzt Aliasindex und `clearedFrom`.
- **Ereignisse:** Momentaufnahme mit `seq`, danach Änderungen; wer zu weit zurückliegt, bekommt `missed` und eine neue Momentaufnahme (passt zu ADR `0027-ereignisse-als-typisierter-strom-mit-journal`).
- **Programmatisches Senden weicht dem Menschen:** `send` in ein Terminal wartet, solange dort ein ungesendeter Entwurf steht (Muster herdr-core; heute prüft `deliver-prompt.ts` den Bildschirm).

**Operationen**, als Einträge des Katalogs:

| Für alle Gesichter | Nur das Fenster, bis ein ADR es ändert |
|---|---|
| `sessions.list` (mit Cursor und Filtern), `get`, `watch`, `start`, `send`, `interrupt`, `end`, `rename`, `read` (Text des Bildschirms oder der Zeitleiste) | `attach`, `observe` (Byteströme eines Terminals; ADR `0024`, Q5) |
| Nur native Sessions: `sessions.timeline` (Strom mit Wiedergabe), `answer` (Freigaben), `steer`; je Backend nach Fähigkeit `fork`, `archive`, `compact`, `revert` | |

**Naht für den Umbau:** `src/main/providers/ownership.ts` und `src/main/sessions/session-events.ts` werden das Register. `createTerminals` und die nativen Sessions werden Backends, die an es melden. Aliasindex, automatische Sessions und „gestartet aus“ werden Felder des Eintrags.

**Nicht übernommen**

- Verwaltete Hooks und Regeldateien für den Bildschirm je Agent (Orca): verletzen L8 und sind brüchig.
- Ein abgelöster Terminal-Daemon (Orca): Dessen eigene Dokumentation zählt 23 Fehler bei der Übergabe. E2 bleibt.
- Vertrauen ohne Token unter demselben Konto (herdr-core): Minimap hat Tokens.

**Der Pro-Modus bleibt unberührt:** Das Register zeichnet Terminal-Sessions auf und regelt den Besitz; es greift nicht in sie ein.

## Harness-Laufzeit

```mermaid
flowchart LR
  user["Nutzer"] --> composer["Composer"]
  composer -->|"PromptInput"| send["Operation sessions.send"]
  send --> harness["Harness-Laufzeit"]
  harness --> agentbackend["Agent-Backend"]
  harness --> modelbackend["Modell-Backend"]
  agentbackend --> llm["Modell"]
  modelbackend --> llm
```

Die Harness-Laufzeit ist der eine Port, den jede native Session kreuzt. Ihr gehören:

- die Session im Session-Kern (Identität, Zustand, ein Schreiber),
- die Zeitleiste als `nativeEvent` (`src/shared/sessions/native-session.ts`),
- der Aufbau der Eingabe (`PromptInput`, Kodierer aus `src/shared/prompts/encode/`),
- das Werkzeugregister (`src/main/local-agent/registry.ts`) und die MCP-Server, die eine Session bekommt,
- Freigaben und Berechtigungsprofile,
- Grenzen (Schritte, Zeit, Kosten) und das Maskieren von Geheimnissen (aus PR #115),
- die Eingriffspunkte vor dem Prompt, bei der Freigabe und nach dem Turn (A12), umgesetzt als Interzeptoren von Minimap.

| | Agent-Backend | Modell-Backend |
|---|---|---|
| Beispiele | `claude -p` je Turn, `codex app-server` | Anthropic, OpenAI, Gemini über API-Schlüssel; Ollama über HTTP |
| Schleife | beim Hersteller | bei Minimap (`runLoop`, verallgemeinert von `OllamaApi` auf einen Port `ModelApi`) |
| Modellkontext | beim Hersteller | bei Minimap |
| Werkzeuge | führt das Werkzeug des Herstellers aus; Minimap beantwortet Freigaben und gibt eigene Werkzeuge als MCP-Server mit | führt Minimap aus |
| Anmeldung | Abo oder Konto des Herstellers, unverändert | Schlüssel aus dem Schlüsselbund |

**Grenze beim Agent-Backend:** Minimap kontrolliert, was um die Schleife liegt, nicht ihr Inneres. Ein Wechsel des Backends mitten im Gespräch bleibt eine neue, verknüpfte Session (ADR `0020-agent-provider`).

**Bedingungen der Hersteller:** Die Agent-SDK-Dokumentation von Anthropic erlaubt Dritten ohne Genehmigung nicht, die Anmeldung von claude.ai oder deren Limits im eigenen Produkt anzubieten. Der Weg über das unveränderte Programm `claude -p` ist dort nicht geregelt. Die Dokumentation des App-Servers von Codex lässt lokalen und quelloffenen Apps die Anmeldung über den App-Server und schließt sie für kommerzielle oder gehostete Dienste aus; empfohlen ist „Sign in with ChatGPT“. Ob Minimap damit auf beiden Wegen gedeckt ist, entscheidet der Nutzer vor einer Veröffentlichung (Ticket).

### Wege zum Modell

| Weg | Heute | Ziel |
|---|---|---|
| Native Session aus dem Composer | `native.start` → `NativeAgentProvider` | Harness |
| Inbox, Autopilot, Review | `AgentTurns` | Harness, als Session mit einem Turn |
| Antworten der Interaktionsseiten (PR #343) | `InteractionReach`, heute `NO_REACH` | Harness, über `sessions.send` |
| Remote Control | eigener Pfad `/prompt` | Harness, über `sessions.send` |
| Terminal-Session: Startprompt, Einfügen in die PTY | `deliver-prompt.ts` | bleibt, Pro-Modus |
| Tippen im Terminal | PTY | bleibt |

## Composer

Der Composer ist ein Client der Harness-Laufzeit: Er baut `PromptInput` und ruft `sessions.send`. Die Zeitleiste gehört der Harness-Laufzeit; der Composer zeigt sie. Das ändert Entscheidung 1 der Composer-Spec aus PR #110 („die Antwortzeitleiste gehört dem Composer“) in „der Composer zeigt die Zeitleiste der Session“.

## Prozess und Headless

- **Ein Kern je Profil** (Sperre über `src/main/ports/instance-lock.ts`). So hält die Ein-Schreiber-Regel, auch wenn CLI, HTTP und Fenster zugleich arbeiten: Alle sprechen mit demselben Prozess.
- **Der Kern ist das Programm der App.** Ohne Fenster läuft er wie heute `minimap autopilot` (`composeHeadless`), künftig mit Router, Tor und Türen. Ein Kern unter reinem Node ist keine Voraussetzung; der Graph von `compose.ts` importiert `electron` zur Laufzeit nicht, ein Node-Einstieg bleibt möglich.
- **Die CLI** verbindet sich mit dem laufenden Kern oder startet ihn ohne Fenster. Es gibt ein Programm `minimap` (heute zwei: das SEA `bin/minimap` und das Electron-Programm für `minimap autopilot`).
- **Lebensdauer:** Der Kern lebt, solange ein Fenster offen ist, der Tray ihn hält, eine Session läuft oder ein Client verbunden ist.

## Vorbild: der App-Server von Codex

Untersucht am 24. Dezember 2026 an `rust-v0.180.0` (Minimap qualifiziert 0.175.0, `src/main/adapters/codex/protocol.ts`). Der App-Server ist die Schnittstelle, über die Codex seine eigenen Oberflächen betreibt: JSON-RPC, ab Werk über stdio, mit dem Modell Thread → Turn → Item.

**Übernommen, nach Wert geordnet**

| | Konzept | Was es hier ändert | Erster Schritt |
|---|---|---|---|
| 1 | **Item als Einheit der Zeitleiste.** `started`, Deltas, `completed`; der Abschluss gilt. Live und Verlauf liefern dasselbe Item. | Harness-Laufzeit: `nativeEvent` bekommt eine Item-Kennung. Folge und Lückenprüfung des heutigen Reducers bleiben; sie sind strenger als Codex' Wiedergabe. | Eine Tabelle, die Codex-Item, Block von `claude -p` und ACP-Aktualisierung auf ein Item mit `id`, `kind`, `status` abbildet. |
| 2 | **Ströme mit Wiedergabe.** Wer wieder einsteigt, bekommt die unfertigen Items erneut. | Operationskatalog: Strom als Operationsart. Nicht im Journal (ADR `0027` erlaubt dort nur Kennungen). | `sessions.timeline` mit Cursor. |
| 3 | **Freigaben als Zustand über jedes Gesicht.** | Harness-Laufzeit, Tor: Eine Anfrage ist Zustand der Session (`requested`, `resolved`), beantwortet mit `sessions.answer`; HTTP und CLI kennen keinen Aufruf vom Server zum Client. Dazu `availableDecisions`, ein Ereignis, wenn ein Turn die Anfrage erledigt, und Ablehnen, wenn kein Client antworten kann. | `sessions.answer`. |
| 4 | **Stabil oder experimentell je Operation und Feld; Schema erzeugt.** | Operationskatalog: Attribut `stability` in `defineOperation`, Grund `experimental` in der geschlossenen Menge; JSON Schema und Typen je Build erzeugt, in der CI gegen die veröffentlichte Fassung geprüft (so auch herdr-core). | `stability` am Eintrag. |
| 5 | **Handschlag je Verbindung** mit Identität und Fähigkeiten des Clients. | Tor: für lokale Tür, HTTP und MCP. | `clientInfo` an der lokalen Tür. |
| 6 | **Operationen auf einer Session:** `fork`, `archive`, `compact`, `revert`, `steer` mit erwarteter Lauf-Kennung. | Session-Kern: als `sessions.*`, je Backend nur, wenn es die Fähigkeit bestätigt. | `sessions.steer` mit Vorbedingung. |
| 7 | **Liste mit Cursor und Filtern** (`cwd`, Anbieter, archiviert, Herkunft). | Session-Kern: `sessions.list`. | – |
| 8 | **Geschlossene Gründe `overloaded` und `shutting-down`.** | Tor und Headless. | – |

**Nicht übernommen**

- Schreiben in die Konfiguration des Werkzeugs (`config/value/write`, `skills/config/write`, `plugin/install`): verletzt L8.
- `thread/shellCommand`, `process/spawn`: laufen außerhalb der Sandbox; Terminals bleiben ein eigenes Plugin.
- `thread/inject_items`: nimmt rohe Elemente eines Anbieters.
- Fehler als freier Text: `src/main/adapters/codex/rpc.ts` muss heute die Zeichenkette `no rollout found` erkennen. Minimap bleibt bei geschlossenen Gründen.
- Entladen 60 s nach dem letzten Abonnenten: Eine Session lebt im Kern, nicht in ihren Betrachtern.
- WebSocket ohne Anmeldung außerhalb von Loopback: widerspricht E4.
- JSON-RPC als einziges Gesicht: Der Katalog bedient fünf.

Quellen: `learn.chatgpt.com/docs/app-server`, `github.com/openai/codex` (`codex-rs/app-server/README.md`, `codex-rs/app-server-protocol`), `openai.com/index/unlocking-the-codex-harness`. Nicht belegt: ob zwei Verbindungen zugleich `turn/start` auf einem Thread rufen dürfen.

## Projekt-Kit: das Projekt ohne Minimap

Wer ein von Minimap verwaltetes Projekt klont und Minimap nicht installiert hat, kann es trotzdem lesen und abfragen (A13). Das Projekt bringt dafür mit:

| Teil | Inhalt | Stand heute |
|---|---|---|
| Daten als Dateien | Tickets, Features und Epics unter `.scratch/`, Pull Requests, Workflows, Routinen und Agenten unter `.minimap/`, `ENVIRONMENT.md`; jedes Format dokumentiert und ohne Minimap lesbar | vorhanden |
| Anweisungen für Agenten | Skill-Ordner und der Abschnitt in `AGENTS.md`, anbieterneutral | vorhanden (ADR `0035-eigene-skill-ordner-fuer-workflows`), Agenten nach außen in PR #279 |
| Projekt-Werkzeug | ein Programm im Ordner, das die **Datei-Operationen** des Katalogs ohne Kern ausführt: Board und Tickets abfragen, Blocker, Pull Requests und ihre Stufe, Workflows, Spur von Anforderung zu Ticket | neu |
| MCP ohne App | dasselbe Werkzeug als MCP-Server über stdio | neu; heute braucht stdio das Programm der App |

- **Ein Katalog, zwei Ausführungsorte.** Jede Operation nennt, ob sie den Kern braucht (`needsCore`) oder nur den Ordner. Die Handler der Datei-Operationen sind reine Funktionen aus `src/shared` über einem Datei-Port; der Kern und das Projekt-Werkzeug nutzen dieselben. So antwortet `minimap tickets list` mit und ohne installiertes Minimap gleich.
- **Was das Kit nicht kann:** Sessions, Terminals, Harness, Autopilot, alles mit Zustand außerhalb des Ordners. Diese Operationen antworten mit dem Grund `needs-core`.
- **Minimap schreibt das Kit nur auf Klick und nach einem Diff** (L8, wie die eigenen MCP-Einträge, ADR `0028`). Das Kit trägt seine Fassung; ein neueres Minimap bietet die Aktualisierung an.
- **Ohne Abhängigkeiten im Projekt:** eine Datei, kein `npm install`.

## ACP

Untersucht am 24. Dezember 2026 (Quellen am Ende des Abschnitts). ACP, das Agent Client Protocol, ist JSON-RPC 2.0 zwischen einem Client (Editor) und einem Coding-Agenten. Es ist nicht das „Agent Communication Protocol“ von IBM und nicht A2A.

**Stand des Protokolls**

- Fassung 1 gilt. Fassung 2 bricht und ist seit dem 20. November 2026 in der Vorschau, nicht eingefroren. Sie streicht `fs/*` und `terminal/*` des Clients, die Modi und `session/load` (ersetzt durch `session/resume`).
- Transport ist nur stdio; HTTP und WebSocket sind ein Entwurf.
- Getragen von Zed und JetBrains, eine eigene Stiftung ist geplant.
- Mit eigenem Startbefehl: Antigravity (`agy acp`), OpenCode, Copilot CLI, Junie, Kiro und andere. Claude und Codex nur über Adapter der ACP-Organisation, nicht der Hersteller.
- `claude-agent-acp` baut auf dem Claude Agent SDK, nicht auf `claude -p`, und startet Claude ohne die Vertrauensfrage zum Ordner. `codex-acp` startet denselben `codex app-server`, den Minimap schon spricht.

**Abbildung auf die Harness-Laufzeit:** `session/new`, `session/resume`, `session/prompt`, `session/cancel`, die Aktualisierungen (`agent_message_chunk`, `tool_call`, `compaction_update`) und `session/request_permission` passen eins zu eins auf `open`, `resume`, `start`, `interrupt`, `nativeEvent` und die Freigaben. MCP-Server gibt `session/new` je Session mit, ohne Änderung an der Konfiguration des Agenten (L8). Lücken: Verbrauch nach Ein- und Ausgabe, Steuern im laufenden Turn, Kontingent, mehrere Konten.

| Rolle | Entscheidung | Grund |
|---|---|---|
| A: ACP als ein weiteres Agent-Backend unter der Harness-Laufzeit | **jetzt**, zuerst als Spike | Ein Adapter erreicht viele Agenten; das Programm des Herstellers bleibt unverändert, die Anmeldung bleibt bei ihm. Passt zu ADR `0020-agent-provider`, agent-providers/32 und native-agent-sessions/14. |
| B: ACP als Vertrag des Backend-Ports, statt der eigenen Adapter für Claude und Codex | **nein** | Der Weg zu Claude wechselte von `claude -p` auf das Agent SDK (Anmeldung über claude.ai dort für Dritte nicht erlaubt, Vertrauensfrage übersprungen). Bei Codex käme ein Sprung über denselben App-Server dazu. Beide Adapter sind nicht vom Hersteller. Fassung 2 ist nicht eingefroren. Wiedervorlage, wenn die Hersteller ACP selbst sprechen und Fassung 2 steht. |
| C: Minimap als ACP-Agent, ein weiteres Gesicht des Kerns für Zed, JetBrains, Neovim | **später** | Braucht `minimap acp` als Brücke über stdio zum laufenden Kern. Auslöser: Fassung 2 eingefroren und der Katalog trägt `sessions.*`. Offen ist die Ein-Schreiber-Regel mit zwei Oberflächen. |

**Spike (zu native-agent-sessions/14):** ein kleiner ACP-Client hinter dem Backend-Port, gegen `agy acp`, mit `opencode acp` als Gegenprobe ohne Google-Anmeldung, unter Windows x64 und macOS arm64. Nur die Schnittmenge von Fassung 1 und 2, ohne `fs/*` und `terminal/*`. Gemessen wird: ausgehandelte Fassung und Fähigkeiten; ob Minimaps MCP-Werkzeuge allein über `session/new` aufrufbar sind; ein Hash des Konfigurationsordners des Agenten vor und nach dem Lauf; ob Dateiwirkungen und Exitcodes sichtbar sind; Zeit von `session/cancel` bis zum Ende; Fortsetzen nach einem Neustart des Prozesses.

Quellen: `agentclientprotocol.com` (Protokoll, RFDs zu Fassung 2, Governance, Listen der Agenten und Clients), `github.com/agentclientprotocol/claude-agent-acp`, `github.com/agentclientprotocol/codex-acp`, `code.claude.com/docs/en/agent-sdk/overview`, `antigravity.google/docs/cli/acp/`. Nicht aus erster Quelle belegt: ob es ein `claude --acp` des Herstellers gibt, Windows-Unterstützung von `codex-acp`.

## Offene Pull Requests

| PR | Stufe | Folge |
|---|---|---|
| #351 ein Server `minimap` | in-development | Weiterbauen. Wird das Rückgrat: Der Katalog gilt für alle Gesichter, nicht nur für Agenten. Ticket 24 (Operationen aus Plugins) vorziehen. |
| #115 Agent Harness | in-review | Code bleibt (Grenzen, Ticket-Anspruch, Maskieren). H1 neu fassen: „um die Schleife, nie in ihr“ gilt für Agent-Backends; für Modell-Backends führt Minimap die Schleife. Ticket 04 („kein `src/main/harness`“) aufheben. |
| #333 Autopiloten | in-development | `autopilots.*` als Beitrag des Plugins statt im Katalog des Kerns. Unbeaufsichtigte Schritte starten über die Harness-Laufzeit. |
| #343 Antworten zustellen | ideation | `InteractionReach` auf `sessions.send` und den Start eines Laufs der Harness-Laufzeit richten. |
| #110 Composer | design | Auf `main` bringen (4.449 Commits zurück). Composer als Client; die Zeitleiste gehört der Session. |
| #352 Inbox | in-development | Codex als zweiter Anbieter über die Harness-Laufzeit statt über einen zweiten `AgentTurns`-Weg. |
| #297 Workflow-Skill über die Agenten-API | ideation, blockiert | Unverändert; hängt an #351. |
| #336 Azure DevOps | in-development | Vorbild: ein Plugin erfüllt einen Port des Kerns als Fähigkeit. Keine Änderung. |

## ADRs

Abzulösen oder zu ergänzen, je mit eigenem ADR nach dieser Spec:

- `0024-ein-vertrag-ueber-jede-verbindung-kein-daemon`: „kein TCP im ausgelieferten Build“ und „Fernzugriff ist kein Ziel“ gelten nicht mehr; Remote Control widerspricht dem schon heute ohne Nachtrag.
- `0030-minimap-ohne-fenster`: ohne Fenster mit Verbindungen von außen.
- `0034-agenten-api-nach-anwendungsfaellen`: ein Katalog für alle; Operationen dürfen mit Stufe `control` in eine native Session schreiben.
- `0019-ein-vertrag-fuer-agent-provider`: Modell-Backends mit Schlüssel.
- `0029-ollama-als-eigener-anbieter`: die eigene Schleife gilt für jedes Modell-Backend.
- `0021-eine-plugin-api-fuer-kern-und-nutzer`: bleibt, wird erfüllt (A10).
- Die ADR-Nummern sind mehrfach vergeben (`0020`, `0024`, `0027`, `0029`, `0045` u. a.); neue ADRs brauchen freie Nummern, Verweise nennen den Dateinamen.

## Reihenfolge

1. **Katalog als Rückgrat:** PR #351 fertig, dazu Ströme als Operationsart und `catalog.list`.
2. **Kern ohne Fenster mit Türen:** `composeHeadless` baut Router, Tor und lokale Tür; die CLI startet den Kern.
3. **Session-Kern:** ein Register für alle Sessions, Operationen `sessions.*`.
4. **Harness-Laufzeit:** Port über den heutigen Adaptern, dann `ModelApi` und das erste Modell-Backend mit Schlüssel; `AgentTurns` geht darin auf.
5. **Bereiche in den Katalog:** Board, Terminal, Git, je Bereich ein Schritt; die CLI wächst mit.
6. **`core`-Sonderrechte abbauen:** Host-Dienste, dann erweiterungen/38.
7. **HTTP als Gesicht:** Remote Control auf den Katalog.

## Gates

Noch nicht entschieden. G5 (Architektur) trifft der Nutzer nach der Prüfung dieser Spec.

## Offen

- Bedingungen der Hersteller für `claude -p` und `codex app-server` in einem Produkt Dritter: Einordnung von Minimap (lokal und quelloffen) und was für `claude -p` gilt.
- ACP (E8) und die acht Konzepte aus dem App-Server von Codex sind Vorschläge aus den Untersuchungen; der Nutzer bestätigt sie mit G5.
- Welche Einträge des Fenster-Vertrags fachlich sind und welche privat bleiben: Zählung je Bereich.
- Ob Terminals über andere Gesichter als das Fenster geschrieben werden dürfen (ADR `0024`, Q5 sagt nein), und ob CLI, MCP und HTTP Byteströme (`attach`, `observe`) bekommen oder nur `read`, `send`, `interrupt`.
- Ob native Läufe, direkte PTYs von Codex und Gemini und Shells das Beenden der App überdauern sollen. Heute überdauern nur die Terminal-Sessions von Claude. Ja hieße: ein Halterprozess für die PTYs (Muster herdr-core) und ein Emulator im Kern (`@xterm/headless`), mit eigenem ADR.
- Ob der Status über OSC 7501 neu bewertet wird (sessions/57 entschied am 10. Dezember dagegen). Seitdem gibt es eine öffentliche Spezifikation; herdr-core verlässt sich allein darauf. Die Antwort auf die Probe ändert, was Claude zeichnet.
- Ob ein zweiter Client eine Session übernehmen darf oder wie heute abgelehnt wird, und ob außerhalb von Minimap gestartete Sessions Einträge mit `holder: 'external'` werden.
- Ob der Kern als Dienst mit dem System startet.
- Projekt-Kit: welche Laufzeit es voraussetzen darf (Node als eine Datei, Shell und PowerShell, oder nur Skills ohne Programm) und ob es auch schreibt (Ticket anlegen, Spalte wechseln).
