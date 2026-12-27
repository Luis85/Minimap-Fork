---
stage: verify
---

# 41: MCP zeigt eine Auswahl und zwei feste Werkzeuge

**What to build:** Der Server `minimap` nennt als Werkzeuge nur die Operationen mit dem Merkmal, dazu zwei feste Werkzeuge: Katalog durchsuchen und Operation aufrufen.

**Type:** task

**Blocked by:** 40, 39, 24, 27

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 1 · Entscheidungen 104

**Anforderungen:** A5, A26

Baut auf Pull Request #351 (gemergt) auf: `tools/list` je Aufrufer aus `gate.available` (agenten-zugriff/24; am Endpunkt `src/main/agent-api/mcp-server.ts`, über stdio `src/main/adapters/agent-api-stdio/serve.ts` mit der Liste der Tür) und die Namen der Werkzeuge für die Anbieter (agenten-zugriff/27; `session-tools.ts`). Die Auswahl gehört in `agentApiTools` (`src/shared/agent-api/mcp-face.ts`), das beide Wege nutzen, nicht in `gate.available`: Sonst verliert die Hilfe der CLI die Operationen ohne Merkmal. Der stdio-Server liest `longestWaitMs` aus dem Werkzeugnamen (`operationOfTool` in `serve.ts`); für „Operation aufrufen“ nimmt er es aus der gerufenen Kennung.

Pull Request #351 ist seit dem 25. Dezember 2026 in `main` (E109, E143).

## Abnahmekriterien

