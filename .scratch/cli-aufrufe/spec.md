---
title: "CLI-Aufrufe"
description: "Ein Modul startet jede Agenten-CLI: Katalog je Anbieter und Weg, einstellbare Richtlinienwerte mit Zurücksetzen und eine Vorschau des echten Aufrufs."
---

# CLI-Aufrufe

Stand: 2026-12-21 · entworfen nach den Antworten des Nutzers (Q1–Q5), nichts gebaut · ADR-Entwurf [0045](../../docs/adr/0045-ein-modul-fuer-alle-cli-aufrufe.md) (vorgeschlagen) · Inventar: [research/inventar.md](research/inventar.md) · Tickets: [issues/](issues/)

Pläne in diesem Bereich: noch keiner unter `specs/`; diese Spec ist der Plan. Die Prompts bekommen ein eigenes Modul (Abschnitt „Prompts (zweites Modul)“), ihr Plan folgt.

## Anforderungen des Nutzers (2026-12-21, wörtlich)

1. „we also need a proper overview on how we call claude, codex, gemini, etc., means what flags or input a cli gets. I also want that to be configurable, with a reset to default possible"
2. „CLI calls must go through a unified interface, all CLI calls must be consolidated into a proper service/class/module"
3. Am selben Tag zuvor: „remove save mode entirely and make it an option, default is off, with a notice about the consequences" (die Einstellung `claudeSafeMode` entsteht gerade; dieser Bereich nimmt sie als einen Richtlinienwert auf).
4. Später am selben Tag: „I also want to consolidate on how we prompt, this should also become a unified service/class/module" (Abschnitt „Prompts (zweites Modul)“).

## Problem

Es gibt kein gemeinsames Modul. Jeder Anbieter baut Argumente und Umgebung selbst und startet selbst (`spawn`, `execFile`, `printClaude`, `runClaude`, `claudeTerminal`); das Inventar zählt 17 Wege mit Datei und Zeile. Daraus folgen:

- **Uneinheitliche Isolation bei Claude.** Drei Wege laufen mit der Konfiguration des Nutzers (Commit-Vorschlag, `--bg`/Terminal, `claude-cli`), die übrigen isoliert, aber verschieden: der Chat mit `--safe-mode`, die Anbieter-Turns ohne.
- **Uneinheitliche Umgebung.** Codex-Kontingent und Antigravity erben die ganze Prozessumgebung, der Codex-Chat bekommt nur eine Allowlist.
- **Doppelte Programmsuche.** Zwei Suchen nach `agy` mit verschiedenen Ordnern (`gemini-provider/cli.ts:100`, `quota/index.ts:71`). Einstellbar ist nur der Pfad der Codex-Terminals (`providers/preferences.ts:114`).
- **Veraltete Kommentare.** „no MCP servers offered to the CLI“ in `claude-native/request.ts` stimmt nicht mehr.
- **Keine Übersicht.** Der Nutzer sieht nicht, womit Minimap eine CLI startet, und kann nichts davon ändern oder zurücksetzen.
- **Die Versionsprüfung kennt feste Flags.** Die Pflichtliste in `claude-native/protocol.ts:4-21` verlangt `--safe-mode` in `--help`, auch wenn ein Aufruf es nicht mehr nutzt.

## Ziele

- Ein Modul startet jede Agenten-CLI und Minimaps eigene Prozesse für Agenten (MCP-Server, Inbox-Programm). Kein Adapter baut mehr selbst Argumente oder Umgebung.
- Ein Katalog je Anbieter und Weg (_Aufrufweg_) nennt jeden Eintrag: Argument, `-c`-Schlüssel, Wert in `--settings`, Umgebungsvariable. Jeder Eintrag ist `protocol` (fest) oder `policy` (einstellbar) oder `call` (je Aufruf von Minimap gesetzt).
- Der Nutzer sieht je Anbieter unter Einstellungen › Anbieter den Teil „Aufruf“: das gefundene Programm, den vollen Aufruf als Vorschau, die einstellbaren Werte, ein Feld für Zusatzargumente und „Zurücksetzen“ je Wert und je Anbieter.
- Die Vorschau ist derselbe Aufruf, der läuft: eine Zusammensetzung für Vorschau und Start.
- Eine Programmsuche je Anbieter, mit gewähltem Pfad je Anbieter und Zurücksetzen auf „automatisch“.
- Die Vorgaben sind das heutige Verhalten, Argument für Argument (mit `--safe-mode` aus, siehe Q5).

