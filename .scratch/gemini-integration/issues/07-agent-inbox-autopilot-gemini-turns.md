---
stage: build
---
# 07: Agent-Inbox und Autopilot mit Gemini (AgentTurns)

**What to build:** Turn-basierte Hintergrund-Läufe für Agent-Inbox und Autopilot über `agy --print --output-format stream-json` im Gemini-Adapter implementieren und die Anbieter-Auswahl in Agent-Inbox/Autopilot freischalten.

**Type:** task

**Blocked by:** 01, 02, 03

**Status:** ready-for-agent

## Beschreibung

- Implementierung von `AgentTurns` (`startTurn(input, signal)`) in `src/main/adapters/gemini-provider/` analog zu `src/main/adapters/claude-provider/turns.ts`.
- Aufruf von `agy --print --output-format stream-json` (mit `--json-schema`, `--model`, `--effort`, `--resume` für Folge-Turns, passendem Berechtigungs-/Modus-Mapping aus `capabilityProfile` und sauberem Abbruch über `AbortSignal`).
- Valibot-Validierung der NDJSON-Stream-Ausgabe und Mapping auf `TurnEvent` (`started`, `session-bound`, `text-delta`, `usage`, `result`, `failure`) sowie `TurnFailureReason` (`not-installed`, `signed-out`, `rate-limited`, `timeout`, `canceled` usw.) — garantiert genau ein abschließendes Ereignis pro Turn.
- Agent-Inbox / Autopilot erlaubt die Wahl des Anbieters (`claude` oder `gemini`) und löst den Turn-Provider über die Provider-Registry auf.

## Abnahmekriterien

- [ ] `gemini-provider` implementiert `AgentTurns.startTurn` über `agy --print --output-format stream-json` und liefert immer genau ein abschließendes Ereignis (auch bei Abbruch oder Timeout).
- [ ] `capabilityProfile` (`read-only`, `edit`, `full`), `model`, `effort`, `session` (`new`/`resume`) und `deadline` werden sauber auf `agy`-Flags und Abbruchverhalten abgebildet.
- [ ] Fehlerzustände (`not-installed`, `signed-out`, `rate-limited`, ungültiges Ergebnis usw.) werden korrekt auf `TurnFailureReason` gemappt.
- [ ] Agent-Inbox / Autopilot kann Gemini als Anbieter konfigurieren und Turns darüber ausführen.
- [ ] Unit-Tests mit simulierten NDJSON-Streams und Abbruch-/Fehlerfällen decken den Adapter ab; `npm run check` und `npm run quality:change` sind grün.

## Comments

- Commits: `ab6a17560`, `5031ac633`, `96f037ac5` — gebaut in Welle 3, Prüfung am Ende.
