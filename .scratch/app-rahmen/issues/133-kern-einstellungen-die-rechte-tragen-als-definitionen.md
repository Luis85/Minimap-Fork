# 133: Kern-Einstellungen, die Rechte tragen, als Definitionen

**What to build:** Die neun Schlüssel aus `settings.json`, die Rechte tragen, werden Definitionen mit Merkmal und strengstem Wert; die drei je Ordner ziehen ins Profil je Ordner.

**Type:** task

**Blocked by:** 120, 119, 123

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 88, 132, 133, 134, 135

**Anforderungen:** A14, A23, A28

Zeilen der Einordnung (9 von 67): `markdownImageAccess`, `pluginSwitches`, `mcpEndpointAutoStart`, `mcpServerExtensions`, `mcpServerInbox`, `mcpServerMinimap`, `agentApiAccess`, `ollamaMcpServers`, `ollamaFolderMcpServers`. Tabelle: [Einordnung der Profildateien](../../architecture/research/einordnung/d-profildateien.md).

## Abnahmekriterien

- [x] Jeder der neun Schlüssel hat eine Definition mit dem Merkmal „trägt Rechte“ und einem strengsten Wert: kein Host, kein Zugriff, kein fremder Server, Schalter aus.
  - Prüfung: critical · Regeltest aus 119 mit diesen neun auf der Liste · manual
  - Beleg: test · `tests/unit/shared/setting-definitions/core-rights.test.ts` (Merkmal, strengster Wert und Grenzen je Schlüssel) und `rights.test.ts` gegen `rights-list.ts`, bestanden · 824eaeb6d
  - Beleg: test · `unreadable-after-move.test.ts`: „ein widerrufener Zugriff gilt auch dann nicht wieder, wenn die kaputte Datei neu entsteht“, „ein entfernter Server startet nicht wieder …“, bestanden · 0472df59b
  - Beleg: test · `access-parts.test.ts`: „Beenden“ und „Alle beenden“ beim einzigen Halter nach dem Neustart; `stale-window.test.ts`: gesperrte `settings.json`, bestanden · 227d73869
- [x] `markdownImageAccess`, `agentApiAccess` und `ollamaFolderMcpServers` haben Geltung `folder` mit „lokal“.
  - Prüfung: critical · Test: Eine Datei im Projekt mit einem dieser Schlüssel bleibt ohne Wirkung · manual
  - Beleg: test · `tests/unit/main/settings/rights-move.test.ts`: „eine Datei im Projekt mit einem der Schlüssel je Ordner bleibt ohne Wirkung“; `core-rights.test.ts`: Geltung und „lokal“ je Schlüssel, bestanden · 824eaeb6d
- [x] `mcpServerExtensions`, `mcpServerInbox` und `mcpServerMinimap` behalten für neue Profile die Vorgabe `true`; ist ihr Wert unlesbar, gilt `false`, und das Fenster zeigt „Server aus“ als Wort (E133).
  - Prüfung: critical · Test je Schalter mit beschädigtem Wert; Komponententest für das Wort · manual
  - Beleg: test · `tests/unit/main/settings/rights-move.test.ts`: „Vorgabe an, beschädigt aus, und das Fenster erfährt es“ je Schalter, dazu eine unlesbare und eine ersetzte `settings.json`, bestanden · 824eaeb6d
  - Beleg: test · `rights-move.test.ts`: „scheitert das Ersetzen einer kaputten settings.json …“, bestanden · 227d73869
  - Beleg: test · `tests/unit/renderer/src/components/settings/unreadable-rights.test.ts`: „steht als ‚Server aus‘ da“ je Schalter, deutsch und englisch, bestanden · 824eaeb6d
- [x] Ist `pluginSwitches` unlesbar, ist jede Nutzer-Erweiterung aus; eine Kern-Erweiterung gilt nach ihrem `defaultSwitch` (E133).
  - Prüfung: critical · Test mit beschädigtem Wert und je einer Erweiterung beider Arten · manual
  - Beleg: test · `tests/unit/main/settings/rights-move.test.ts`: „pluginSwitches: jede Nutzer-Erweiterung aus, eine des Kerns nach ihrer Vorgabe; einzeln wieder an“, bestanden · 824eaeb6d