## Nicht-Ziele

- **Ollama** bleibt HTTP an `127.0.0.1`, ohne Prozess ([ADR 0029](../../docs/adr/0029-ollama-als-eigener-anbieter.md)). Seine Einstellungen (`ollamaPort`, `ollamaModel`, `ollamaContexts`) bleiben, wo sie sind; der Teil „Aufruf“ fehlt bei Ollama.
- **Keine Änderung an Dateien der Werkzeuge** (`settings.json`, `.codex/config.toml`, `~/.gemini/…`; [ADR 0028](../../docs/adr/0028-eigene-eintraege-in-projektdateien-von-agenten.md)). Abweichungen liegen nur in Minimaps Nutzerdaten und wirken nur auf Prozesse, die Minimap startet.
- **Protokollwerte sind nicht einstellbar** (`--output-format stream-json`, `app-server --listen stdio://`, `--permission-prompt-tool stdio` …). Sie stehen nur lesend da.
- **Keine Werte je Umgebung oder im Repository.** Die Abweichungen gelten app-weit auf diesem Rechner (Q1).
- **Kein Angleichen nebenbei.** Die Migration (02–06) behält jeden heutigen Aufruf genau. Ob Umgebung und Isolation der Wege angeglichen werden, entscheidet Ticket 12 ausdrücklich.
- **Keine Werte je Chat.** Modell, Effort, Profil (Freigabemodus) und Name wählt der Nutzer weiter im Chat oder Dialog; hier erscheinen sie nur als Platzhalter.

## Modul

### Schichten

| Teil | Ort | Was |
|---|---|---|
| Katalog | `src/shared/cli-calls/` (`catalog.ts`, je Anbieter `claude.ts`, `codex.ts`, `antigravity.ts`, `minimap.ts`) | reine Daten: Aufrufwege und ihre Einträge, wie der Katalog der Agenten-API in `src/shared/agent-api/` |
| Zusammensetzung | `src/shared/cli-calls/compose.ts` | reine Funktion: Vorgabe + Abweichungen + Werte je Aufruf → Aufruf (`CallPlan`) oder `Refused<CliCallReason>` |
| Schema der Abweichungen | `src/shared/cli-calls/overrides.ts` | Valibot, Lesen mit Rückfall auf Vorgaben |
| Port | `src/main/ports/agent-cli.ts` (`AgentCli`) | Programm finden, über Pipes starten, einmal ausführen, Befehl für die PTY |
| Startdienst | `src/main/cli-calls/` (`createCliCalls`, Einstieg `index.ts`) | löst Programm und Umgebung auf, setzt zusammen, prüft, startet über den Port; liefert die Vorschau |
| Adapter | `src/main/adapters/platform/` (heutiges `claude-print-process.ts`, `win32-launch.ts`, `unix.ts`) | bleibt die eine Stelle für `spawn`, `.cmd`-Shim und Login-Shell; bekommt fertige Aufrufe |
| Vertrag | `src/shared/contract/cli-calls.ts` | `preview`, `overrides.set`, `overrides.reset`, `program.choose`, `program.reset`, `changed`; schreibende Einträge nur `clients: ['window']` |

### Katalog

Ein Aufrufweg hat die Kennung `<anbieter>.<weg>`. Vorschlag nach dem Inventar:

| Anbieter | Wege |
|---|---|
| `claude` | `chat` (nativ, je Turn), `sealed-review`, `turn` (Autopilot, Inbox, Antwort nur lesend), `background` (`--bg` Start und Fortsetzen), `background-answer`, `terminal`, `sessions` (`agents --json`, `attach`, `stop`, `rm`), `probe` (`--version`, `--help`, `auth status --json`), `quota`, `commit-suggestion` |
| `codex` | `chat` (App Server je Gespräch), `probe`, `terminal`, `quota` |
| `antigravity` | `turn`, `probe`, `terminal`, `quota` |
| `minimap` | `mcp-server` (`--minimap-mcp-server=<art>`), `inbox` (Inbox-Programm `inbox --environment <pfad>`; wo Minimap diesen Aufruf baut, klärt 06) |

