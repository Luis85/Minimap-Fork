# 143: Register von Erteilungen: nur im Profil, nur der Besitzer erteilt, unlesbar heißt nichts erteilt

**What to build:** Freigaben von Workflows, Auslöser, Automationen, Werkzeuge von Erweiterungen, Client-Tokens und das Maschinen-Token sind keine Einstellungen und bleiben außerhalb der Schicht. Für jedes Register gelten dieselben drei Regeln (E136).

**Type:** task

**Blocked by:** agenten-zugriff/43, workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 97, 116, 123, 136

**Anforderungen:** A14, A23, A28

Keine der 67 Zeilen: E136 führt die Register außerhalb der Schicht. Fundstellen: [Einordnung der Profildateien](../../architecture/research/einordnung/d-profildateien.md), Frage 7. Der Gerätebestand von Remote Control wird nach E149 ein Wert, der Rechte trägt, und gehört nicht hierher. Sieben Register in einem Ticket: Die Regel und ihre Tests sind je Register gleich; ändert ein Register dafür sein Verhalten, steht das unter `## Comments`.

## Abnahmekriterien

- [x] Eine Liste neben dem Test nennt jedes Register mit Datei und Eigentümer: `workflow-policy.json`, `workflow-triggers.json`, `native-automations.json`, `extension-tools.json`, `entries` in `inbox-access-<id>.json`, `agent-api/clients.json`, `mcp-endpoint/token`.
  - Prüfung: standard · Regeltest: Jede Datei der Liste hat einen Test für die drei Regeln · manual
  - Beleg: test · `tests/unit/main/app/grant-registers/grant-registers.test.ts`: 54 Tests bestanden; die Liste steht in `tests/support/grant-registers/registers.ts`, die Prüfungen laufen je Zeile · 7dbfc5380
- [x] Kein Register wird aus dem Projektordner gelesen.
  - Prüfung: critical · Test je Register: Eine gleichnamige Datei im Projekt bleibt ohne Wirkung · manual
  - Beleg: test · `tests/unit/main/app/grant-registers/grant-registers.test.ts`, „liegt nur im Profil“ je Register · 7dbfc5380
  - Beleg: test · `tests/unit/main/app/grant-registers/grant-registers.test.ts` bestanden, Inbox und Endpunkt jetzt mit dem Projekt als Umgebung · e65607a86
- [x] Erteilen und Erweitern nimmt ein Register nur von einem Aufruf des Besitzers an; pausieren und entfernen bleiben, wie die Einordnung des Bereichs sie führt (E116, E123).
  - Prüfung: critical · Test je Register und je Art von Aufrufer · manual
  - Beleg: test · `tests/unit/main/app/grant-registers/grant-registers.test.ts`, „Erteilen und Erweitern nimmt jedes Register nur vom Besitzer an“: Agent, Lauf, Client, Erweiterung und jede Verbindung ohne Fenster · 7dbfc5380
- [x] Ist ein Register unlesbar oder ungültig, gilt nichts als erteilt: kein Lauf, kein Auslöser, kein Werkzeug, kein Client und kein Token wird angenommen. Das Fenster zeigt das als Wort.
  - Prüfung: critical · Test je Register mit beschädigter Datei; Komponententest für das Wort · manual
  - Beleg: test · `tests/unit/main/app/grant-registers/grant-registers.test.ts`, „unlesbar heißt nichts erteilt“ mit fünf Schäden je Register · 7dbfc5380
  - Beleg: test · `tests/unit/renderer/src/components/unreadable-grant-registers.test.ts`: 8 Tests bestanden, je Register das Wort · 7dbfc5380
  - Beleg: test · `tests/unit/main/mcp-endpoint/endpoint.test.ts` und `tests/unit/main/ipc/plugins/extension-development/tools-gateway.test.ts` bestanden · 7dbfc5380
  - Beleg: test · `tests/unit/main/workflows/triggers/unreadable-registers.test.ts`, `tests/unit/renderer/src/components/unreadable-grant-registers.test.ts` und `tests/unit/renderer/src/components/workflows/autopilots/AutopilotUnreadable.test.ts` bestanden: das Wort für die Freigaben ohne Klick, kein Entfernen am Register vorbei · e65607a86
- [ ] `settings.list` nennt keines der Register.
  - Prüfung: standard · Test gegen die Liste · manual

## Comments

### 27. Dezember 2026, Umsetzung

**Je Register, was schon galt und was dazukam:**

- `workflow-policy.json`, `workflow-triggers.json`: Die drei Regeln galten schon (workflow-board/89). Neu ist nur das Fenster: Ist das Register der Auslöser unlesbar, steht im Reiter „Autopiloten“ das Wort, und keiner steht mehr als eingeschaltet da; vorher blieb der letzte Stand stehen.
- `native-automations.json`: Die Regeln galten. Der Dialog nennt den unlesbaren Bestand jetzt beim Namen statt allgemein als Fehler.
- `extension-tools.json`: **Neues Verhalten.** Ein Token galt bisher bis zum Ende des Laufs, auch wenn der Grant nicht zu speichern war oder die Datei unlesbar wurde. Jetzt fragt jede Anfrage das Register. Das Wort steht im Abschnitt „Erweiterungs-Entwicklung“ der Einstellungen.
- `entries` in `inbox-access-<id>.json`: Regeln und Wort galten schon; nur die Tests kamen dazu.
- `agent-api/clients.json`: Unlesbar galt schon kein Token. Die Liste im Fenster hieß dann aber „Keine Clients“; jetzt sagt sie „Tokens nicht lesbar. Keines gilt.“ `client-tokens.list` kann dafür mit `not-loaded` antworten.
- `mcp-endpoint/token`: **Neues Verhalten.** Eine unlesbare oder ungültige Datei ersetzte Minimap beim Start still durch einen neuen Token. Jetzt gilt keiner, bis der Mensch „Token erneuern …“ wählt; jeder Client bekommt 401, und Terminals bekommen keine Variablen. Zwei Fälle in `endpoint.test.ts`, die das stille Ersetzen erwarteten, prüfen darum jetzt das Gegenteil. Weg für bestehende Nutzer: `docs/breaking-changes.md`.

