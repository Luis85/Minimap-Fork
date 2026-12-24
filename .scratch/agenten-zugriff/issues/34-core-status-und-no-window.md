# 34: Operation `core.status` und der Grund `no-window`

**What to build:** Der Katalog bekommt `core.status`, die erste Operation, die ohne Fenster eine Antwort mit `ok: true` gibt, und die `view.*`-Operationen antworten ohne Fenster mit dem geschlossenen Grund `no-window`.

**Type:** task

**Blocked by:** 24, 32

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen 11, 19

**Anforderungen:** A1, A3, A5

Baut auf PR #351 auf (E12). Rezept: `docs/howto/neue-operation-der-agenten-api.md`. Den Weg zu einem Token ohne Fenster bringt 35; hier erteilt der Test den Zugriff im Register. Zu E19: Bei `view.windows` wäre ohne Fenster auch eine leere Liste denkbar; entschieden ist `no-window` für alle drei.

## Abnahmekriterien

- [ ] `core.status` steht im Katalog als Operation des Kerns mit Stufe `see` und Wirkung „lesen“. Ihr Ausgabeschema nennt Version der App, Version der API, ob ein Fenster offen ist, und die Stufe des Aufrufers. `tools/list` des Servers `minimap` und `minimap core status --help` zeigen sie, abgeleitet aus dem Katalog.
  - Prüfung: standard · Unit-Test des Katalogs, des MCP-Gesichts und des CLI-Gesichts · manual
- [ ] Gegen einen Kern ohne Fenster antwortet `minimap core status --json` einem Aufrufer mit Client-Token und erteiltem Zugriff `see` mit `{ apiVersion, ok: true, result }` und „kein Fenster“; nach dem Öffnen eines Fensters nennt dieselbe Abfrage das Fenster.
  - Prüfung: standard · Test über die Tür gegen den Kern ohne Fenster, Zugriff im Register des Tests erteilt · manual
- [ ] Dieselbe Operation gibt über stdio-MCP, HTTP-MCP und die CLI dieselbe Antwort aus demselben Handler hinter demselben Tor.
  - Prüfung: standard · Test über alle drei Wege mit einem Aufrufer · manual
- [ ] Ohne Token antwortet `core.status` mit `no-caller`, mit Token ohne Zugriff mit dem Grund des Registers; der Handler läuft in beiden Fällen nicht.
  - Prüfung: review · Test: Handler nicht aufgerufen, Gründe wie bei `view.*` · manual
- [ ] `view.windows`, `view.show` und `view.capture` antworten ohne Fenster mit `no-window`, einem neuen Grund der geschlossenen Menge mit Klasse, Exitcode und Wort in beiden Sprachen, nie mit `operation-failed` und nie mit einem Wurf.
  - Prüfung: standard · Test je Operation gegen den Kern ohne Fenster; Unit-Test der Worttabelle · manual
- [ ] `docs/howto/neue-operation-der-agenten-api.md` oder die Übersicht der Operationen nennt `core.status` und `no-window`.
  - Prüfung: standard · Inhalt mit dem Katalog verglichen · manual

## Comments