Je Eintrag:

```ts
interface CallEntry {
  id: string                 // stabil, etwa 'setting-sources', 'safe-mode', 'config.windows.sandbox'
  kind: 'flag' | 'config' | 'settings-key' | 'env' | 'rpc'
  role: 'protocol' | 'policy' | 'call'
  default: CallValue          // 'present' | 'absent' | { value: string } | { value: string[] }
  label: MessageKey           // Katalog src/shared/i18n/de|en/
  consequence?: MessageKey    // eine Zeile, nur wo eine Änderung die Isolation lockert (siehe Sicherheit)
  secret?: true               // Tokens: in der Vorschau gekürzt
}
```

- `flag`: Argument der Befehlszeile (`--setting-sources ''`, `--safe-mode`).
- `config`: Codex `-c schlüssel=wert` (`windows.sandbox=unelevated`, `features.shell_snapshot=false` …); einstellbar wie ein Flag.
- `settings-key`: ein Wert im JSON von Claudes `--settings` (`disableAllHooks`, `autoMemoryEnabled`); einstellbar. `--settings` selbst ist Protokoll, sein Inhalt entsteht aus diesen Einträgen.
- `env`: Umgebungsvariable. Tokens, Endpunkt und `CODEX_HOME` sind `protocol` und gekürzt; die Allowlist (`printEnvironment`, `planEnvironment`) steht je Weg als Liste von Namen lesend da.
- `rpc`: Parameter im Protokoll statt in der Befehlszeile (Codex `approvalPolicy`, `sandbox`/`sandboxPolicy`). In der ersten Fassung nur lesend; siehe offene Fragen.
- `call`: Werte, die Minimap je Aufruf setzt (Modell, Effort, Freigabemodus aus dem Profil, Session-ID, `--resume`, Name, Prompt). In der Vorschau als Platzhalter (`<modell>`, `<prompt>`), nicht hier einstellbar.

### Zusammensetzung und Start

`composeCall(path, overrides, perCall)` setzt in dieser Folge zusammen: Protokolleinträge, Richtlinieneinträge (Vorgabe oder Abweichung: geändert oder entfernt), Werte je Aufruf, Zusatzargumente des Wegs (vor `--` und vor dem Prompt), Umgebung aus Allowlist und Protokollvariablen. Ergebnis `CallPlan { program, args, env, stdin, mode }` mit `mode` `pipe` (Prozess mit stdin/stdout, etwa Chat, Turn, App Server), `run` (einmal ausführen, Ausgabe sammeln: Proben, `--bg`, Kontingent, Commit-Vorschlag) oder `terminal` (Befehl für die PTY: Terminal-Wege; die PTY bleibt beim Terminal-Vertrag, ADR 0026).

Der Startdienst nimmt `prepare(pathId, perCall)`, löst das Programm (Programmsuche) und die Umgebung auf, ruft `composeCall` und dann je `mode` den Port. Kein Weg geht über eine Shell; Argumente bleiben eine Liste (ADR 0007, `.cmd`-Shim wie heute).

**Eingabe kommt fertig.** Der Startdienst nimmt Prompt und stdin-Inhalt als fertigen Wert aus dem Prompt-Modul (unten); er und die Adapter bauen keinen Prompt.

**Vorschau.** `preview(pathId)` nimmt dieselbe Zusammensetzung mit Platzhaltern für die Werte je Aufruf. Die eine Ausnahme von „gezeigt = gestartet“: Tokens stehen gekürzt (wie agenten-zugriff/15), Werte je Aufruf als Platzhalter. Die Vorschau entsteht im Hauptprozess, weil Programm und Umgebung nur dort bekannt sind.

**Was aus den heutigen Ports wird.** `ClaudeProcess` (`printClaude`, `runClaude`, `claudeTerminal`) und `HostPlatform.findClaude` gehen in `AgentCli` auf: `locate`, `spawn`, `run`, `terminal`. Der Rückfall über die Login-Shell, wenn `claude` ein Alias oder eine Funktion ist (ADR 0007), bleibt hinter `locate` und `spawn` für alle Anbieter.

