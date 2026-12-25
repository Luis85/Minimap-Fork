# 50: Regel: Kein Gesicht ruft einen Handler am Tor vorbei

**What to build:** Eine Lint-Regel oder ein Grenztest stellt sicher, dass die Gesichter (Fenster-Route auf den Katalog, CLI, MCP, später HTTP) Handler von Operationen nur über das Tor erreichen.

**Type:** task

**Blocked by:** 43, 24

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 84, 206

**Anforderungen:** A3

Stand nach Pull Request #351: Die Gesichter sind der Server am Endpunkt (`src/main/agent-api/mcp-server.ts`), die Tür (`src/main/agent-api/door.ts`) und hinter ihr das Programm der CLI (`src/main/app/minimap-cli.ts`) und der stdio-Server (`src/main/adapters/agent-api-stdio/`). Handler liegen an zwei Orten: die des Kerns in `src/main/agent-api/handlers.ts`, die der Kern-Erweiterungen in deren Haupt-Teil (`operations` in `defineMainPlugin`, etwa `src/main/ipc/plugins/interactions/operations.ts`), gesammelt in `src/main/agent-api/contributed-operations.ts`. Die Regel deckt beide Orte.

**Wartet auf:** Pull Request #351 in `main` (E109, E143)

## Abnahmekriterien

- [ ] Importiert ein Gesicht den Handler einer Operation direkt, scheitert die Prüfung und nennt Datei und Import.
  - Prüfung: standard · Regeltest unter `tests/lint/` mit einem guten und einem schlechten Fall · manual
- [ ] Die benannte Ausnahme aus A3 (`serve`, `autopilot`, `stop`, `token …`, Rückfrage; dazu `/pair`, `/health` und die Handyseite von Remote Control, E206) steht als Liste in der Regel; ein neuer Eintrag braucht eine Entscheidung im Plan.
  - Prüfung: review · Liste in der Regel, Verweis auf A3 · manual
- [ ] `docs/architecture.md` nennt die Regel in der Tabelle „welches Werkzeug prüft welche Regel“.
  - Prüfung: standard · Zeile in der Tabelle · manual

## Comments

- 2026-12-25 (Umsetzung und Nacharbeit nach einer Prüfung, Branch `pr-369/agenten-zugriff-50-liefern`):
  - **Ort:** Die Regel mit Ausnahmen und Grenzen steht in `tests/lint/handler-importe.ts`, Lauf und Proben in `tests/lint/kein-gesicht-am-tor-vorbei.test.ts`.
  - **Woran sie einen Handler erkennt:** am Ort (`handlers.ts` und die Unterordner von `src/main/agent-api/`), an der Form (ein Objekt mit `scope` und dazu `run` oder `open`, überall unter `src/main/`) und außerhalb von `src/main/agent-api/` am Typ. Ein Handler flach in `src/main/agent-api/` fällt so auf, ohne eine Liste erlaubter Dateien.
  - **Weitere Wege am Tor vorbei:** Der Haupt-Teil einer Erweiterung mit `operations` geht nur in `mainPlugins`, und `mainPlugins(…)` nur an `switchMainPlugins`. Nach `handlerFor` fragt nur das Tor. Eine Zuweisung oder Variable unter `operations` ist ein Fund.
  - **Grenzen:** Hereingereichte Funktionen, ein Handler im Haupt-Teil selbst oder im Gerüst direkt in `src/main/ipc/plugins/` und ein Modul, dessen Pfad nicht als Text im Aufruf steht, bleiben unerkannt. Ein neues Gesicht (HTTP) liegt flach in `src/main/agent-api/` oder unter `src/main/adapters/`, sonst gilt es selbst als Handler.
  - **Stand:** eingemischt ist 43 von `pr-369/agenten-zugriff-43-liefern`, darin `stand-m2` (`15ce48d34`) und 33 (`df2f35648`). Auf diesem Stand findet die Regel nichts.
  - **Prüfung auf `a8d0d0387`** (danach änderten sich nur Tickets): Projekt `lint` (1344 Tests), `check:push -- --voll`, Typen aller Teile samt Oberfläche, `quality:change` gegen `stand-m2` und der Testbuild sind grün. Die Unit-Tests und Journeys zu diesem Stand stehen in [43](43-das-fenster-ruft-operationen-durch-das-tor-art-owner.md). Ein CI-Lauf steht aus.