- [x] Die Umgebungsvariablen in `ollamaMcpServers[].env` und `ollamaFolderMcpServers[].env` sind Werte der Art `secret`; derselbe Schritt bringt sie mit dem Baustein aus 123 in den Schlüsselbund, ein Klartext in der neuen Ablage entsteht nie.
  - Prüfung: critical · Test mit einem Profil alter Form: kein Klartext nach dem Umzug · manual
  - Beleg: test · `tests/unit/main/settings/server-lists.test.ts`: „lässt keinen Klartext zurück, auch nicht in den Kopien, und jeder Server startet wie vorher“, „nennt weder Fenster noch Ereignis noch Protokoll einen Wert“, „ohne Schlüsselbund … läuft alles weiter wie bisher“, bestanden · 824eaeb6d
  - Beleg: test · `server-scope.test.ts`: Verschieben ohne Schlüsselbund und mit gescheitertem Schreiben, bestanden · 0472df59b
  - Beleg: test · `server-lists-partial.test.ts`: Umzug nur zum Teil, zwei Schreibweisen eines Ordners; `ProviderOllamaServers.test.ts`: zweiter Versuch nach halbem Verschieben, bestanden · 227d73869
- [x] Der Umzug ist ein Schritt des Mechanismus aus 120, mit Sicherung der alten Datei; kein Wert geht verloren, und ein zweiter Lauf ändert nichts (A28).
  - Prüfung: critical · Test mit einem Profil alter Form unter `fixtures/`: Werte vor und nach dem Umzug gleich, zweiter Lauf ohne Änderung · manual
  - Beleg: test · `tests/unit/main/settings/rights-move.test.ts` mit `fixtures/app-settings/settings-rights-before-move.json`: „behält jeden Wert …“, „zieht einmal um …“, „macht nichts weiter, wenn der Umzug halb oder ganz scheitert …“; `server-lists.test.ts` für die MCP-Server, bestanden · 824eaeb6d
  - Beleg: test · `server-lists-partial.test.ts` und `stale-window.test.ts`: kein Wert geht verloren, wenn ein Teil nicht ankommt oder eine Datei gesperrt ist, bestanden · 227d73869
- [x] Ein Worktree ohne eigenen Eintrag erbt den Wert seines Hauptordners (E324). Beide Seiten müssen die Zugehörigkeit nennen: die `.git`-Datei des Worktrees und der Git-Ordner des Hauptordners. Lässt sie sich nicht feststellen oder ist der Hauptordner unlesbar, gilt der strengste Wert. Ein eigener Eintrag lockert keinen Wert, der einengt.
  - Prüfung: critical · Test mit einem Worktree ohne und mit eigenem Eintrag; Test: ein fremder Ordner, der sich mit eigener `.git`-Datei als Worktree ausgibt, erbt nichts; Test mit unlesbarem Hauptordner · manual
  - Beleg: test · `tests/unit/main/settings/worktree-values.test.ts`: ohne und mit eigenem Eintrag, fremder Ordner mit eigener `.git`-Datei, Hauptordner unlesbar und fehlend; `tests/unit/main/adapters/node-files/project-places.platform.test.ts`: „Zugehörigkeit von beiden Seiten“, bestanden · 824eaeb6d
  - Beleg: test · `tests/unit/main/app/access-parts.test.ts`: „Ein Worktree erbt den Zugriff seines Hauptordners“ (Register, Journal, Widerruf), bestanden · 824eaeb6d
  - Beleg: test · `unreadable-after-move.test.ts`: „erlaubt nichts, auch nicht mit eigenem Eintrag“, bestanden · 0472df59b
  - Beleg: test · `stale-window.test.ts`: „Ein Worktree, in dem gerade nichts gilt“, bestanden · 227d73869

## Comments