### Gründe

Ergebnisse, keine Ausnahmen. `CliCallReason` als geschlossene Menge:

- `program-missing`: kein Programm gefunden.
- `program-incompatible`: gewählter Pfad ist kein passendes Programm oder die Version ist zu alt.
- `flag-locked`: ein Zusatzargument oder eine Abweichung trifft einen Protokolleintrag oder einen Wert je Aufruf; wird schon beim Speichern abgewiesen.
- `flag-unknown`: die installierte CLI nennt ein gesetztes Flag nicht in `--help`.
- `value-invalid`: Wert passt nicht zum Eintrag (etwa leerer Wert für ein Flag mit Wert).
- `path-unsupported`: Weg gibt es auf diesem System nicht (Codex-Chat nur Windows x64 wie heute).

Gespeicherte Daten, die nicht passen, sind kein Grund: Sie fallen auf Vorgaben (Muster 2.12) und stehen im Protokoll als `cli-calls.invalid`.

### Versions- und Flagprüfung

Die Pflichtliste für `--help` entsteht aus der wirksamen Zusammensetzung: alle Protokolleinträge plus die Richtlinieneinträge und Zusatzargumente, die der Weg gerade setzt. Ein entferntes `--safe-mode` wird nicht mehr verlangt; ein Zusatzargument, das `--help` nicht nennt, ergibt `flag-unknown`. Die Mindestversion bleibt (Claude 2.1 ab Patch 346, Codex ab 0.175), ohne exakte Version (Erkennung über `--help`).

### Gespeicherte Abweichungen

Eigene Datei der App `cli-calls.json` (`APP_FILES.cliCalls`), weil die Werte mehr als eine Wahl sind (Rezept [Gespeicherte Einstellung](../../docs/howto/gespeicherte-einstellung.md)):

```json
{
  "version": 1,
  "programs": { "codex": "C:\\Users\\…\\codex.exe" },
  "paths": {
    "claude.chat": {
      "entries": { "safe-mode": "present", "setting-sources": "absent" },
      "extra": ["--add-dir", "../docs"]
    }
  }
}
```

- Lesen mit Valibot; ein ungültiger Eintrag fällt weg, der Rest bleibt. Eine Abweichung für einen Eintrag, den der Katalog nicht mehr kennt oder der jetzt `protocol` ist, wirkt nicht und fällt beim nächsten Schreiben weg.
- Ändert eine neue Minimap-Fassung eine Vorgabe, folgt ein nicht geänderter Wert der neuen Vorgabe; eine Abweichung bleibt.
- Zusatzargumente sind eine Liste, kein Shell-Text; die Oberfläche trennt die Eingabe in Wörter.
- Eine Änderung wirkt auf den nächsten Start. Laufende Prozesse bleiben, wie sie sind.

**Grundlage.** Die Migration (02–06) zeichnet den Stand nach der Arbeit an `claudeSafeMode` auf; bis 08 nimmt die Zusammensetzung diese Einstellung als Eingabe.

**Migration.** `claudeSafeMode` (Schlüssel in `SETTINGS`) wird der Eintrag `safe-mode` der Wege von Claude, die heute `--safe-mode` setzen (Chat, Prüfung, Proben, Kontingent). Hat `cli-calls.json` dazu nichts, gilt beim ersten Lesen der alte Schlüssel; danach steht der Wert nur noch in `cli-calls.json`. Der Pfad der Codex-Terminals (`file` in `providerSettings`) wird `programs.codex`. Beides kommt in `docs/breaking-changes.md`.

## Programmsuche

Eine Suche je Anbieter hinter `AgentCli.locate(provider)`: Claude wie heute (Login-Shell unter macOS/Linux, ADR 0007; `claude.exe` vor `.cmd` unter Windows), Codex (`%APPDATA%/npm`, PATH), `agy` (PATH, `~/.gemini/antigravity-cli/bin`, `/opt/homebrew/bin`) für alle Wege, auch das Kontingent. Ein gewählter Pfad je Anbieter überspringt die Suche und wird wie heute geprüft (Version); „Zurücksetzen“ kehrt zu „automatisch“ zurück. Den Pfad liefert nur der lokale Dateidialog, nie die Seite (Regel aus `providers/preferences.ts`). Das ersetzt die getrennten Suchen nach `agy` und die eigene Einstellung der Codex-Terminals.

