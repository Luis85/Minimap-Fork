# 12-Factor für Minimap

Welche Faktoren der [Twelve-Factor App](https://12factor.net/) für eine Desktop-App gelten und wo Minimap sie erfüllt. Entschieden im Grilling vom 16. Dezember 2026 (Q29, Q32–Q35); Plan: [12-Factor](../.scratch/technik/specs/twelve-factor.md).

| Faktor | Stand | Beleg oder Ticket |
|---|---|---|
| I Codebasis | erfüllt | ein Repository für alle Systeme |
| II Abhängigkeiten | erfüllt | `package-lock.json`, `npm ls --depth=0` in `npm run check` |
| III Konfiguration | umsetzen | Katalog der Umgebungsvariablen, technik/212 |
| IV Unterstützende Dienste | erfüllt | Claude CLI, git, ripgrep hinter Ports (`src/main/ports/`, ADR 0015) |
| V Build, Release, Run | erfüllt | electron-builder, versionierte Pakete, Selbst-Aktualisieren |
| VI Prozesse ohne Zustand | erfüllt | kein Zustand auf Modulebene (Lint `moduleState`), Zustand in den App-Daten |
| VII Port-Bindung | gilt nicht | kein Server, kein TCP im ausgelieferten Build ([ADR 0023](adr/0023-ein-vertrag-ueber-jede-verbindung-kein-daemon.md)) |
| VIII Nebenläufigkeit | erfüllt | Prozessmodell in ADR 0023 und ADR 0008 |
| IX Wegwerfbarkeit | umsetzen | Ablauf beim Beenden mit Frist vorhanden; Budget für Start und Beenden, technik/214 |
| X Dev/Prod-Parität | umsetzen | Ersatzteile bestehen die Suite ihres Adapters, technik/215 |
| XI Logs als Strom | umsetzen | JSON-Zeilen in Datei und stdout, Stufen, Kennung je Vorgang, technik/213 |
| XII Admin-Prozesse | später | über [the-minimap-cli](../.scratch/the-minimap-cli/spec.md) |

**Regeln aus dem Grilling.**

- **Konfiguration (Q32):** Umgebungsvariablen nur für Entwicklung, Tests und Diagnose, nie als zweiter Weg für Einstellungen; die bleiben in `SETTINGS`. Ein Katalog `MINIMAP_*` liest einmal am Start mit Valibot; ungültig fällt auf die Vorgabe mit einer Zeile im Protokoll, unbekannt gibt eine Warnung. Geheimnisse kommen nie ins Protokoll.
- **Logs (Q33):** jede Zeile als JSON in die Datei und auf stdout, in jedem Build; Stufen `error`, `warn`, `info`, `debug` nur mit `MINIMAP_LOG_LEVEL=debug`; eine Kennung je Vorgang vom Router; `info` für Start, Beenden, Fenster und Terminals, ohne Inhalte von Nutzern.
- **Wegwerfbarkeit (Q34):** erst messen (E2E, Fake-Stufe), dann Budget = Median + 50 % als Leistungsvertrag, der nur sinken darf.
- **Parität (Q35):** ein Lint-Test erzwingt, dass jedes Ersatzteil unter `tests/fakes/` die Konformitätssuite seines Adapters besteht; fehlende Suiten in einer Liste, die nur schrumpft.