- 2026-12-27, Umsetzung: Definitionen in `src/shared/setting-definitions/core.ts`, Schritte 2 und 3 in `src/main/settings/moves.ts`, die MCP-Server von Ollama mit den Schritten 4 und 5 in `server-lists.ts`, Erben in `worktree-values.ts`, Zugehörigkeit in `src/main/adapters/node-files/project-places.ts` (`linkOf`, `worktreesOf`). Der Zusammenbau gibt der Schicht jetzt den Schlüsselbund. Die Fachmodule lesen weiter über `createSettings`; es liest Werte mit Rechten bei jedem `get` frisch.
- **Wer setzt:** `set` und `assign` weisen den Kern ab. Das Fenster setzt über `fromWindow` mit seiner eigenen Verbindung. `agentApiAccess` speichert das Tor über `setAtGate`: Das Register reicht den Aufrufer nicht bis dorthin, und am Tor sollte sich wenig ändern. Eine Lint-Regel hält beide Wege an ihrer einen Stelle (`tests/lint/einstellungsschicht.test.ts`).
- **Frage:** Reicht `setAtGate` als eigener, benannter Weg neben den zweien aus E325, oder soll das Register den Aufrufer durchreichen? Empfehlung: so lassen; der Weg nimmt nur `agentApiAccess`, und was gibt, entscheidet weiter das Tor.
- **Was das Fenster bisher zeigte:** Das Formular der MCP-Server zeigte jede Variable im Klartext (`NAME=Wert`), und `settings.all` und `settings.changed` schickten sie an jedes Fenster. Jetzt bekommt das Fenster nur Verweise. Das Formular nennt den Namen allein und behält so den Wert; `NAME=Wert` setzt einen neuen. Ohne Schlüsselbund bleibt es offen mit „Nicht gespeichert · Kein Schlüsselbund“. Gespeichert wird über `settings.save-servers`.
- **Neu im Vertrag:** `settings.save-servers`, `settings.standing`, `settings.standing-changed`. 132 ordnet sie dem Katalog zu. Von `markdownImageAccess` nimmt der Kern nur noch den Ordner des Fensters an.
- Auslegung E133: Ungültig ist ein Wert schon mit einem einzigen falschen Eintrag, wie in 119. Ein falscher MCP-Server schaltet darum die ganze Liste ab; bisher fiel nur er weg. `pluginSwitches` kennt dafür `*` (jede Nutzer-Erweiterung ohne eigenen Eintrag). Lässt sich `settings.json` vor dem Umzug nicht lesen, gelten die Schlüssel mit Rechten streng, auch nachdem die App eine neue Datei an ihre Stelle schrieb (`$afterCorrupt`).
- Auslegung E324: Steht die Zugehörigkeit nicht fest, gilt dort nichts, auch kein eigener Eintrag: Eine Sperre im Hauptordner ließe sich sonst umgehen. Betroffen ist auch ein verschobener Worktree, bis `git worktree repair` lief. Als einengend gelten `block` und `off`.
- **Frage:** Engt auch eine niedrigere Stufe im Hauptordner ein, etwa „Sehen“ gegen „Steuern“ im Worktree? Empfehlung: nein; nur ein ausdrückliches „Aus“ verbietet, eine Stufe erteilt.
- **Frage:** Erteilt der Nutzer im Worktree etwas, das der Hauptordner auf „Aus“ hat, speichert Minimap es, und es gilt nicht; „Vorab erteilt“ zeigt danach wieder „Aus“ ohne Grund. Soll das Fenster „Aus im Hauptordner“ sagen? Empfehlung: ja, mit 121.
- Mit der ersten Wahl in einem Worktree bekommt er einen eigenen Eintrag mit allem, was er bis dahin erbte; Änderungen im Hauptordner erreichen ihn dann nicht mehr, außer Sperren.
- **Kein Schlüsselbund:** Beide Listen bleiben in `settings.json`; ändern und entfernen geht, neue Werte nicht. Weicht ein Klartext vom abgelegten ab, auch in einer alten Kopie, bleibt er liegen und steht im Fenster als „Im Klartext · Umzug unvollständig“. Entfernen kann ihn nur der Nutzer von Hand.
- Grenzen: `settings.json.corrupt-<Zeit>` kann Klartext enthalten und bleibt. `args` und `url` eines Servers können ein Token tragen; E134 nennt nur `env`. `minimap autopilot` liest abgelegte Werte, bringt aber selbst keine in den Schlüsselbund. Lässt sich eine Datei mitten im Lauf gerade nicht lesen, gilt, was dieser Lauf schon weiß. Eine ältere Fassung am selben Profil sieht die Rechte von vor dem Umzug (`docs/breaking-changes.md`). Das Format der Definitionen kennt keine Wahl zwischen zwei Gruppen: Dass Befehl oder URL zur Verbindung passen, prüft `server-lists.ts`, nicht die Definition.
- Geändert am Tor: nichts unter `src/main/agent-api`, nichts an Remote Control. Im Zusammenbau des Tors `src/main/app/access-parts.ts`.
- E2E nachgezogen, nicht gelaufen: `tests/e2e/support/start-state.mjs` (weist Schlüssel je Ordner ab), `tests/e2e/support/serve-terminal.mjs`, `tests/e2e/build/ollama.ts`. `scripts/package/serve-linux-package.mjs` und die übrigen schreiben `settings.json` vor dem ersten Start; das zieht um.
- Gelaufen: `npm run typecheck`, `quality:change` gegen 927b2de0a ohne neuen Befund (CRAP geschätzt), ESLint und oxlint über die geänderten Dateien, 29 Regeltests einzeln. Vor den letzten kleinen Änderungen, danach nur noch die belegten: die Tests unter `tests/unit/main/{app,ipc,settings,agent-api,mcp-endpoint,menu,local-agent,providers}`, `tests/unit/shared` und die betroffenen der Oberfläche. Rot nur die bekannten Fälle dieses Containers. Nicht geprüft: der echte Schlüsselbund, die laufende App, E2E, Bau, CI, Windows und macOS.
- 2026-12-27, Befunde der unabhängigen Prüfung: Alle fünf stimmten und sind behoben. Tests: `unreadable-after-move.test.ts` und `server-scope.test.ts` unter `tests/unit/main/settings/`; 15 der 19 scheitern ohne die Behebung, die übrigen vier halten Verhalten fest, das schon stimmte.
  1. Alte Werte gelten aus dem Speicher nur noch, solange die neue Datei selbst sagt, dass der Schritt nicht lief (`carried.ts`, `stateOf`). Unlesbar oder ersetzt: streng, und das Fenster nennt die Ordner, für die es einmal Werte gab.
  2. Dasselbe für die Listen der MCP-Server; `settings.json` zählt nur beim Stand `open`, auch bei einer kurz gesperrten Datei.
  3. Ein Verweis, den nur ein Lauf kennt, kommt nicht mehr in die Schicht: Der Wert geht vorher in den Schlüsselbund, sonst antwortet das Speichern `unavailable`, bevor etwas geschrieben ist. In beide Richtungen; auch entsteht dabei kein neuer Klartext.
  4. Zuerst wird die Liste geschrieben, die keinen Server verliert, beim ersten Fehler ist Schluss. Aus dem Schlüsselbund geht ein Wert erst, wenn alles geschrieben und jede Liste lesbar ist; ein zweiter Versuch aus demselben Formular gelingt.
  5. Fehlt der Eintrag des Hauptordners und zählt das als unlesbar (`hasGaps`), gilt der eigene Eintrag des Worktrees nicht, in `applied` wie in `ollamaServers`.