## Oberfläche

Einstellungen › Anbieter, je Anbieter (außer Ollama) ein Teil „Aufruf“:

- **Programm:** gefundener Pfad und Version, „Wählen …“, „Zurücksetzen“ (auf automatisch). Baut auf `ProviderExecutable.vue` und `ProviderCliStatus.vue` auf.
- **Weg:** Auswahl des Aufrufwegs.
- **Aufruf:** der volle Aufruf als Vorschau, nur lesend, kopierbar.
- **Werte:** je Richtlinieneintrag Name, Vorgabe, Zustand als Wort („Vorgabe“, „geändert“, „entfernt“), ändern, entfernen, „Zurücksetzen“. Protokolleinträge lesend und als „fest“ markiert. Vorbild `ProviderPolicyRows.vue`.
- **Zusatzargumente:** ein Feld je Weg.
- **„Alle zurücksetzen“** je Anbieter.

Zuerst ein Clickdummy (Ticket 09). Keine erklärenden Sätze; nur die eine Zeile mit der Folge, wo die Isolation lockerer wird.

## Sicherheit

- Der Nutzer kann die Isolation lockern: `--setting-sources ''` entfernen liest Hooks und Einstellungen des Nutzers, `--strict-mcp-config` entfernen lädt seine MCP-Server, `disableAllHooks` aus lässt Hooks laufen, `-c windows.sandbox` entfernen ändert die Sandbox. Neben so einem Wert steht genau eine Zeile mit der Folge, etwa „Liest Hooks und Einstellungen aus deinem Claude-Profil.“ Nur wo die Folge echt ist; keine weiteren Hinweise. Der Text zu `--safe-mode` kommt aus der Arbeit an `claudeSafeMode`.
- **Wer schreiben darf:** Abweichungen, Zusatzargumente und Programmpfad nur aus dem Fenster (`clients: ['window']`). Weder Erweiterungs-Host noch CLI `minimap` noch Agenten-API dürfen sie setzen, sonst könnte ein Agent mit „Steuern“ seine eigene Isolation lockern.
- Tokens erscheinen nie ungekürzt in Vorschau, Protokoll oder Oberfläche.
- Zusatzargumente gehen nie durch eine Shell.
- Unbeaufsichtigte Läufe (Autopilot, Inbox) bekommen dieselbe Zusammensetzung; ein Grund wie `flag-unknown` hält den Lauf an und steht als Wort am Lauf.

## Migration der Wege

| Weg | heute | Ticket |
|---|---|---|
| `claude.chat`, `claude.sealed-review` | `adapters/claude-native/request.ts:76`, `sealed-review.ts`, Start `platform/claude-print-process.ts:159` | 02 |
| `claude.turn`, `background`, `background-answer`, `terminal`, `sessions`, `probe`, `quota`, `commit-suggestion` | `claude-provider/turns.ts:60`, `background-turns.ts:58`, `claude-cli/index.ts`, `shared/claude/claude-cli.ts:98`, `claude-native/protocol.ts:80`, `access.ts:43`, `quota/claude.ts:14`, `git/commit-suggest.ts:68` | 03 |
| `codex.*` | `codex/process.ts:54,185,118`, `protocol.ts:114`, `terminal.ts:44`, `quota/codex.ts:16` | 04 |
| `antigravity.*` | `gemini-provider/turns.ts:54`, `cli.ts:144`, `interactive.ts:28`, `quota/index.ts:99` | 05 |
| `minimap.*` | `shared/mcp/server-switch.ts:39`, `adapters/mcp-server-process.ts`; Inbox: `adapters/inbox-stdio/launch.ts` liest nur die Argumente, der Ort des Aufrufs ist offen | 06 |

Je Weg ein Test mit dem genauen heutigen Aufruf (Argumente, Umgebungsnamen, stdin), aufgezeichnet vor der Migration unter `fixtures/cli-aufrufe/`; die Tests aus dem Abschnitt „Tests mit festen Argumenten“ des Inventars bleiben grün ohne Änderung ihrer Erwartung. Erst danach (07, 08) wirken Abweichungen.

