---
stage: verify
---

# 43: Das Fenster ruft Operationen durch das Tor (Art `owner`)

**What to build:** `Caller` bekommt die Art `owner` für die Verbindung eines Fensters; eine Route des Fensters ruft eine Operation des Katalogs, und das Tor behandelt den Aufruf wie jeden anderen, nur ohne Prüfung im Register der Zugriffe.

**Type:** task

**Blocked by:** 24, 25, 26, 38

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 84, 86, 107, 145, 268

**Anforderungen:** A3, A11, A26

Stand nach Pull Request #351: `src/shared/agent-api/caller.ts` kennt `minimap-agent` (mit `run?: CallerRun` für einen Lauf, den Minimap führt) und `external`, je mit einer Umgebung; `holderOf` und `AccessHolder` dort kennen nur Agent und Client. Das Tor bekommt den Aufrufer als `RecognizedCaller`, bei einem Token je Session mit dessen Halt (`src/main/agent-api/token-hold.ts`); `owner` hat kein Token und keinen Halt. Das Register fragt `src/main/agent-api/gate.ts` an drei Stellen (`access.check`), und `open` dort lässt Operationen nur für eigene Läufe allein für einen `minimap-agent` mit Lauf zu. Geteilte Dateien: `gate.ts` mit 38 (läuft vorher) und 44 (läuft danach); `caller.ts` ändern danach auch 48 und 49.

**Wartet auf:** Pull Request #351 in `main` (E109, E143)

## Abnahmekriterien

