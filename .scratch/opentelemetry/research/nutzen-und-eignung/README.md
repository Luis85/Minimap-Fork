# Nutzen und Eignung von OpenTelemetry: erste Runde

Stand: 27. Dezember 2026. Antwort auf Ticket [01](../../issues/01-nutzen-und-eignung.md). Alle Webquellen sind an diesem Tag abgerufen.

Legende: **[DOK]** offiziell dokumentiert, **[CODE]** im Repository gelesen, **[VERSUCH]** selbst gemessen, **[ABGELEITET]** eigene Schlussfolgerung.

## Vorläufige Empfehlung

**Zurückstellen: jetzt nichts mit OpenTelemetry bauen (K0).** Einige Lücken lassen sich ohne OpenTelemetry schließen, weil die Daten schon in Quellen stehen, die Minimap liest oder empfängt.

- **K1 Empfangen:** zurückstellen. Einen echten Mehrwert gibt es bei Wartezeiten, aber nur für neu gestartete, eigens eingeschaltete Sessions, und je Agent anders.
- **K2 Selbst messen:** lassen. Der Systemmonitor hat bereits eigene Messungen und Traces.
- **K3 Weitergeben:** lassen, bis ein Team danach fragt. Wer es will, kann Claude Code und Codex heute selbst an sein Werkzeug anschließen.

**Sicherheit:** hoch bei K2, mittel bei K1 und K3. Geprüft ist ein kurzer Lauf eines Agenten, und Nutzer wurden nicht befragt.

**Kleinster sinnvoller Schritt, ohne OpenTelemetry:** Wiederholte Anfragen aus den Zeilen `api_error` der Claude-Transkripte lesen und zeigen, zum Beispiel „Anbieter überlastet, Wiederholung 1 von 10“. Das beantwortet einen Teil von „Woran hängt der Lauf?“. Die Zeile ist undokumentiert und kann sich ändern.

**Wieder aufgreifen, wenn** ein Team Daten in ein eigenes Werkzeug senden will, die Wartezeiten im Alltag wirklich fehlen oder ein Anbieter seine Transkripte schließt.

## Vergleich

| Weg | Nutzen | Für wen | Aufwand | Risiko | Widerspruch zu Festlegungen |
| --- | --- | --- | --- | --- | --- |
| **K0 Nichts tun** | Kein neuer Datenweg; Lücken werden an den vorhandenen Quellen geschlossen | Einzelne Entwickler | Keiner; je Lücke ein kleines Ticket | Abhängig von undokumentierten Transkripten | Keiner |
| **K1 Empfangen** | Wartezeit auf Freigabe, Zeit bis zum ersten Token, Ablauf als Baum | Einzelne mit langen oder vielen Läufen | Mittel bis hoch: Empfänger, Zuordnung und Abbildung je Agent | Traces bei Claude Code sind Beta; ein eigener Zielort des Nutzers könnte überschrieben werden | `kosten`: keine Konfiguration für OpenTelemetry. Über Dateien auch ADR 0028. Ob Umgebungsvariablen nur für eigene Sessions erlaubt wären, ist nicht entschieden |
| **K2 Selbst messen** | Standardformat für Daten, die es schon gibt | Entwickler von Minimap | Mittel: neue Abhängigkeit oder eigene Abbildung | Doppelte Messung neben dem Systemmonitor | Keiner, solange nichts exportiert wird; sonst `diagnostik.md`, Entscheidung 4 |
| **K3 Weitergeben** | Auswertung im Werkzeug des Teams | Teams mit vorhandenem Backend | Mittel bis hoch: Auswahl, Zugangsdaten, Einwilligung | Inhalte oder Kennungen verlassen den Rechner | `diagnostik.md`, Entscheidung 4: kein Netzwerkexport |

Der Aufwand ist eine grobe Einschätzung ohne Prototyp.

## Die sechs Fragen

### 1. Welche Fragen bleiben heute offen?

Aus Code und Specs abgeleitet, nicht mit Nutzern geprüft:

- **Woran hängt ein Lauf?** Minimap wertet Überlastung und Wiederholungen aus dem Transkript nicht aus: Unter `src/` kommt `api_error` nicht vor. [CODE]
- **Was war teuer?** Für Claude weitgehend beantwortet. Das Kostenbuch entsteht aus den Transkripten von Claude Code (`src/main/costs/cost-book.ts:2`). Codex und Ollama melden Tokens an den Chat (`src/main/adapters/codex/agent-watch.ts:180`, `src/main/adapters/ollama/run.ts:328`); im Kostenbuch habe ich sie nicht gefunden. [CODE]
- **Was schlug fehl?** Fehlgeschlagene Werkzeuge zählt Minimap für Claude bereits (`src/shared/claude-data/usage-metrics.ts:47`). [CODE]

Wie oft diese Fragen im Alltag stören, ist **unbekannt**.

### 2. Was liefern die Agenten?