- Dabei an Nachbarstellen behoben: Eine beim Start nur gesperrte Ablage holte nach, was eine ältere App nach dem Umzug in `settings.json` schrieb. Und war `folder-settings.json` gleich nach dem Umzug der Server gesperrt, löschte der Umzug die eben abgelegten Werte.
- Geändert: War `settings.json` vor dem Umzug kaputt, galten eigene MCP-Server je Ordner danach nie; jetzt gilt eine neu gewählte Liste.
- Grenzen: Ließ sich die neue Ablage schon vor dem Umzug nicht lesen, gelten die alten Werte ebenfalls nicht, denn das lässt sich nicht unterscheiden. Solange eine Liste der MCP-Server unlesbar bleibt, bleiben Werte entfernter Server im Schlüsselbund, nach einem Neustart für immer. Tauschen zwei Listen in einem Speichern je einen Server, was das Formular nicht anbietet, kann einer bei einem Schreibfehler fehlen; sein Wert bleibt bis zum Beenden.
- Gelaufen für die Befunde: `npm run typecheck`, `quality:change` gegen f577ce7d7 ohne neuen Befund (CRAP geschätzt), ESLint und oxlint über die geänderten Dateien, neun Regeltests, auf 0472df59b die Tests unter `tests/unit/main/settings` und `access-parts.test.ts`; davor die unter `tests/unit/main/{app,ipc,agent-api,mcp-endpoint,local-agent,adapters/app-data}`, rot nur drei bekannte Fälle dieses Containers. Nicht geprüft: echter Schlüsselbund, laufende App, E2E, Bau, CI, Windows und macOS.
- 2026-12-27, Befunde der zweiten unabhängigen Prüfung: Alle neun stimmten (zwei nennen dieselbe Stelle) und sind in 227d73869 behoben. 28 Tests scheitern ohne die Behebung, die meisten in `stale-window.test.ts` und `server-lists-partial.test.ts`.
  1. Endet in einem Worktree der letzte Zugriff, bleibt sein Eintrag leer stehen, auch bei „Alle beenden“.
  2. Ist `settings.json` gesperrt, solange die Server noch dort liegen, gilt der zuletzt gelesene Stand; ohne einen steht die Liste als unlesbar da. Speichern antwortet `failed`. Eine Liste, die schon in der neuen Ablage steht, geht vor der alten.
  3. Kommt beim Umzug nur ein Teil der Verweise an, verlassen nur die übrigen den Schlüsselbund, und nur ihr Klartext bleibt liegen. Zwei Schreibweisen eines Ordners werden vorher eine; bei gleichem Namen gilt der erste Server.
  4. Eine kaputte `settings.json` bleibt liegen, bis die neue sie ersetzt.
  5. Das Fenster nennt Worktrees, in denen nichts gilt. Was es zuletzt nicht zeigte, bleibt beim Speichern stehen, bei Servern wie bei Bildregeln.
  6. Unter Windows heißt ein Ordner für die Leser so, wie er jetzt auf der Platte steht.
  7. Nach einem halben Verschieben gelingt der zweite Versuch aus demselben Formular; ein anderer Server dieses Namens bleibt „schon vergeben“.
