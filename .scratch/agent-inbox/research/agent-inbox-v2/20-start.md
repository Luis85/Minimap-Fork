# 20 · Lokaler Start des MCP-Dienstes

Stand 12.12.2026 · [Ticket](../../issues/20-v2-mcp-ausliefern.md) · [Q72, Q158 und Q178](../../specs/agent-inbox-v2.md) · [Versuch](20-start.mjs)

## Entscheidung für den Bau

`minimap-inbox` als eigenes [Node Single Executable](https://nodejs.org/api/single-executable-applications.html) (SEA) für die Zielarchitektur bündeln. Der Build bündelt den Server und seine JavaScript-Abhängigkeiten vor dem SEA-Schritt. Kein allgemeiner Node-Interpreter als Kommando des Clients. `execArgvExtension: "none"` lässt den Benutzer keine zusätzlichen Node-Argumente über die Umgebung einbringen. Die [Electron-Fuses](https://www.electronjs.org/docs/latest/tutorial/fuses) aus [electron-builder.yml](../../../../electron-builder.yml) bleiben unverändert, insbesondere `runAsNode: false`.

Der Packschritt kopiert über `fileOptions.extraResources` das ausführbare Programm nach `bin/` außerhalb von `app.asar`. Die Desktop-App baut das Kommando aus [process.resourcesPath](https://www.electronjs.org/docs/latest/api/process#processresourcespath-readonly) und dem plattformspezifischen relativen Namen. Eine Standardinstallation braucht keinen zweiten Installationsschritt. Den vollständigen Pfad getrennt von `["inbox","--environment","<absoluter Projektpfad>"]` als kopierbare Konfiguration anbieten. Keine Shell, keine automatische Registrierung, keine Rechte durch das Projektargument. Nach Umzug die Konfiguration neu kopieren.

| Plattform | Relativ zum ausgepackten Paket | Nachweis |
|---|---|---|
| Windows x64 | `resources/bin/minimap-inbox.exe` | Im Verzeichnis von Minimap.exe gemessen |
| macOS arm64 | `Minimap.app/Contents/Resources/bin/minimap-inbox` | Vor Freigabe auf Apple Silicon prüfen |

## Reproduktion

Im Repository mit installierten Abhängigkeiten `npm run build` und `node scripts/package/licenses.mjs` ausführen. Für den SEA-Schritt zusätzlich **nur auf dem Build-Rechner** ein natives Node 26.15.0 mit `--build-sea` angeben. Auf Windows im Versuch unter `artifacts/mcp20` per `npm pack node-win-x64@26.15.0 --ignore-scripts` und `tar -xzf node-win-x64-26.15.0.tgz` bereitgestellt. Aus der Projektwurzel:

```sh
node .scratch/agent-inbox/research/agent-inbox-v2/20-start.mjs artifacts/mcp20/package/bin/node.exe
```

Auf dem Mac im gleichen Befehl den letzten Pfad durch den absoluten Pfad zum nativen Node 26.15.0 ersetzen. Der Versuch signiert dort das SEA ad hoc und lässt danach die gesamte App packen. Anschließend auf dem Mac an der installierten App die Signatur prüfen und den Start wiederholen. Hinter `--measure-only` steht ein erneuter Lauf mit dem bereits erzeugten Paket. Der Versuch erzeugt seine Konfiguration nur unter `artifacts/mcp20`, behält die produktiven Fuses bei und ruft vor dem Messen das plattformspezifische Prüfskript in `scripts/package/` auf.

## Messung unter Windows

Windows 11 Pro 10.0.26300, Intel Core Ultra 9 185H (22 logische Prozessoren), rund 65.000 MiB RAM, PC811 SED SK hynix 1024 GB SSD. Basis e31303e0 mit Node 24.20.0 als Treiber, Electron 45.7.0 und electron-builder 27.0.0-alpha.17. Die zusätzlichen 100.086.600 Byte des SEA sind beim Paketbudget zu berücksichtigen. Keine Signatur im lokalen Windows-Versuch.

- Erster Paketversuch mit verknüpftem node_modules abgebrochen, da electron-builder die Version von node-addon-api nicht auflösen konnte. Nach lokalem npm ci bestanden Paketprüfung und alle 21 Startproben.
- Vom Aufruf bis zum Ende des Kindprozesses einschließlich Initialisierung und Antwort, gerundete Millisekunden. Erster Start 3.949 ms, danach 20 neue Prozesse, p50 920 ms und p95 1.902 ms nach Nearest Rank. Einzelwerte in Messreihenfolge:
  `1902, 988, 2176, 1060, 627, 1198, 1128, 764, 724, 931, 803, 1287, 932, 1022, 874, 514, 873, 573, 832, 920`.
- Deutliche Nebenlast durch parallele Builds. Der Versuch misst Prozessstarts, keine Werkzeuglatenz in einer bestehenden Verbindung. Je Client die stdio-Verbindung über mehrere Aufrufe halten. Die Ziele für Entdeckung und Publikation aus dem [Messplan](../../specs/inbox-v2-lieferplan.md#messplan) separat prüfen.
- macOS arm64 bleibt ausdrücklich als Freigabeprüfung offen. Der lokale Windows-Rechner hat keine native macOS-Laufzeit. Der Nutzer hat den Windows-Nachweis als Grundlage für den weiteren Bau akzeptiert.

## Grenzen

Der Prüfprozess akzeptiert genau einen vorgegebenen [MCP-Startdialog](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) über [stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports). Er vergleicht Argumente und Arbeitsverzeichnis samt Leerzeichen, prüft `isSea()` und leeren PATH und schreibt genau eine erwartete JSON-RPC-Zeile. Der Treiber schließt stdin und prüft stdout, stderr und Exitcode. Eine Node-Installation startet den Testtreiber, der Kindprozess erhält nur den leeren PATH und auf Windows SystemRoot. Die Probe auf der Windows-Maschine ersetzt keinen echten Mac-Lauf. Die vollständige Werkzeugliste, Autorisierung, Migration und dauerhafter Betrieb gehören zu den Folgeaufgaben. Vor einer Auslieferung auch die Node-Lizenzhinweise und Signaturen in den Paketprozess aufnehmen.