- [x] Nur der IPC-Weg eines Fensters erzeugt einen Aufrufer der Art `owner`, gebunden an die Umgebung des Fensters. Über Tür, CLI oder MCP kann kein Aufrufer `owner` sein. `owner` hat keinen Halter im Register (`AccessHolder` kennt nur Agent und Client): Das Tor fragt das Register für ihn nicht, und für ihn entsteht nie eine Anfrage.
  - Prüfung: critical · Test: ein Aufruf über die Tür mit jedem denkbaren Token ergibt nie `owner`; Test: Aufruf als `owner`, das Register wird nicht gefragt · manual
  - Beleg: test · tests/unit/main/agent-api/owner-refusals.test.ts, tests/unit/main/agent-api/gate-cost.test.ts, tests/unit/main/app/window-operations.test.ts, tests/unit/main/ipc/routes/operation-streams.test.ts, tests/lint/besitzer-nur-aus-dem-fenster.test.ts; je Kriterium beurteilt im Review `m2-fenster-am-tor.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Das Fenster ruft eine bestehende Operation (etwa `view.show`) über einen Eintrag seines Vertrags, der auf den Katalog zeigt; der Handler ist derselbe wie für die CLI.
  - Prüfung: standard · Test: ein Handler, zwei Wege, gleiche Antwort · manual
  - Beleg: test · tests/unit/main/agent-api/owner-refusals.test.ts, tests/unit/main/agent-api/gate-cost.test.ts, tests/unit/main/app/window-operations.test.ts, tests/unit/main/ipc/routes/operation-streams.test.ts, tests/lint/besitzer-nur-aus-dem-fenster.test.ts; je Kriterium beurteilt im Review `m2-fenster-am-tor.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Der Renderer-Teil einer Erweiterung, der der Nutzer vertraut hat, gilt als `owner` (E86); der einer nicht vertrauten erreicht den Eintrag nicht.
  - Prüfung: review · Test mit einer vertrauten und einer nicht vertrauten Erweiterung · manual
  - Beleg: test · tests/unit/main/agent-api/owner-refusals.test.ts, tests/unit/main/agent-api/gate-cost.test.ts, tests/unit/main/app/window-operations.test.ts, tests/unit/main/ipc/routes/operation-streams.test.ts, tests/lint/besitzer-nur-aus-dem-fenster.test.ts; je Kriterium beurteilt im Review `m2-fenster-am-tor.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Der Aufschlag des Tors liegt im Median bei höchstens 5 ms je Aufruf (A26).
  - Prüfung: review · Messung im Test, Wert im Kommentar des Tickets · manual
  - Beleg: test · tests/unit/main/agent-api/owner-refusals.test.ts, tests/unit/main/agent-api/gate-cost.test.ts, tests/unit/main/app/window-operations.test.ts, tests/unit/main/ipc/routes/operation-streams.test.ts, tests/lint/besitzer-nur-aus-dem-fenster.test.ts; je Kriterium beurteilt im Review `m2-fenster-am-tor.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Eine Operation mit `callers: 'own-runs'` (nach Pull Request #351 die 13 `interactions.*`) ruft `owner` nicht: Das Tor antwortet `no-access`, und `gate.available` nennt sie ihm nicht (E145).
  - Prüfung: critical · Test: `owner` ruft `interactions.create` und fragt die Liste · manual
  - Beleg: test · tests/unit/main/agent-api/owner-refusals.test.ts, tests/unit/main/agent-api/gate-cost.test.ts, tests/unit/main/app/window-operations.test.ts, tests/unit/main/ipc/routes/operation-streams.test.ts, tests/lint/besitzer-nur-aus-dem-fenster.test.ts; je Kriterium beurteilt im Review `m2-fenster-am-tor.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Das Fenster abonniert einen Strom des Katalogs über dasselbe Tor (`gate.subscribe`, 38) und bekommt Momentaufnahme und Änderungen in Folge; endet die Verbindung des Fensters, endet das Abonnement, und der Kern hält keinen Abonnenten mehr.
  - Prüfung: standard · Test mit einem Strom aus `tests/fakes/`: Zahl der Abonnenten ist nach dem Schließen und nach dem Neuladen des Fensters 0 · manual
  - Beleg: test · tests/unit/main/agent-api/owner-refusals.test.ts, tests/unit/main/agent-api/gate-cost.test.ts, tests/unit/main/app/window-operations.test.ts, tests/unit/main/ipc/routes/operation-streams.test.ts, tests/lint/besitzer-nur-aus-dem-fenster.test.ts; je Kriterium beurteilt im Review `m2-fenster-am-tor.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Ruft `owner` eine der acht Operationen, mit denen ein Agent dem Menschen etwas vorschlägt oder zeigt (`open.view`, `open.file`, `open.session`, `open.ticket`, `go.back`, `view.highlight`, `autopilots.propose`, `autopilots.withdraw`), weist das Tor den Aufruf mit einem geschlossenen Grund ab, bevor ein Handler läuft; es entsteht weder Vorschlag noch Rückfrage (E268). `autopilots.list` bleibt für `owner` offen. Die Liste ist geschlossen: Eine neue Operation kommt nur mit einer Entscheidung dazu.
  - Prüfung: critical · Test je Operation: `owner` bekommt den Grund, der Handler läuft nicht; Test: `autopilots.list` antwortet `owner`; Test: Ein Agent mit der nötigen Stufe ruft die acht wie vorher; Test, der die Liste festhält · manual
  - Beleg: test · tests/unit/main/agent-api/owner-refusals.test.ts, tests/unit/main/agent-api/gate-cost.test.ts, tests/unit/main/app/window-operations.test.ts, tests/unit/main/ipc/routes/operation-streams.test.ts, tests/lint/besitzer-nur-aus-dem-fenster.test.ts; je Kriterium beurteilt im Review `m2-fenster-am-tor.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3

## Comments

- 2026-12-25 (Entscheidung des Art-Directors): Zum Umfang gehört auch der Weg eines Stroms über das Fenster (38, „What to build“): Es abonniert über dasselbe Tor (`gate.subscribe`), und mit der Verbindung des Fensters endet das Abonnement.
- 2026-12-25 (Prüfung der Einordnung von #79, PLAN79-5): E268 stand im Plan, aber nicht hier. Das letzte Kriterium trägt es nach; die übrigen bleiben unverändert.
- 2026-12-25 (E278): Ist [65](65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md) schon gebaut, lässt dieses Ticket `owner` durch die Regel zu Minimaps Datenordner; sonst tut es 65.
- 2026-12-25 (Umsetzung, Branch `pr-369/agenten-zugriff-43-liefern`):
  - **Messwert (Kriterium 4, A26), gemessen auf `95d1fa043`:** Aufschlag des Tors für `view.show` aus dem Fenster in drei Läufen mit je 1000 Aufrufen: Median 0,004 bis 0,005 ms, p95 0,016 bis 0,020 ms. Rechner: Intel Xeon 2,30 GHz, 4 Kerne, 15 GB, Linux, Node 24.24, mit anderen Läufen geteilt. Grenze: 5 ms im Median (`tests/unit/main/agent-api/gate-cost.test.ts`).
  - **Ablehnung nach E268:** `open.*`, `go.back`, `view.highlight`, `autopilots.propose` und `autopilots.withdraw` antworten dem Fenster `no-access`, nach der Prüfung der Eingabe und vor Ziel und Zugriff. `autopilots.list` ist offen: Es nennt alle Vorschläge der Umgebung des Fensters, keinen aus einer anderen, und keiner ist `own`.
  - **`core.status`** nennt dem Fenster die Stufe `control`, denn der Nutzer hat jede Stufe. Schema und Fassung der API bleiben gleich.
  - **`view.show`** ohne genanntes Fenster meint das zuletzt fokussierte Fenster der Umgebung, nicht das rufende. Wer das eigene meint, nennt es.
  - **Umgebungen** vergleicht das Tor für das Fenster genau, ohne Gleichsetzung von Groß- und Kleinschreibung. Ein Irrtum führt nur zu `outside-scope`, nie zu einem Zugriff.
  - **Startseite:** Ein Fenster ohne Umgebung bekommt `no-environment`, bevor das Tor gefragt wird (bis 48).
  - **Ströme:** höchstens 32 je Fenster, der nächste ist `too-many-streams`. Die Eingabe eines Abonnements trägt höchstens 100 000 Zeichen JSON, die Kennung der Operation 128 Zeichen. Eine längere, zyklische oder nicht serialisierbare Eingabe weist der Router ab und protokolliert es. Endet ein Strom zwischen Abholen und Senden, geht nur noch sein letztes Element hinaus (STROM-5).
  - **Grenzen zu Kriterium 3:** Belegt ist es für Erweiterungen aus dem Ordner einer Umgebung: Ohne Vertrauen lädt ihr Bündel nicht, auch nicht auf direkte Nachfrage, und ruft nichts (Journey `erweiterungen-vertrauen`). Erweiterungen aus den Nutzerdaten und aus dem Entwicklungsordner starten ohne Vertrauensfrage und zählen damit als `owner`. Nimmt der Nutzer das Vertrauen zurück, kann schon geladener Code im Fenster weiter rufen; das schließt erst erweiterungen/96.
  - **Der Blick im Composer (Schritt 6)** geht durch das Tor: Der Verweis „Bild“ ruft `view.capture` als `owner` für das Fenster, aus dem die Nachricht kommt, nicht für das zuletzt fokussierte (`windowGlance` in `src/main/ipc/routes/agent-operations.ts`). „Seite mitsenden“ zählt dabei wie bisher nicht. `ownWindowGlance` und der Weg am Tor vorbei sind weg, die Sperre für 50 also auch. Der Aufruf endet nicht mit der Seite, denn der Auftrag gehört der Session. Von Hand in der App mit dem Ersatz für Ollama belegt (Bildfähigkeit dafür nur in der Probe eingeschaltet, nicht committet): Beim Anbieter kommt ein PNG des Fensters mit 1024 × 684 an.
  - **Keine Anfrage bei `asksForAccess: false`:** Alle drei Stellen im Tor sind jetzt mit dem echten Register geprüft, für Aufruf und Strom: Ziel in der eigenen Umgebung, fehlendes oder fremdes Ziel, Operation einer Kern-Erweiterung. Das Rezept `docs/howto/neue-operation-der-agenten-api.md` nennt `needsHolder` und verlangt für eine neue Operation nur für Agenten eine Entscheidung im Plan.
  - **Offen:** Neuladen und Absturz des Fensters bei laufendem Strom sind nur mit nachgebauten Seitenereignissen belegt. `gate.available` nennt dem Fenster weiter die Operationen, die es nach E268 ablehnt; heute fragt kein Fenster diese Liste (44).
  - **Stand:** eingemischt sind `stand-m2` (`15ce48d34`) und 33 (`df2f35648`). Der einzige Konflikt lag im Ticket 33, dort gilt dessen Fassung.
  - **Prüfung auf `a8d0d0387`** (dieser Branch bei `174399c00` und 50 darüber; danach änderten sich nur Tickets): `check:push -- --voll`, Typen aller Teile samt Oberfläche, Projekt `lint` (1344 Tests), `quality:change` gegen `stand-m2` und der Testbuild sind grün. Von den berührten Unit-Tests sind 30536 bestanden und 51 rot, in 15 Dateien, fast alle mit echtem Git oder mit Dateirechten; dieselben 51 sind auf `15ce48d34` rot.
  - **Journeys auf demselben Stand:** `kern-ohne-fenster` ist mit allen 26 Fällen grün, als root nur mit `--no-sandbox` (lokaler Umschlag, nicht committet). Ebenso grün sind `sessions-ohne-fenster`, `mcp-extensions-ueber-http`, `erweiterungen-vertrauen`, `sich-vom-agenten-etwas-zeigen-lassen`, `ansicht-an-einen-fremden-agenten-geben` und `vorschlag-einschalten`. Von `eigene-komponente-beantworten` ist ein Fall rot (der Agent sieht keine Werkzeuge von `minimap`), auf `15ce48d34` mit demselben Fehler. `mit-ollama-arbeiten` lief hier nicht; auf `4e4fe11bd` war es rot, auf dem `stand-m2` von damals ebenso. Ein CI-Lauf steht aus.
- 2026-12-25 (Nacharbeit nach zwei Prüfungen):
  - **Seit dem Stand m2 `a676482a2`:** In `src/main/app/minimap-cli.ts` zweigen `minimap serve` und `minimap stop` (`ownCommand`) vor den `CliSurroundings` ab; Hilfe und Ausführung laufen wie dort umgebaut.
  - **Das echte Tor im Zusammenbau:** `tests/unit/main/app/compose-routen.test.ts` ruft `view.show` über `compose` bei ausgeschaltetem `mcpServerMinimap`. Derselbe Wert (`agentGate`) geht an den Verweis „Bild“; den Weg dorthin prüft `native-glance.test.ts`. Geprüft ist auch der Grund `capture-failed` bei einer Antwort ohne Bild.
  - **Grenze:** Liegt die Umgebung in einem Pfad mit mehr als 1024 Zeichen, scheitert der Blick im Composer (`unavailable`); vor Schritt 6 gab es ein Bild. Das Tor prüft den ganzen Wert der Operation, und `viewSnapshotSchema` begrenzt den Pfad. `view.show` und `view.capture` hatten diese Grenze schon.
  - **Ablehnung mit Ticket:** `show-handlers.test.ts` prüft `open.view` und `view.highlight` für das Fenster jetzt auch mit einem Ticket als Ziel; beide antworten `no-access`.
- 2026-12-25 (zweites Review auf `bc465a0e9`):
  - **M2-50 behoben:** `tests/unit/main/agent-api/owner-refusals.test.ts` hält wörtlich fest, was das Tor dem Fenster verwehrt: vom Kern genau die acht Operationen aus E268, von den Kern-Erweiterungen genau die 13 `interactions.*`. Jede Operation des Kerns wird mit einer gültigen Eingabe gerufen; eine neue ohne Eingabe in der Liste macht den Test rot.
  - **M2-51 behoben:** Aufrufer und verlangte Stufe stehen in der Frage an das Register nach dem Ziel des Handlers, der sie darum nicht überschreiben kann (Fall in `gate.test.ts`).
  - **Offen, vor dem ersten echten Strom (M2-52):** Hängt `scope` eines Strom-Handlers, gibt Abbestellen seinen Platz nicht frei; nach 32 heißt es `too-many-streams` bis zum Neuladen. Wirft `send`, bleibt eine unbehandelte Ablehnung.
  - **Offen, klein (M2-53):** `whileOpen` gibt es schon in `src/main/page/connection-scope.ts`; `WindowGlance` trägt `reason: string` statt der geschlossenen Menge; die Grenze von 100 000 Zeichen misst `ArrayBuffer` und `Map` nicht; es fehlen die Zeile in der Regeltabelle von `docs/architecture.md`, `subscription` in `src/shared/contract/CLAUDE.md` und ein Fall `open.session` in `CALLS` von `show-handlers.test.ts`.
- 2026-12-25, `pr-369/stand-m2` mit workflow-board/67 gemischt (M2-57): Die Handler des Kerns verlangen jetzt den Teil `board`; vier Tests geben ihn mit. `owner-refusals.test.ts` fragt auch `board.show`, `board.create-ticket` und `board.move-ticket`. Das Fenster darf sie rufen, die Liste der acht aus E268 bleibt gleich.
- 2026-12-26, Haken nach „frei“ des Reviews (`546abeec3`, CI-Läufe 51900092161 und 51900121887 grün, nur Linux). Alle Kriterien belegt.