## Prompts (zweites Modul)

Anforderung 4: Wie Minimap promptet, soll ebenso ein einheitliches Modul werden. Ein Inventar der Prompts läuft; es zeigt, wo heute Prompts entstehen. Für dieses Modul gilt schon jetzt: Der Startdienst nimmt die Eingabe (Prompt, stdin-Inhalt, `--json-schema`) fertig zusammengesetzt aus dem Prompt-Modul. Kein Adapter und nicht der Startdienst baut einen Prompt. Die Tickets ab 13 sind für das Prompt-Modul reserviert und folgen nach dem Inventar.

## Entscheidungen (2026-12-21)

- **Q1 Ebene:** app-weit, je Anbieter und Aufrufweg, nur auf diesem Rechner. (Antwort im Grilling, empfohlen.)
- **Q2 Programmsuche:** gehört ins Modul, ein Pfad je Anbieter mit Zurücksetzen auf automatisch; ersetzt die Einstellung der Codex-Terminals. (Antwort im Grilling, empfohlen.)
- **Q3 Ort:** Einstellungen › Anbieter, je Anbieter ein Teil „Aufruf“. (Antwort im Grilling, empfohlen.)
- **Q4 Umfang:** Richtlinienwerte einstellbar, Protokollwerte fest und lesend; je Richtlinienwert Vorgabe, ändern, entfernen; ein freies Feld für Zusatzargumente je Weg; Zurücksetzen je Wert und je Anbieter. (Antwort im Grilling, empfohlen.)
- **Q5 `--safe-mode`:** keine Antwort im Grilling, sondern die Anweisung des Nutzers vom selben Tag (Anforderung 3): eine Option, Vorgabe aus, mit Hinweis auf die Folgen. Hier ein Richtlinieneintrag `safe-mode` mit Vorgabe „entfernt“.

## Offene Fragen

- `claude.turn` als ein Weg oder je Verwendung (Autopilot, Inbox, Antwort nur lesend) ein eigener?
- Codex `approvalPolicy` und `sandbox` im RPC: einstellbar wie `-c`-Schlüssel oder nur lesend?
- Zusätzliche Umgebungsvariablen je Weg, neben den Zusatzargumenten?
- `flag-unknown` braucht `--help`; heute fragt nur Claude es ab. Gilt der Grund nur für Claude, oder bekommen Codex und `agy` eine Probe?
- `respawnFlags` der Antwort an Hintergrund-Sessions: mit der Vorgabe oder mit dem wirksamen Aufruf vergleichen, sobald es Abweichungen gibt?
- Wo entsteht der Aufruf des Inbox-Programms (06)?
- Die Rolle `call` neben `protocol` und `policy` ist ein Vorschlag dieses Entwurfs.
- Das Epic des Bereichs (etwa `integrations`); die Spec setzt noch keins.

## Begriffe (Vorschlag für `GLOSSARY.md`, nicht eingetragen)

- **Aufruf** (_English_: call): Programm, Argumente, Umgebung und Eingabe, mit denen Minimap einen Prozess einer Agenten-CLI startet. Im Code `CallPlan`.
- **Aufrufweg** (_English_: launch path): ein Anlass, zu dem Minimap eine CLI startet, etwa der native Chat oder das Kontingent; Kennung `<anbieter>.<weg>`.
- **Aufrufkatalog**: die Liste der Aufrufwege und ihrer Einträge in `src/shared/cli-calls/`.
- **Protokollwert / Richtlinienwert / Wert je Aufruf**: ein Eintrag, ohne den Minimap bricht (fest); einer, der Verhalten bestimmt (einstellbar); einer, den Minimap je Aufruf setzt (Modell, Prompt).
- **Abweichung** (_English_: override): ein Richtlinienwert, den der Nutzer geändert oder entfernt hat; „Zurücksetzen“ nimmt sie weg.
- **Zusatzargumente**: freie Argumente je Aufrufweg.
- **Gewähltes Programm**: der Pfad, den der Nutzer statt der automatischen Suche gewählt hat.