| Agent | Angebot | Einschalten | Stabilität |
| --- | --- | --- | --- |
| **Claude Code** | Metriken, Ereignisse, Traces: Tokens, Kosten, Dauer, Werkzeuge, Fehler, Verdichtung, Subagenten [[1]](#quellen) | Umgebungsvariablen oder Einstellungen; ab Werk aus | Traces ausdrücklich Beta |
| **Codex** | Ereignisse, Metriken, Traces: Anfragen, Tokens, Freigaben, Werkzeuge mit Dauer und Ergebnis [[2]](#quellen) | `[otel]` in `config.toml`; ab Werk aus | Keine Zusage gefunden |
| **Gemini CLI** | Logs, Metriken, Traces; auch in eine Datei statt ins Netz [[3]](#quellen) | `.gemini/settings.json` oder Umgebungsvariablen; ab Werk aus | Keine Zusage gefunden |
| **Ollama** | Kein OpenTelemetry in `go.mod` [[4]](#quellen); ein Beitrag dazu wurde 2025 ohne Merge geschlossen [[5]](#quellen). Die API liefert Dauern je Antwort [[6]](#quellen) | Nichts nötig | Entfällt |

**Wichtig für Gemini:** Minimap startet nicht `gemini`, sondern Antigravity (`agy`, `src/main/adapters/gemini-provider/cli.ts:2`). Ob `agy` dieselbe Telemetrie bietet, ist **unbekannt**.

### 3. Was wissen wir davon noch nicht?

Für Claude Code, aus dem Versuch unten und der Doku [[1]](#quellen):

| Angabe | OpenTelemetry | Transkript | Minimap heute |
| --- | --- | --- | --- |
| Tokens, Modell, Effort | ja | ja | ja |
| Kosten | je Anfrage | Summe am Ende eines Laufs | ja, gemeldet und geschätzt |
| Fehler von Werkzeugen | ja (nur dokumentiert) | ja | ja |
| Überlastung mit erfolgreicher Wiederholung | nur Zahl der Versuche und Gesamtdauer im Trace | Statuscode, Wartezeit, Versuch, Höchstzahl | **nein** |
| Zeit bis zum ersten Token | ja | nicht gefunden | nein |
| Wartezeit auf eine Freigabe | ja, im Trace | nicht gefunden | nicht gefunden |
| Ablauf als Baum mit Dauern | ja, im Trace | nur aus Zeitstempeln ableitbar | nicht vollständig geprüft |

Ohne OpenTelemetry erreichbar sind außerdem die Dauern von Ollama: Die API sendet `total_duration`, `load_duration` und `eval_duration`, Minimap liest nur die Tokenzahlen (`src/main/adapters/ollama/chat-wire.ts:58`). Was die Sitzungsdateien von Codex darüber hinaus enthalten, ist **unbekannt**.

Der Systemmonitor misst Abläufe von Minimap selbst, nicht die der Agenten. Telemetrie wirkt zudem nicht rückwirkend: Sessions, die ohne sie gestartet wurden, fehlen. Transkripte gibt es auch für Sessions aus anderen Terminals. [ABGELEITET]

### 4. Wie reif ist der Standard?

- Die Konventionen für KI liegen inzwischen in einem eigenen Repository. Dessen Version v0.1.0 stammt vom 21. November 2026 [[7]](#quellen). Die Seiten zu Modellaufruf, Werkzeug und Agent tragen den Status „Development“ [[8]](#quellen).
- Die Agenten benennen ihre Daten überwiegend selbst. Claude Code nutzt `claude_code.*` und ergänzt in Traces Felder nach `gen_ai.*`; Codex nutzt `codex.*`. Ein Empfänger bräuchte also je Agent eine Abbildung. [DOK, VERSUCH]
- Paketgröße: `@opentelemetry/sdk-node` 0.303.0 hat entpackt rund 0,6 MB und 24 direkte Abhängigkeiten, deren Größe nicht mitgezählt ist [[9]](#quellen). Für den Empfang von OTLP als JSON reichte im Versuch ein kleiner HTTP-Server ohne Paket.
- Speicherbedarf und Pflegeaufwand in der Electron-App: **unbekannt**.

### 5. Welche Inhalte könnten darin stehen?

- **Claude Code:** Prompts, Antworten und Werkzeug-Eingaben sind ab Werk geschwärzt oder fehlen. Die Telemetrie enthält aber Kennungen für Nutzer und Session, bei Anmeldung per OAuth auch die E-Mail-Adresse [[1]](#quellen). Eigene Schalter geben Inhalte bis zum ganzen Gespräch frei.
- **Codex:** Prompts sind ab Werk geschwärzt. Das Ereignis `codex.tool_result` enthält einen Ausschnitt der Ausgabe [[2]](#quellen).
- **Gemini CLI:** `logPrompts` steht ab Werk auf `true`. Wer Telemetrie einschaltet, protokolliert also Prompts mit [[3]](#quellen).
- **Auf dem Rechner halten:** Ein Empfänger müsste nur auf 127.0.0.1 lauschen, Felder über eine Positivliste annehmen und den Rest verwerfen. Schutz vor fremden lokalen Absendern: **unbekannt**, nicht untersucht.

### 6. Was machen andere?

**Unbekannt**, vergleichbare Werkzeuge sind in dieser Runde nicht untersucht. Einziger Hinweis: Anthropic beschreibt die Funktion für die Auswertung „across your organization“ [[1]](#quellen), also eher für Teams als für Einzelne.

## Versuch mit Claude Code

**Aufbau:** Claude Code 2.1.358 unter Linux, leeres Benutzerverzeichnis und eigenes `CLAUDE_CONFIG_DIR`, erfundener API-Schlüssel. Ein kleiner Server auf 127.0.0.1 spielte die Modell-API und nahm die Telemetrie an. Keine Anmeldung, keine Kosten, die Konfiguration des Nutzers blieb unberührt.

**Ablauf der erfundenen Antworten:** Aufruf von `Read` auf eine nicht vorhandene Datei, dann einmal Status 529 (überlastet), dann Text. Prompt, Pfad und Antwort enthielten je ein Kennwort.

```sh
env -i PATH="$PATH" HOME=<leer> CLAUDE_CONFIG_DIR=<leer> \
  ANTHROPIC_API_KEY=synthetic-not-a-key ANTHROPIC_BASE_URL=http://127.0.0.1:48318 \
  CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 \
  CLAUDE_CODE_ENABLE_TELEMETRY=1 CLAUDE_CODE_ENHANCED_TELEMETRY_BETA=1 \
  OTEL_METRICS_EXPORTER=otlp OTEL_LOGS_EXPORTER=otlp OTEL_TRACES_EXPORTER=otlp \
  OTEL_EXPORTER_OTLP_PROTOCOL=http/json OTEL_EXPORTER_OTLP_ENDPOINT=http://127.0.0.1:48318 \
  claude -p "<Kennwort> lies die Datei" --model claude-sonnet-5-6 --strict-mcp-config --output-format json
```

Die Export-Intervalle waren zusätzlich auf 0,5 bis 1 Sekunde verkürzt.

**Angekommen, gekürzt:**

```text
Ereignisse  user_prompt         prompt=<REDACTED> prompt_length=28
            tool_decision       tool_name=Read decision=reject source=config
            api_request         input=100 output=7 cache_read=20 cost_usd=0.000297 ttft_ms=10
            api_request         input=100 output=7 cache_read=20 cost_usd=0.000297 ttft_ms=3
            assistant_response  response=<REDACTED> response_length=14
Metriken    session.count=1  token.usage input=200 output=14  cost.usage=0.000594
Spans       interaction 718 ms
              llm_request 24 ms, attempt=1
              tool Read 6 ms
                tool.blocked_on_user 6 ms, decision=reject
              llm_request 611 ms, attempt=2
```

**Ergebnis:**

- Die Kosten stimmen mit der Summe im Transkript überein (0,000594 $).
- Den Status 529 meldete kein Ereignis; im Trace ist nur `attempt=2` zu sehen. Das Transkript hat dafür eine Zeile `api_error` mit `status: 529`, `retryAttempt: 1`, `maxRetries: 10` und `retryInMs: 592`.
- Keines der drei Kennwörter und kein Pfad des Benutzerverzeichnisses kam in der Telemetrie an.

**Grenzen:** ein Lauf, nur `claude -p`. Das Werkzeug wurde von der Rechteprüfung abgelehnt, nicht ausgeführt; das Ereignis `tool_result` kam daher nicht vor. Interaktive Sessions, Subagenten, Verdichtung und Anmeldung per OAuth sind ungeprüft. Codex, Gemini CLI und `agy` waren nicht Teil des Versuchs; `codex` und `gemini` waren auf dem Rechner nicht zu finden.

## Offene Punkte

1. Stören fehlende Wartezeiten im Alltag so sehr, dass sich K1 lohnt? Das kann nur der Nutzer sagen.
2. Gilt „keine Konfiguration für OpenTelemetry“ auch für Umgebungsvariablen in Sessions, die Minimap selbst startet?
3. Was bietet Antigravity (`agy`), und was steht in den Sitzungsdateien von Codex?
4. Wie nutzen vergleichbare Werkzeuge OpenTelemetry (Frage 6)?

## Quellen

Alle abgerufen am 27. Dezember 2026.

1. Claude Code, Monitoring: <https://code.claude.com/docs/en/monitoring-usage>
2. Codex, Advanced Configuration, „Observability and telemetry“: <https://developers.openai.com/codex/config-advanced>
3. Gemini CLI, Observability with OpenTelemetry: <https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/telemetry.md>
4. Ollama, `go.mod`: <https://github.com/ollama/ollama/blob/main/go.mod>
5. Ollama, Pull Request 9401: <https://github.com/ollama/ollama/pull/9401>
6. Ollama, API: <https://github.com/ollama/ollama/blob/main/docs/api.md>
7. OpenTelemetry GenAI Semantic Conventions, v0.1.0: <https://github.com/open-telemetry/semantic-conventions-genai/releases/tag/v0.1.0>
8. Dieselben, Modellaufruf, Werkzeug und Agent: <https://github.com/open-telemetry/semantic-conventions-genai/tree/main/docs/gen-ai>
9. npm, `@opentelemetry/sdk-node`: <https://www.npmjs.com/package/@opentelemetry/sdk-node>
