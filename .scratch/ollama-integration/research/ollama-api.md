# Ollama-API: erste Befunde

Stand 19. Dezember 2026, Ollama **0.40.24** unter Linux x64 (Ubuntu, Installationsskript, systemd-Dienst `ollama`, `127.0.0.1:11434`). Rechner: 7,7 GB RAM, 8 Kerne, nur Intel Iris Xe, also reine CPU-Ausführung. Modelle: `qwen3:1.7b`, `llama3.2:1b`, `gemma3:1b`. Zu Ticket [01](../issues/01-research-ollama-api.md); offen sind macOS, Windows und Frage 6.

## 1. Verfügbarkeit ohne Modellanfrage

| Zustand | Erkennung |
| --- | --- |
| nicht installiert | keine Programmdatei `ollama` im `PATH` (hier `/usr/local/bin/ollama`) |
| installiert, Server läuft nicht | Verbindung zu `127.0.0.1:11434` abgelehnt (curl Exit 7, kein HTTP-Status) |
| bereit | `GET /api/version` → `{"version":"0.40.24"}` |

`/api/version` lädt kein Modell. `ollama --version` meldet `ollama version is 0.40.24`.

## 2. Modelle und Fähigkeiten

`GET /api/tags` liefert je Modell `name`, `model`, `modified_at`, `size`, `digest`, `details` (`family`, `parameter_size`, `quantization_level`, `context_length`, `format`, `runner`) und **`capabilities`**. `POST /api/show {"model": …}` liefert dieselben `capabilities` und in `model_info` `<familie>.context_length`.

| Modell | capabilities | Kontext laut Modell |
| --- | --- | --- |
| qwen3:1.7b | completion, tools, thinking | 40960 |
| llama3.2:1b | completion, tools | 131072 |
| gemma3:1b | completion | 32768 |

**Wichtig:** Geladen läuft das Modell mit dem Kontext des Servers, nicht dem des Modells. `GET /api/ps` zeigte für qwen3 `context_length: 4096`. Die Schleife muss `options.num_ctx` bewusst setzen oder mit 4096 rechnen.

## 3. Chat mit Werkzeugen (`POST /api/chat`)

- Stream ist NDJSON. Ein Werkzeugaufruf kommt **vollständig in einem Stück**, nicht in Teilen:
  `{"message":{"role":"assistant","content":"","tool_calls":[{"id":"call_ceioyzdk","function":{"index":0,"name":"read_file","arguments":{"path":"README.md"}}}]},"done":false}`
- `arguments` ist ein **Objekt**, kein JSON-Text. Es gibt eine `id` je Aufruf.
- Abschluss: `"done":true,"done_reason":"stop"` mit `total_duration`, `load_duration`, `prompt_eval_count`, `prompt_eval_cached_count`, `eval_count` (Token) und Dauern in ns.
- Rückgabe des Ergebnisses: Nachricht `{"role":"tool","tool_call_id":"call_1","tool_name":"read_file","content":"…"}`; qwen3 antwortete danach korrekt („The title … is "Minimap".“).
- Mit `"think":true` kommen Denkschritte als `message.thinking` in eigenen Stücken, getrennt von `content`. `"think":false` schaltet sie bei qwen3 ab.
- Beide Modelle mit Werkzeugen riefen das Werkzeug auf Anhieb richtig auf. Mehrere Aufrufe in einer Antwort und ungültige Argumente sind noch nicht geprüft.

Kaltstart: 2,9 bis 4,6 s Laden, dann etwa 30 Token/s auf dieser CPU.

## 4. Abbruch und Fehler

| Fall | Antwort | geschlossener Grund (Vorschlag) |
| --- | --- | --- |
| Werkzeuge an Modell ohne `tools` | HTTP 400 `{"error":"… does not support tools"}` | `model-without-tools` |
| `think` an Modell ohne `thinking` | HTTP 400 `{"error":"\"gemma3:1b\" does not support thinking"}` | `model-without-thinking` |
| unbekanntes Modell | HTTP 404 `{"error":"model 'nope:1b' not found"}` | `model-missing` |
| Server läuft nicht | Verbindung abgelehnt | `server-unreachable` |
| Speichermangel beim Laden | Verbindung bricht ab, kein HTTP-Status | `server-gone` |
| Verbindung mitten im Stream geschlossen | Server bricht ab (`cancel task` im Log), Modell bleibt geladen | Abbruch durch Minimap |

Fehlertexte sind frei formuliert. Der Adapter sollte nach HTTP-Status und Fähigkeiten aus `/api/show` entscheiden, nicht nach dem Text.

**Speichermangel:** Ollama schätzte „will leave 6296 MiB“ frei, obwohl andere Programme den Speicher belegten, lud ein zweites Modell neben das erste, und der Kernel beendete den Dienst (`oom-kill`). systemd startete ihn nach etwa 4 s neu. Folgen für Minimap: keinen Lauf still wiederholen, den Grund als Wort zeigen, nicht mehrere Modelle gleichzeitig vorschlagen; `keep_alive` bewusst wählen (`0` entlädt sofort, Vorgabe 5 Minuten).

## 5. Host und Sicherheit

Noch offen. Bekannt: Die API hat lokal keine Authentifizierung, der Dienst hört nur auf `127.0.0.1`; `OLLAMA_HOST` verschiebt das.

## Rohdaten

Die Ausgaben liegen außerhalb des Repositorys im Scratchpad der Sitzung. Für `fixtures/ollama/` eignen sich bereinigt: `chat-tool.ndjson`, `roundtrip.json`, `think.ndjson`, `abort.ndjson`, `show-*.json`, `tags.json` und die drei Fehlerantworten.

## Noch zu prüfen

- macOS und Windows: Pfad, Dienst, Erkennung.
- Mehrere Werkzeugaufrufe in einer Antwort, ungültige Argumente, Kontextüberlauf bei 4096.
- `OLLAMA_HOST` und entfernte Hosts (Frage 5); Referenzschleifen (Frage 6).