**Offen, Kriterium 5:** `settings.list` gibt es noch nicht (app-rahmen/122). Dessen Test ruft `registersNamedIn(schluessel)` aus `registers.ts` und erwartet `[]`. Bis dahin prüft der Regeltest so die Schlüssel aus `SETTINGS` und `coreSettings`; `coreSettings` ist noch leer.

**Frage:** Der Token des MCP-Endpunkts entsteht weiter von selbst, wo noch keine Datei liegt, also ohne Klick. Soll auch der erste nur auf einen Klick entstehen? Empfehlung: so lassen. Niemand außer dem Kern löst das aus, der Endpunkt ist ab Werk aus, und wer die Datei löscht, macht nur alle alten Token ungültig. Den neuen kennt nur, wer das Profil lesen kann, und die Sessions, die Minimap startet.

**Grenzen:**

- Ein unlesbares Register der Freigaben zeigte das Fenster hier erst beim Erteilen, Starten oder Einschalten; behoben, siehe unten.
- Bei einer unlesbaren `clients.json` kann auch der Mensch kein neues Token anlegen (`not-loaded`), bis die Datei wieder lesbar oder entfernt ist und Minimap neu startet. Das war schon so und verhindert, dass ein Schreiben die alte Liste ersetzt.
- In der Liste der Client-Tokens und der Werkzeuge fällt ein einzelner ungültiger Eintrag weg; die übrigen gelten weiter.
- Neben dem Fenster legt `minimap token` am Terminal Client-Tokens an und entzieht sie (ADR 0059); das ist der Besitzer am Terminal und blieb unverändert.

**Nicht geprüft:** die echte App, E2E und die Tests auf macOS und Windows.

### 27. Dezember 2026, Befunde der unabhängigen Prüfung behoben

Alle vier Befunde stimmten.

- **P1, Entfernen umging das Ausschalten:** Ausschalten, Ändern und Entfernen eines Autopiloten lesen das Register der Auslöser jetzt frisch und lehnen mit `unavailable` ab, solange es unlesbar ist. Die Zeile bleibt, nichts wird archiviert oder veröffentlicht. So schaltet „Entfernen“ auch aus, was die Zeile noch nicht als eingeschaltet zeigte. Test: `AutopilotUnreadable.test.ts`.
- **P2, unlesbare Freigaben ohne Wort:** Der Stand der Auslöser trägt `grantsUnreadable`, auch in `workflows.watch-triggers`. Das Fenster sagt „Freigaben der Workflows nicht lesbar. Keine gilt, kein Workflow startet.“, ohne dass jemand klickt: im Reiter „Autopiloten“, über den Läufen und im Dialog der Automatik. Dort steht jetzt auch das Wort für die Auslöser. Wird ein Register unlesbar oder wieder lesbar, meldet das der Takt. Tests: `unreadable-registers.test.ts`, `feeds.test.ts`, `unreadable-grant-registers.test.ts`.
- **P3, Satz zu weit:** Er heißt jetzt „Auslöser der Workflows nicht lesbar. Keiner löst aus.“ und gilt damit nicht für den Autopiloten der Tickets.
- **P3, Beleg für Inbox und Endpunkt:** Beide Prüfstände kennen jetzt das Projekt, die Inbox über `createInboxAccess` mit `context`, der Endpunkt über `composeMcpEndpoint` mit einem Terminal im Projekt. Liest der Code probeweise aus dem Projekt, scheitern beide Fälle.

**Frage:** Archiviert oder löscht jemand den Entwurf eines eingeschalteten Autopiloten in der Bibliothek statt über „Entfernen“, bleibt die Aktivierung bestehen. Nach dem Archivieren fehlt der Autopilot in der Liste, seine veröffentlichte Fassung kann weiter starten. Das ist auch bei lesbarem Register so und älter als dieses Ticket; ich habe es nur im Code gelesen. Soll Archivieren den Autopiloten ausschalten? Empfehlung: ja, wie „Entfernen“, und ablehnen, wenn das Ausschalten scheitert; als eigenes Ticket, weil es die Bibliothek ändert.
- 2026-12-27: Die Fälle zweier Kern-Erweiterungen stehen jetzt bei deren Tests, damit die Probe „Entfernen“ besteht; kein Fall entfiel. „Werkzeuge der Erweiterungen“ prüft `tests/unit/main/ipc/plugins/extension-development/grant-register.test.ts` mit denselben Regeln (`tests/support/grant-registers/rules.ts`), das Wort im Fenster `ExtensionDevelopmentSection.unreadable.test.ts` und `InboxCommunicationSettings.unreadable.test.ts`. Die Belege oben zählen sie noch in der gemeinsamen Datei.
- 2026-12-27, nach dem Bericht zu `2bff065529`: `grant-registers.test.ts` prüft auch ein gekoppeltes Gerät (`device`, E149): Keine Operation, die ein Register erteilt, steht an seinem Eingang, und am Tor bekommt es `no-access`. `endpoint.test.ts` prüft, dass ein Terminal bei unlesbarem Token gar keine Variablen bekommt. Zwei Lücken aus dem Bericht stehen als eigene Tickets: agenten-zugriff/76 (Widerruf eines Client-Tokens) und erweiterungen/98 (Werkzeuge einer Erweiterung zurücknehmen).
