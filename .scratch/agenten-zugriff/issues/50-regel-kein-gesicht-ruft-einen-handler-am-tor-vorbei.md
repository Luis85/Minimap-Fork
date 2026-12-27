---
stage: verify
---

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

- [x] Importiert ein Gesicht den Handler einer Operation direkt, scheitert die Prüfung und nennt Datei und Import.
  - Prüfung: standard · Regeltest unter `tests/lint/` mit einem guten und einem schlechten Fall · manual
  - Beleg: test · tests/lint/kein-gesicht-am-tor-vorbei.test.ts, tests/lint/kein-gesicht-am-tor-vorbei-abgrenzung.test.ts, docs/architecture.md; je Kriterium beurteilt im Review `m2-regel-am-tor.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Die benannte Ausnahme aus A3 (`serve`, `autopilot`, `stop`, `token …`, Rückfrage; dazu `/pair`, `/health` und die Handyseite von Remote Control, E206) steht als Liste in der Regel; ein neuer Eintrag braucht eine Entscheidung im Plan.
  - Prüfung: review · Liste in der Regel, Verweis auf A3 · manual
  - Beleg: test · tests/lint/kein-gesicht-am-tor-vorbei.test.ts, tests/lint/kein-gesicht-am-tor-vorbei-abgrenzung.test.ts, docs/architecture.md; je Kriterium beurteilt im Review `m2-regel-am-tor.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] `docs/architecture.md` nennt die Regel in der Tabelle „welches Werkzeug prüft welche Regel“.
  - Prüfung: standard · Zeile in der Tabelle · manual
  - Beleg: test · tests/lint/kein-gesicht-am-tor-vorbei.test.ts, tests/lint/kein-gesicht-am-tor-vorbei-abgrenzung.test.ts, docs/architecture.md; je Kriterium beurteilt im Review `m2-regel-am-tor.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3

## Comments

- 2026-12-25 (Umsetzung und Nacharbeit nach einer Prüfung, Branch `pr-369/agenten-zugriff-50-liefern`):
  - **Ort:** Die Regel mit Ausnahmen und Grenzen steht in `tests/lint/handler-importe.ts`, Lauf und Proben in `tests/lint/kein-gesicht-am-tor-vorbei.test.ts`.
  - **Woran sie einen Handler erkennt:** am Ort (`handlers.ts` und die Unterordner von `src/main/agent-api/`), an der Form (ein Objekt mit `scope` und dazu `run` oder `open`, überall unter `src/main/`) und außerhalb von `src/main/agent-api/` am Typ. Ein Handler flach in `src/main/agent-api/` fällt so auf, ohne eine Liste erlaubter Dateien.
  - **Weitere Wege am Tor vorbei:** Der Haupt-Teil einer Erweiterung mit `operations` geht nur in `mainPlugins`, und `mainPlugins(…)` nur an `switchMainPlugins`. Nach `handlerFor` fragt nur das Tor. Eine Zuweisung oder Variable unter `operations` ist ein Fund. Diese Sätze galten in dieser Fassung nicht lückenlos, siehe den nächsten Kommentar.
  - **Grenzen:** Hereingereichte Funktionen, ein Handler im Haupt-Teil selbst oder im Gerüst direkt in `src/main/ipc/plugins/` und ein Modul, dessen Pfad nicht als Text im Aufruf steht, bleiben unerkannt. Ein neues Gesicht (HTTP) liegt flach in `src/main/agent-api/` oder unter `src/main/adapters/`, sonst gilt es selbst als Handler.
  - **Stand:** eingemischt ist 43 von `pr-369/agenten-zugriff-43-liefern`, darin `stand-m2` (`15ce48d34`) und 33 (`df2f35648`). Auf diesem Stand findet die Regel nichts.
  - **Prüfung auf `a8d0d0387`** (danach änderten sich nur Tickets): Projekt `lint` (1344 Tests), `check:push -- --voll`, Typen aller Teile samt Oberfläche, `quality:change` gegen `stand-m2` und der Testbuild sind grün. Die Unit-Tests und Journeys zu diesem Stand stehen in [43](43-das-fenster-ruft-operationen-durch-das-tor-art-owner.md). Ein CI-Lauf steht aus.
- 2026-12-25 (Nacharbeit nach der Gegenprüfung, Branch `pr-369/agenten-zugriff-50-dicht`): Die Gegenprüfung fand Schreibweisen, die die Regel still durchließ. Jede davon hat jetzt eine Probe, die mit der alten Regel rot ist. Dicht war die Regel damit nicht, siehe den nächsten Kommentar.
  - **Haupt-Teile:** Aus einem Haupt-Teil mit Handlern und aus der Liste `src/main/ipc/plugins/index.ts` gilt jeder Wert als Handler, gleich unter welchem Namen (vorher nur der erste Name). Ihre eigene Datei darf den Haupt-Teil und `mainPlugins` nur exportieren. `src/main/agent-api/index.ts` reicht nur Handler des Kerns weiter.
  - **Weg an die erlaubte Stelle:** Unter `operations`, `handlers` und in `mainPlugins` nennt die Regel nicht mehr Verbotenes, sondern das Erlaubte: Der Wert wird gerufen, in ein Objekt gelegt oder zurückgegeben. Schleife, Vorgabe, Zuweisung und Argument einer anderen Funktion sind damit Funde.
  - **Verdeckte Namen:** `createAgentApiGate`, `defineMainPlugin`, `switchMainPlugins` und `inPluginOrder` zählen nur aus ihrem Modul.
  - **`handlerFor`:** In `gate.ts` und `contributed-operations.ts` ist ein Export daneben, eine Zuweisung und eine Nennung im Rückgabeobjekt des Tors ein Fund.
  - **Schreibweisen:** `satisfies`, `as`, Klammern und Schlüssel in Anführungszeichen erkennt die Regel jetzt richtig (vorher teils still, teils fälschlich rot), dazu `.mjs`, `.cjs`, `module.require('…')` und einen Pfad in Klammern.
  - **Grenzen, die bleiben** (die Liste war nicht vollständig, siehe den nächsten Kommentar): ein Handler, den die Datei selbst ruft, die ihn anlegt; was das Gerüst und `inPluginOrder` mit den Haupt-Teilen tun; in `gate.ts` und `contributed-operations.ts` ein Handler, der über einen Zwischenschritt, als Argument oder ohne den Namen `handlerFor` herauskommt; Pfade und Namen, die nicht als Text dastehen. Das gilt zusätzlich zu den Grenzen oben.
  - **Strenger als nötig:** Ein harmloser Wert neben einem Haupt-Teil mit Handlern ist auch ein Fund und gehört in eine Datei daneben; ebenso ein Handler unter `operations`, den eine Hüllfunktion oder `* as` liefert.
  - **Prüfung auf `2c032eae4`** (danach änderte sich nur dieses Ticket): Auf dem echten Baum bleibt die Regel ohne Fund und ohne neue Ausnahme. Projekt `lint` (1379 Tests), `check:push -- --voll`, Typen aller Teile samt Oberfläche und `quality:change` gegen `stand-m2` sind grün. Ein CI-Lauf steht aus.
- 2026-12-25 (Abschluss nach der zweiten Gegenprüfung, Branch `pr-369/agenten-zugriff-50-fertig`): Der Maßstab ist jetzt festgehalten: Die Regel schützt vor Versehen und vor dem naheliegenden Umweg, nicht vor Absicht. Sie ist nicht lückenlos und soll dafür nicht weiter wachsen.
  - **Geschlossen:** Eine Handler-Datei des Kerns holt nur noch Handler des Kerns. `createAgentApiGate` holt nur der Zusammenbau (`src/main/app/agent-api-parts.ts`); im heutigen Code tut das sonst keine Datei. In `gate.ts` zählt jedes `return` der Fabrik, auch in `if` und `try`. `handlerFor` darf in `gate.ts` und `contributed-operations.ts` nur noch in der Fabrik stehen; das ersetzt die Suche nach Exporten und zweiten Namen.
  - **Proben:** weitere in `tests/lint/kein-gesicht-am-tor-vorbei-abgrenzung.test.ts`, der gemeinsame Baum in `tests/lint/handler-importe.testutil.ts`.
  - **Nicht mehr fälschlich rot:** `needsHolder` um den Handler einer Erweiterung, Handler einer Erweiterung in mehreren Dateien, ein Objekt wie `{ scope: 'project', open: true }` und ein Typ, der `handlerFor` nennt.
  - **Bekannte Lücken, die bleiben:** der Rumpf eines Handlers in einer eigenen Datei ohne Form und Typ (die wahrscheinlichste aus Versehen); eine Handler-Datei, die einen Handler ihres Bereichs selbst ruft; ein zweites Tor im Zusammenbau; eine Hülle um `ContributedOperations`, die `offer.handlers` mitliest; `handlerFor` über einen Rest (`...rest`) und `Object.values`; ein Pfad mit `//` oder mit Auswahl (`import(a ? '…' : '…')`); ein Haupt-Teil, der erst nach `let` oder als Klassenfeld entsteht; `mainPlugins(…)` in einem anderen Argument von `switchMainPlugins`.
  - **Strenger als nötig, bleibt so:**
    - Git-Erweiterung: Sobald `src/main/ipc/plugins/git/index.ts` den Namen `operations` nennt, ist der heute nötige Import von `bindGit` in `git-assembly.ts` ein Fund. Bekommt sie Operationen, passt der Weg über `gitMain` nicht in die Regel; das ist dann zu entscheiden.
    - `await import('../../agent-api')` gilt als alle Namen, auch wenn die Datei keinen Handler nimmt.
    - Jede Funktion namens `handlerFor` unter `src/` ist ein Fund, auch ohne Bezug zur Agenten-API.
    - `scope` neben `open` oder `run` gilt als Handler, wenn die Werte nicht als Text, Zahl, `true` oder `false` dastehen (auch `open: null` oder `open: n > 0`). Das Tor selbst (`gate.ts`) zählt nie dazu, es hat eigene Prüfungen.
    - Eine Hülle zählt nur dann nicht als Handler-Datei, wenn sie direkt in `src/main/agent-api/` liegt und die Felder zerlegt hereinbekommt (`({ scope, run }) => …`). Ob sie sie auch benutzt, prüft die Regel nicht.
    - Unter `operations` sind `function () { … }`, `switch`, `try` und `await` Funde. Ebenso ein Feld in einem Interface, das wie der Import heißt, `createAgentApiGate` als Pfeilfunktion und ein Haupt-Teil, den eine Fabrik über eine Variable zurückgibt.
  - **Prüfung auf `28adb5c32`** (danach änderte sich nur dieses Ticket): Auf dem echten Baum findet die Regel nichts, ohne neue Ausnahme. Projekt `lint`, `check:push -- --voll`, Typen aller Teile samt Oberfläche und `quality:change` gegen `stand-m2` sind grün. Ein CI-Lauf steht aus.
  - **Nach dem letzten Gegenlesen:** Das Tor (`gate.ts`) gilt nie als Handler-Datei; vorher hätten `scope` und `open` am Aufruf von `openStream` sieben falsche Funde ergeben. Das Rezept für Operationen nennt die Unterordner von `src/main/agent-api/` als Ort nur für Handler. Gemischt mit agenten-zugriff/43 und `pr-369/stand-m2` (44192f946). Weitere Umwege werden nicht mehr gesucht: Die Regel schützt vor Versehen, nicht vor Absicht.
- 2026-12-26, Haken nach „frei“ des Reviews (`546abeec3`, CI-Läufe 51900092161 und 51900121887 grün, nur Linux). Alle Kriterien belegt.