- [x] `tools/list` nennt von den Operationen, die der Aufrufer sieht (`gate.available`), die mit dem Merkmal, dazu die zwei festen Werkzeuge, sonst nichts; am Endpunkt und über stdio dieselbe Liste. Der Rahmen `list` der Tür und die Hilfe der CLI nennen weiter jede sichtbare Operation.
  - Prüfung: standard · Test gegen einen Katalog mit Operationen mit und ohne Merkmal, je Aufrufer (eigener Lauf, `external`), am Endpunkt und über stdio · manual
  - Beleg: test · tests/unit/main/agent-api/mcp-server.test.ts, tests/unit/main/app/fixed-tools.test.ts, tests/unit/main/app/call-operation-parity.test.ts; je Kriterium beurteilt im Review `mcp-auswahl.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Das Werkzeug „Operation aufrufen“ ruft jede Operation, für die die Stufe des Aufrufers reicht, durch dasselbe Tor; die Eingabe wird gegen das Schema geprüft, und die Gründe sind dieselben wie beim direkten Aufruf. Eine Operation mit `callers: 'own-runs'` bekommt ein anderer Aufrufer auch auf diesem Weg nicht (`no-access`). Wartet die gerufene Operation (`longestWaitMs`), wartet der stdio-Server so lange wie beim direkten Werkzeug.
  - Prüfung: critical · Test: Aufruf ohne Stufe und mit ungültiger Eingabe antwortet wie die CLI; Test: `own-runs` über das feste Werkzeug; Test über stdio mit einer wartenden Operation · manual
  - Beleg: test · tests/unit/main/agent-api/mcp-server.test.ts, tests/unit/main/app/fixed-tools.test.ts, tests/unit/main/app/call-operation-parity.test.ts; je Kriterium beurteilt im Review `mcp-auswahl.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Das Werkzeug „Katalog durchsuchen“ liefert zu einem Wort die passenden Operationen mit Kennung, Beschreibung und Schema. Es durchsucht, was der Aufrufer sieht (`gate.available`), und legt keine Anfrage auf Zugriff an.
  - Prüfung: standard · Test mit drei Operationen · manual
  - Beleg: test · tests/unit/main/agent-api/mcp-server.test.ts, tests/unit/main/app/fixed-tools.test.ts, tests/unit/main/app/call-operation-parity.test.ts; je Kriterium beurteilt im Review `mcp-auswahl.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Tragen mehr als 40 Operationen das Merkmal, scheitert ein Test (A26). Stand nach Pull Request #351: 16 Operationen (drei `view.*`, 13 `interactions.*`).
  - Prüfung: review · Test zählt die Einträge des ausgelieferten Katalogs · manual
  - Beleg: test · tests/unit/main/agent-api/mcp-server.test.ts, tests/unit/main/app/fixed-tools.test.ts, tests/unit/main/app/call-operation-parity.test.ts; je Kriterium beurteilt im Review `mcp-auswahl.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] `isOperationTool` und `isSessionServerTool` (`src/shared/agent-api/session-tools.ts`) kennen die zwei festen Werkzeuge; heute kennen sie nur die Werkzeugnamen der Operationen des Katalogs. Sonst zählt Codex den Server als fehlend (`threadServer` verlangt, dass jedes gemeldete Werkzeug eines der Agenten-API ist), und Claude nativ erkennt sie nicht als eigene Werkzeuge.
  - Prüfung: review · Unit-Test von `threadServer` (`src/main/adapters/codex/thread-server.ts`) und `isSessionServerTool` mit den zwei Namen · manual
  - Beleg: test · tests/unit/main/agent-api/mcp-server.test.ts, tests/unit/main/app/fixed-tools.test.ts, tests/unit/main/app/call-operation-parity.test.ts; je Kriterium beurteilt im Review `mcp-auswahl.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3

## Comments

- 2026-12-25 (ABGLEICH-8): Die Zahl im vierten Kriterium („16 Operationen“) ist überholt: Seit dem Schreiben kamen `open.*`, `go.back`, `view.highlight`, `autopilots.*` und `ecs.*` dazu, `core.status` folgt mit 34. Es gilt, was der Test am ausgelieferten Katalog (`src/shared/agent-api/catalog.ts`) zählt, und die Grenze von 40 mit dem Merkmal bleibt.
- 2026-12-25 (Art-Director, MCP41-SUCHE): `search-catalog` weicht von `catalog.list` ab: Es antwortet auch einem Aufrufer ohne Stufe oder mit widerrufenem Token, ohne beim Nutzer anzufragen; `catalog.list` sagt ihm `no-access`. Kriterium 3 trägt das. Sichtbar werden nur feste Texte der App; ein Test hält fest, dass weder Zustand noch Nutzerdaten in der Antwort stehen (`tests/unit/main/agent-api/search-catalog.test.ts`).
- 2026-12-25 (Art-Director, MCP41-CODEX): Eine Codex-Session im Terminal bekommt für `call-operation` keine Freigabe von Minimap; es bleibt bei der Rückfrage von Codex. Der Nutzer kann das ändern. Grenze, vermutet und nicht gemessen: Ist Codex so eingestellt, dass es nie fragt, lehnt es den Aufruf ab.
- 2026-12-25 (Art-Director, MCP41-GRENZE): Die Grenze von 40 zählt nur Operationen mit dem Merkmal, nicht die zwei festen Werkzeuge.
- 2026-12-25 (MCP41-4, geänderte Erwartungen aus 7caa19813): Vier bestehende Tests erwarten in `tools/list` jetzt zusätzlich die zwei festen Werkzeuge am Ende, getragen von Kriterium 1: `mcp-server.test.ts` und `tools-offered.test.ts` unter `tests/unit/main/agent-api/`, `contributed-operations.test.ts` und `agent-api-parts.test.ts` unter `tests/unit/main/app/`. `agent-api/view/view-face.test.ts` prüft nur die Werkzeuge der Ansicht und lässt die zwei festen vor dem Vergleich weg. An den Werkzeugen der Operationen ändert sich dort keine Erwartung.
- 2026-12-26, Haken nach „frei“ des Reviews (`546abeec3`, CI-Läufe 51900092161 und 51900121887 grün, nur Linux). Alle Kriterien belegt.