- Dabei an Nachbarstellen behoben: Ließ sich „Beenden“ nicht speichern, erbte ein Worktree im selben Lauf die übrigen Halter des Hauptordners. War `folder-settings.json` beim Start gesperrt, leerte die nächste Wahl nach einem gescheiterten Speichern alle anderen Ordner. War `settings.json` beim Start gesperrt, verdrängte eine Wahl die alten Bildregeln und Zugriffe dieses Ordners; jetzt zieht der Rest nach, sobald es geht, und bis dahin nimmt Minimap keine Wahl an, die Rechte trägt.
- Zwei Erwartungen geändert (`access-parts.test.ts`, `agent-api-wiring.test.ts`): Nach dem Ende des letzten Zugriffs steht der Ordner leer da, statt zu fehlen. So hielt ihn die Schicht schon, sobald das Speichern gelang.
- Grenzen: Steht die Zugehörigkeit nicht fest und hat der Ordner keinen eigenen Eintrag, nennt das Fenster ihn nicht. War `folder-settings.json` beim Start gesperrt und scheiterte in diesem Lauf ein Speichern, kann die nächste vorab erteilte Stufe die übrigen Halter desselben Ordners verdrängen, auch ein „Aus“. Bricht der Nutzer nach einem halben Verschieben ab, steht der Server in beiden Listen.
- Gelaufen: auf 227d73869 die Tests unter `tests/unit/main/settings`, `tests/unit/renderer/src/{components/,}settings`, `access-*.test.ts` und `agent-api-wiring.test.ts`; kurz davor die unter `tests/unit/main/{app,ipc,agent-api,mcp-endpoint,local-agent,menu,adapters/app-data}` und `tests/unit/shared/{agent-api,setting-definitions}`, rot nur drei bekannte Fälle dieses Containers. `quality:change` gegen 339a9377b ohne sicheren neuen Befund, ESLint und oxlint über die geänderten Dateien, drei Regeltests. Von `npm run typecheck` bestanden drei Teile; `vue-tsc` bricht ohne Zwischenstand am Heap von 6 GB ab, ebenso auf 339a9377b, und besteht mit 10 GB (gemessen 6,7 GB). Die Grenze steht in `scripts/lib/parallel-steps.mjs` und ist hier nicht geändert. Nicht geprüft: echter Schlüsselbund, laufende App, E2E, Bau, CI, Windows und macOS.
