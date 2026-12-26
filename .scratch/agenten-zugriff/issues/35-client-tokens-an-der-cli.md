---
stage: build
---

# 35: Client-Tokens an der CLI erteilen, auflisten und widerrufen

**What to build:** `minimap token create`, `minimap token list` und `minimap token revoke` verwalten die benannten Client-Tokens ohne Fenster, auf demselben Bestand wie die Oberfläche; damit bekommt ein fremder Aufrufer von einem Kern ohne Fenster eine Antwort mit `ok: true`.

**Type:** task

**Blocked by:** 25, 32, 34

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 2 · Entscheidungen 13, 22, 24, 84, 85

**Anforderungen:** A4, A11, A23

Befehle außerhalb des Katalogs zweigen vor `parseCli` ab wie `ecs` (`src/main/app/minimap-cli.ts`); an der Tür sind `stop` und die Verwaltung der Tokens weitere Rahmen neben Aufruf und `list` (`src/shared/agent-api/door-frames.ts`, Stand Pull Request #351). Baut auf PR #351 auf (E12). Ersetzt für den Kern ohne Fenster die Regel aus [15](15-aufrufer-und-token-je-session.md), Kriterium 4 („nie still aus der CLI“); der ADR aus 31 hält das fest.

Zur Stufe (E22): Sie hängt nicht am Token, sondern an einer Erteilung im Register des Zugriffs mit Frist (`15m`, `1h`, bis zum Ende der App; `src/shared/agent-api/access.ts`), und das Register lebt nur, solange der Kern läuft. Eine dauerhaft am Token gespeicherte Stufe gibt es nicht. Den Namen des Befehls, der eine Stufe neu erteilt, legt der ADR aus 31 fest. Nicht Teil dieses Tickets: wie eine offene Anfrage (`access-pending`) ohne Fenster beantwortet wird (Plan, „Offen“).

## Abnahmekriterien

- [ ] `minimap token create --folder <Ordner> --name <Name>` gibt das Token genau einmal auf stdout aus. Der Kern speichert nur den Hash, im selben Bestand wie die Tokens aus dem Fenster; die Liste im Fenster zeigt das neue Token mit Name und Ordner. Ein Aufruf mit dem Token ergibt den Aufrufer `external` für diesen Ordner.
  - Prüfung: critical · Test: Token aus der CLI im Bestand des Fensters, Klartext nirgends gespeichert; von Hand: Liste im Fenster · manual
- [x] `minimap token list` zeigt Name, Ordner und das gekürzte Token, nie das ganze; `minimap token revoke` beendet ein Token, und ein Aufruf damit wird danach abgewiesen wie nach dem Widerruf im Fenster.
  - Prüfung: critical · Test: widerrufenes Token abgewiesen; Ausgaben ohne ganzes Token · manual
  - Beleg: test · tests/unit/main/app/serve-core.tokens.test.ts, tests/unit/main/agent-api/callers-client-tokens.test.ts, tests/e2e/eigenschaften/tokens-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-client-tokens.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Die drei Befehle verweigern mit einem geschlossenen Grund, bevor sie den Kern fragen, wenn stdin kein interaktives Terminal ist oder wenn in der Umgebung `MINIMAP_AGENT_TOKEN` liegt. Die Ausgabe darf umgeleitet sein: `$(minimap token create …)` geht (E24).
  - Prüfung: critical · Test der CLI mit und ohne Terminal und mit Token je Session; der Kern bekommt in beiden Fällen keine Frage · manual
  - Beleg: test · tests/unit/main/app/serve-core.tokens.test.ts, tests/unit/main/agent-api/callers-client-tokens.test.ts, tests/e2e/eigenschaften/tokens-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-client-tokens.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [ ] Die Verwaltung der Tokens geht nicht als Operation durch das Tor. Der Kern nimmt sie nur über die lokale Tür an, die nur der Benutzer des Systems erreicht, nie über stdio-MCP oder HTTP. Ticket und ADR behaupten nicht mehr: Die Prüfung auf Terminal und Token je Session läuft im Programm der CLI, der Kern kann sie nicht nachprüfen.
  - Prüfung: critical · Test: dieselbe Anfrage über HTTP und stdio-MCP abgewiesen; Review der Rechte an Pipe oder Socket je System · manual
- [x] `--level see` legt neben dem Token eine Erteilung der Stufe für den Ordner an, die bis zum Ende des Kerns gilt; die Vorgabe ist `see`. `--level control` weist die CLI mit einem geschlossenen Grund ab, und der Kern nimmt über diesen Weg keine Erteilung von `control` an (E85). Die Liste des Zugriffs im Fenster zeigt sie wie eine dort erteilte.
  - Prüfung: critical · Test: Operation über `see` abgewiesen, Operation in `see` erlaubt; `--level control` an CLI und Tür abgewiesen · manual
  - Beleg: test · tests/unit/main/app/serve-core.tokens.test.ts, tests/unit/main/agent-api/callers-client-tokens.test.ts, tests/e2e/eigenschaften/tokens-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-client-tokens.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Nach einem Neustart des Kerns gilt das Token weiter, die Erteilung nicht: Ein Aufruf antwortet mit dem Grund des Registers, und ein Befehl unter `minimap token` erteilt die Stufe am interaktiven Terminal neu, unter denselben Verweigerungen wie `create`.
  - Prüfung: critical · Test: Neustart, Aufruf abgewiesen, neu erteilt, Aufruf erlaubt · manual
  - Beleg: test · tests/unit/main/app/serve-core.tokens.test.ts, tests/unit/main/agent-api/callers-client-tokens.test.ts, tests/e2e/eigenschaften/tokens-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-client-tokens.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Der Befehl, der eine Stufe neu erteilt (`minimap token grant`), erfüllt eine offene Anfrage bis „Sehen“ (E270). Verlangt die Anfrage „Steuern“, ist schon mehr erlaubt oder steht der Zugriff auf „Aus“, ändert er nichts und nennt je Fall einen eigenen geschlossenen Grund (E262).
  - Prüfung: critical · Ein Test je Fall: offene Anfrage bis „Sehen“, offene Anfrage „Steuern“, schon mehr erlaubt, Zugriff „Aus“; in den drei letzten sind Register und Anfrage danach unverändert · manual
  - Beleg: test · tests/unit/main/app/serve-core.tokens.test.ts, tests/unit/main/agent-api/callers-client-tokens.test.ts, tests/e2e/eigenschaften/tokens-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-client-tokens.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Durchstich ohne Fenster: `minimap serve`, dann `minimap token create` mit Stufe `see`, dann `minimap core status --json` mit dem Token antwortet `ok: true`, ohne dass je ein Fenster offen war.
  - Prüfung: critical · E2E der ganzen Folge gegen ein eigenes Profil · manual
  - Beleg: test · tests/unit/main/app/serve-core.tokens.test.ts, tests/unit/main/agent-api/callers-client-tokens.test.ts, tests/e2e/eigenschaften/tokens-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-client-tokens.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3
- [x] Kein Token erscheint in Protokoll, Überwachung oder der Datei der Tür, nur gekürzt.
  - Prüfung: standard · Test der Ausgaben · manual
  - Beleg: test · tests/unit/main/app/serve-core.tokens.test.ts, tests/unit/main/agent-api/callers-client-tokens.test.ts, tests/e2e/eigenschaften/tokens-ohne-fenster.e2e.mjs; je Kriterium beurteilt im Review `m2-client-tokens.md`; CI-Läufe 51900092161 und 51900121887 grün · 546abeec3

## Comments

24. Dezember 2026: Nach der Prüfung des Rechtemodells (E84, E85) erteilt `token create` höchstens `see`. `control` ohne Fenster gibt nur die Rückfrage im Terminal von `minimap serve`; sie ist nicht Teil dieses Tickets und bekommt ein eigenes, wenn der Plan erneut geprüft ist (E64). Die Stufen sind ein Gurt, keine Sicherheitsgrenze: Ein Prozess im selben Benutzerkonto erreicht die Tür.

- 2026-12-25 (Entscheidung des Nutzers): E262: Der Befehl, der eine Stufe neu erteilt (`minimap token grant`, ADR `0059-kern-ohne-fenster-mit-lokaler-tuer`), ändert nichts und nennt den Grund, wenn schon mehr erlaubt ist, eine Anfrage offen ist oder der Zugriff auf „Aus“ steht.
- 2026-12-25 (Entscheidung des Nutzers): E270 ergänzt E262: Eine offene Anfrage bis „Sehen“ erfüllt `minimap token grant`. Verlangt sie „Steuern“, ändert der Befehl weiter nichts und nennt den Grund.
- 2026-12-25 (Umsetzung, Writer): Festgelegt beim Bau, wo Plan und ADR 0059 nichts sagen:
  - `revoke` und `grant` nehmen `--name`, bei gleichen Namen dazu `--folder`, oder `--client=<Kennung>` aus `list` (mit `=`, weil eine Kennung mit `-` beginnen kann). Passen mehrere, ändert der Befehl nichts, antwortet `ambiguous-name` und nennt die Kandidaten auf stderr. Gleiche Namen bei `create` bleiben erlaubt wie im Fenster. Das Token selbst nimmt kein Befehl an.
  - Ist der Server `minimap` aus, geht die Verwaltung trotzdem, mit einem Hinweis auf stderr (wie E260).
  - `grant` nach „Beenden“ oder „Ablehnen“ erteilt; dieselbe Stufe mit Frist wird bis zum Ende des Kerns verlängert.
  - Die Gründe von `grant`: `access-higher` (schon mehr erlaubt), `access-off` („Aus“ steht in den Einstellungen), `request-higher` (die offene Anfrage verlangt „Steuern“). Nicht `access-pending`: Das heißt an der CLI „Zugriff angefragt“.
  - Scheitert beim Widerruf das Schreiben, antwortet er `revoke-not-saved`: Das Token ist bis zum Neustart ungültig und gilt danach wieder.
  - `AGENT_API_VERSION` bleibt: Rahmen sind keine Operationen. Eine ältere laufende App antwortet auf sie `invalid-input`.
- 2026-12-25 (Art-Director, token-stufe-view, M2-16): `--level view` gibt es an der CLI nicht. E13 nennt `see` und `control`, E85 streicht `control`; `view` weisen CLI und Kern als `invalid-input` ab wie jede unbekannte Stufe. `grant` erfüllt damit jede offene Anfrage bis „Sehen“.
- 2026-12-25 (Bau, M2-10 bis M2-15): Ist die Datei der Tokens nicht lesbar, antworten alle vier Befehle `not-loaded`. Nach `revoke-not-saved` wiederholt `minimap token revoke --client=<Kennung>` das Speichern, und stderr nennt den Befehl. Kommt die Ausgabe von `create` nicht an, nennt stderr den Befehl, der das ungesehene Token widerruft. `list --json` gibt Format- und Bidi-Zeichen als Escape aus.
- 2026-12-26, Haken nach „frei“ des Reviews (`546abeec3`, CI-Läufe 51900092161 und 51900121887 grün, nur Linux). Offen: Kriterium 1, die Prüfung von Hand (Liste im Fenster) steht aus; Kriterium 4, das Review der Rechte an Pipe und Socket je System steht aus.
