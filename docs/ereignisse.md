# Ereignisse des Kerns

Der Kern meldet, was geschah, als geschlossene Liste typisierter Ereignisse ([ADR 0027](adr/0027-ereignisse-als-typisierter-strom-mit-journal.md), erweiterungen/14). Kern-Erweiterungen erklären ihre eigenen Ereignisse in `definePlugin` und gehören zum selben Katalog ([unten](#ereignisse-der-kern-erweiterungen), [ADR 0033](adr/0033-ereignisse-gehoeren-ihrer-erweiterung.md)). Ereignisse sind nur zum Lesen: Kein Abonnent kann eine Aktion verhindern oder Daten ändern; gehandelt wird über Befehle.

- **Hülle:** Jedes Ereignis kommt als `{ name, id, at, payload }`. `id` ist `<startkennung>:<nummer>`, fortlaufend je Start der App; `at` die Zeit in Millisekunden seit 1970. Beides vergibt nur der Sink im Hauptprozess.
- **Nutzlast:** nur Kennungen, Marken und Wörter aus geschlossenen Mengen, keine Inhalte. Wer Inhalte braucht, liest sie über die API.
- **Abo:** in einem Fenster `window.minimap.events.on(name, handler, { where })`; das gibt das Abmelden zurück. `events.once` ruft den Handler nur für das erste passende Ereignis. Dieselben `on`, `once` und `since` haben der Erweiterungs-Host, die API v1 (`api.events`) und der Haupt-Teil einer Kern-Erweiterung (`scope.events`, [unten](#ereignisse-der-kern-erweiterungen)); die Typen kennen Namen und Nutzlast des Katalogs, ein falscher Name ist ein Typfehler. Das Abo endet mit der Verbindung (Schließen, Neuladen, Absturz). Die erste Anmeldung eines Namens je Filter fragt den Kern mit der Anfrage `events.subscribe`; ihre Antwort `refused` nennt Namen mit Grund.
- **Filter `where`** (architecture/124, `src/shared/contract/events/where.ts`): ein Objekt aus Feldern der Nutzlast, je Feld ein Wort (Gleichheit) oder `{ prefix }` für eine Kennung (`startsWith`, ohne Pfadlogik), etwa `{ environment, to: 'verify' }` oder `{ ticket: { prefix: '.scratch/git/' } }`. Alle Felder müssen passen. Ein Feld, das die Nutzlast nicht hat, ein Wort außerhalb einer Auswahl und ein Präfix auf einer Auswahl sind Typfehler; der Kern antwortet darauf `invalid-where` und abonniert nicht. Der Filter ist Daten: Der Kern filtert vor dem Versand (`liveEvents`), über eine Verbindung kommt nur Passendes, und Quittung und Gegendruck zählen nur, was hinausging. Mehrere Abos eines Namens auf einer Verbindung gelten zusammen, eines ohne Filter nimmt alles; über 50 verschiedene Filter je Name gilt das Abo ohne Filter. Der Client filtert je Handler noch einmal, auch beim Nachlesen. Die Workflow-Auslöser (architecture/129) nehmen denselben Filter (`matchesWhere`). Achtung bei `files.changed`: `folder: ''` heißt „alles neu lesen“; ein Präfix wie `{ prefix: 'src' }` lässt es aus.
- **Nachlesen:** `events.since(cursor)` liest aus dem [Journal](#journal-und-cursor), was nach einem Ereignis kam (erweiterungen/15).
- **Gegendruck:** `events.on` quittiert, was ankommt. Wer nicht nachkommt, wird getrennt und liest nach ([unten](#gegendruck)).
- **Keine hochfrequenten Ereignisse:** Terminal-Ausgabe und Tasten gehen über eigene Ströme mit Flusskontrolle (ADR 0026).
- **Änderungen:** Jede Änderung an Name oder Nutzlast steht in [breaking-changes.md](breaking-changes.md).

Ein neues Ereignis: [Rezept](howto/anfrage-oder-ereignis.md#ereignis-des-katalogs).

## Katalog

Die Sätze „Was geschah“ sind englisch, wie die Beschreibungen der MCP-Werkzeuge (erweiterungen/20): Derselbe Satz steht im Manifest, in `list_events` und hier. Die Tabelle entsteht aus dem Manifest des Vertrags (`src/shared/contract/manifest.ts`, Tabelle in `tests/support/event-catalog.ts`); dieselbe Laufzeitbeschreibung liefert das MCP-Werkzeug `list_events` als Daten (erweiterungen/17, [Erweiterungs-API](erweiterungs-api.md#werkzeuge-für-agenten-über-mcp-erweiterungen17-q35-q36)); `tests/unit/main/ipc/event-catalog-doc.test.ts` prüft, dass sie stimmt. Neu schreiben: `MINIMAP_EVENTS_DOC=write npx vitest run --project node tests/unit/main/ipc/event-catalog-doc.test.ts`.

<!-- Katalog: erzeugt aus dem Manifest, nicht von Hand ändern -->

| Ereignis | Was geschah | Nutzlast | Verbindungen |
| --- | --- | --- | --- |
| `session.status-changed` | A running session has a different status. | `sessionId`: Kennung<br>`status`: `needs-you`, `free`, `running` | window, extension-host, local |
| `session.ended` | A session no longer runs: Claude Code no longer lists it. | `sessionId`: Kennung | window, extension-host, local |
| `ticket.created` | A ticket file appeared on the board, written by the app or by anyone else. | `environment`: Kennung<br>`ticket`: Kennung | window, extension-host, local |
| `ticket.moved` | A ticket changed and now stands in a different board column. | `environment`: Kennung<br>`ticket`: Kennung<br>`from`: Kennung (`^[a-z0-9][a-z0-9_-]{0,39}$`)<br>`to`: Kennung (`^[a-z0-9][a-z0-9_-]{0,39}$`) | window, extension-host, local |
| `ticket.changed` | A ticket file changed and the ticket stays in its column. | `environment`: Kennung<br>`ticket`: Kennung | window, extension-host, local |
| `environment.opened` | A window now shows this environment. | `environment`: Kennung | window, extension-host, local |
| `environment.closed` | The window of the environment is closed. | `environment`: Kennung | window, extension-host, local |
| `terminal.ended` | The process of a terminal has ended. | `terminalId`: Kennung<br>`kind`: `attach`, `start`, `direct`, `shell`<br>`end`: `exited`, `killed`, `open-failed`, `start-timeout`, `host-lost` | window, extension-host, local |
| `files.changed` | Content changed in a folder of an open environment; an empty folder means: read everything again. | `environment`: Kennung<br>`folder`: Kennung | window, extension-host, local |
| `extension.enabled` | An extension was switched on in the list of extensions. | `extension`: Kennung (`^[a-z][a-z0-9-]*$`)<br>`kind`: `core`, `user` | window, extension-host, local |
| `extension.disabled` | An extension is off: switched off in the list, or disabled after failures. | `extension`: Kennung (`^[a-z][a-z0-9-]*$`)<br>`kind`: `core`, `user`<br>`reason`: `switched-off`, `crashed`, `load-failed`, `incompatible-version`, `invalid-manifest`, `reserved-id`, `too-slow`<br>`environment`: Kennung (kann fehlen) | window, extension-host, local |

<!-- Ende des Katalogs -->

## Woher jedes Ereignis kommt

Jedes Ereignis entsteht an genau einer Stelle: eines des Kerns über den Port `EventSink` (`src/main/ports/event-sink.ts`), eines einer Kern-Erweiterung in ihrem Haupt-Teil (`src/main/ipc/plugins/<id>/`). `tests/lint/ereignisse-des-kerns.test.ts` hält die Tabelle fest (`ORIGINS`); die Spalte „Erweiterung“ nennt, wem es gehört, `core` dem Kern.

| Ereignis | Erweiterung | Stelle | Wann |
| --- | --- | --- | --- |
| `session.status-changed` | `core` | `src/main/sessions/activity.ts` (`report`) | Eine Abfrage von `claude agents` nennt einen anderen Status als die vorige. Nicht bei der ersten Abfrage und nicht nach einer Pause. Die Abfrage beginnt mit dem ersten Fenster einer Umgebung (`sessions.watchStatus`), nicht erst, wenn ein Fenster nach Sessions fragt, und ruht nur ohne offenes Fenster. |
| `session.ended` | `core` | `src/main/sessions/activity.ts` (`report`) | Eine gelistete Session fehlt in der nächsten Abfrage. |
| `ticket.created` | `core` | `src/main/workflow/ticket-events.ts` (`createTicketEventSource`) | Ein neuer Stand des Boards einer offenen Umgebung (`board.watch.onSnapshot`) nennt einen Pfad, den der vorige nicht nannte. Gleich, wer schrieb: die App („Neues Ticket“, „Erstes Konzept“), ein Agent oder ein Editor. Nicht beim ersten Stand, nach einem neuen Basisordner oder bei einem unlesbaren Stand. |
| `ticket.moved` | `core` | `src/main/workflow/ticket-events.ts` (`createTicketEventSource`) | Derselbe Pfad steht danach in einer anderen Spalte (`columnOf`, beide Stände mit der aktuellen Konfiguration). |
| `ticket.changed` | `core` | `src/main/workflow/ticket-events.ts` (`createTicketEventSource`) | Derselbe Pfad, dieselbe Spalte, ein anderer Inhalt (Hash): Status ohne Spaltenwechsel, Kriterien, Kommentare. Einzelheiten liest man über die API. |
| `environment.opened` | `core` | `src/main/windows/windows.ts` (`showEnvironmentWindow`) | Ein neues Fenster zeigt die Umgebung; nicht, wenn es nur nach vorn kommt. |
| `environment.closed` | `core` | `src/main/windows/windows.ts` (`showEnvironmentWindow`) | Das Fenster der Umgebung ist geschlossen. |
| `terminal.ended` | `core` | `src/main/terminal/terminals.ts` (`dispatch`) | Der Prozess einer PTY jeder Art ist zu Ende (Ereignis `exit` des Lebenszyklus). |
| `files.changed` | `core` | `src/main/environment/environment-watch.ts` (`createEnvironmentWatch`) | Im Ordner einer offenen Umgebung hat sich etwas geändert, bis zur Tiefe 7 (`ENVIRONMENT_DEPTH`), ohne `.git`, `node_modules`, `.claude` und `.minimap`. Gebündelt: Die erste Meldung startet 250 ms Sammelzeit, dann ein Ereignis je Ordner. Mehr als 20 Ordner (`FOLDERS_PER_BATCH`) oder ein Rescan des Wächters ergeben eines mit `folder: ''`: Es kann sich überall etwas geändert haben, alles neu lesen. Der Wächter endet mit dem letzten Fenster der Umgebung. |
| `extension.enabled` | `core` | `src/main/ipc/plugins/extension-switch-events.ts` (`createExtensionSwitchEvents`) | Eine ID fiel aus der Einstellung `disabledPlugins` (der Schalter in der Liste der Erweiterungen). Nicht beim Start. |
| `extension.disabled` | `core` | `src/main/ipc/plugins/extension-switch-events.ts` (`createExtensionSwitchEvents`) | Eine ID kam in `disabledPlugins` (`reason: 'switched-off'`, ohne `environment`: gilt überall), oder die Aufsicht des Erweiterungs-Hosts schaltete eine Instanz nach Fehlschlägen ab (`crashed`, `load-failed`, `too-slow`; mit `environment`, wenn die Instanz aus dem Ordner einer Umgebung stammt). |

## Ereignisse der Kern-Erweiterungen

Eine Kern-Erweiterung erklärt ihre Ereignisse in ihrer Einheit (`events` in `definePlugin`, `src/shared/plugins/define.ts`), mit demselben Baustein `coreEvent()` wie der Kern (architecture/123, [ADR 0033](adr/0033-ereignisse-gehoeren-ihrer-erweiterung.md)). Heute erklären die vier Kern-Erweiterungen eine leere Liste.

- **Name:** `<id>.<was-geschah>`, ohne `ext.`; der erste Teil ist die `id` der Erweiterung (`inbox.message-received`). Ein anderer scheitert beim Übersetzen (`definePlugin`) und im Lint-Test `tests/lint/ereignisse-der-erweiterungen.test.ts`. Die Bereiche des Kerns (`session`, `ticket`, `environment`, `terminal`, `files`, `extension`, dazu `workflow`, `ext` und `core`) sind als `id` vergeben. `events` ist Pflicht, auch leer.
- **Katalog:** `coreEvents` in `src/shared/contract/events/index.ts` ist die Vereinigung aus den Ereignissen des Kerns (`kernelEvents`) und denen aus `corePlugins`, ohne zweite Liste. Daraus kommen Typen (`CoreEventName`, `PayloadOf`), Manifest, `list_events`, `readJournal` und das Typenpaket. Die Typen sind vollständig, gleich ob eine Erweiterung gerade läuft.
- **Erklären mit `defineEvents`** (architecture/124, `src/shared/contract/events/define-events.ts`): `events: defineEvents('inbox', { 'message-received': { summary: 'A message arrived in the inbox.', payload: { environment: { type: 'id' }, kind: { type: 'choice', options: ['question', 'note'] } } } })` setzt den Namen aus der `id` und dem kurzen Namen zusammen. Die Felder sind dieselben wie im Manifest einer Nutzer-Erweiterung; `manifestEvents` (`src/shared/extension-api/manifest-events.ts`) macht aus dem Manifest dieselben Einträge mit dem Bereich `ext.<id>`. Eine Kennung mit Marke (`environment`) erklärt man mit `coreEvent()`.
- **Lesen:** der Haupt-Teil über `scope.events` aus `provides(parts, used, scope)`: `on`, `once` mit `where` und `since`, wie jede Verbindung (`src/main/ipc/plugins/plugin-scope-events.ts`). Die Abos laufen im Hauptprozess, ein Ausgang des Sinks nach den Verbindungen (`src/main/page/local-events.ts`), und enden mit dem Bereich der Erweiterung.
- **Senden:** nur der Haupt-Teil der Erweiterung, über `scope.publish(name, nutzlast)` aus `provides(parts, used, scope)`. Der Bereich ist an ihre `id` gebunden. Der Kern nimmt nur eigene, erklärte Ereignisse mit passender Nutzlast; sonst kommt ein Grund aus `PublishReason` zurück (`not-own`, `unknown-event`, `invalid-payload`). Ereignisse des Kerns kann keine Erweiterung senden, und `EventSink.publish` nimmt keine einer Erweiterung (`src/main/ipc/plugins/plugin-events.ts`).
- **Abgeschaltet:** Eine Kern-Erweiterung, die nicht läuft (abgeschaltet, fehlgeschlagen, „braucht X“), meldet nichts (`not-running`). `events.subscribe` auf eines ihrer Ereignisse antwortet mit `refused: [{ name, reason: 'not-running' }]`, statt still zu schweigen. Das Abo gilt trotzdem (architecture/124): Läuft sie wieder, bekommt ein Handler, der schon angemeldet war, ihre Ereignisse ohne neue Anmeldung, im Fenster wie im Erweiterungs-Host. `events.since` überspringt ihre alten Zeilen ohne `expired`, ein Cursor darauf gilt weiter.

## Eigene Ereignisse der Erweiterungen

Erweiterungen erklären in ihrem Manifest eigene Ereignisse `ext.<id>.<was-geschah>` mit dem Schema ihrer Nutzlast und senden sie über den Kern (erweiterungen/16, Q32; Referenz in [erweiterungs-api.md](erweiterungs-api.md#eigene-ereignisse-erweiterungen16-q32)). Der Kern prüft Absender und Schema; der Sink vergibt `id` und `at` in derselben Folge wie für seine eigenen und schreibt sie ins Journal. Ereignisse des Kerns kann keine Erweiterung senden.

- **Hülle:** wie die des Kerns, `{ name, id, at, payload }`; die Nutzlast ist ein Objekt aus Wörtern (Feld → Text, höchstens 20 Felder, jedes eine Zeile bis 4096 Zeichen): Kennungen oder Wörter einer Auswahl, nie Inhalt (Q31).
- **Kanal:** Über jede Verbindung kommen sie auf einem Kanal, `events.extension`, weil ihre Namen erst zur Laufzeit feststehen. Abonniert wird trotzdem nach Namen (`events.subscribe` nimmt Namen des Katalogs und `ext.<id>.*`); `events.on` verteilt nach `name`. Quittung und Gegendruck gelten wie für die des Kerns.
- **Katalog zur Laufzeit:** Dazu gehört, was eine laufende Erweiterung erklärt. Eine abgeschaltete, fehlgeschlagene oder entfernte nimmt ihre Ereignisse mit.

## Journal und Cursor

Neben dem Live-Strom schreibt der Kern jedes Ereignis in ein Journal (erweiterungen/15, Q33). Es ist eine Hilfe für Integrationen, keine Quelle der Wahrheit: Der Stand steht weiter in Dateien, SQLite und bei Claude Code. Adapter: `src/main/adapters/event-journal/`, Port `EventJournal` (`src/main/ports/event-journal.ts`).

Dieser Abschnitt ist die Schnittstelle für die CLI (the-minimap-cli), die das Journal auch ohne laufende App direkt liest.

- **Ort:** der Ordner `events` in den Nutzerdaten der App: unter macOS `~/Library/Application Support/Minimap/events`, unter Windows `%APPDATA%\Minimap\events`, unter Linux `~/.config/Minimap/events`.
- **Dateien:** je Tag (UTC) eine Datei `JJJJ-MM-TT.jsonl`, etwa `2026-12-17.jsonl`. Wird ein Tag größer als 5 MB, geht er in `2026-12-17.2.jsonl`, `2026-12-17.3.jsonl` und so weiter weiter. Gelesen wird nach Tag, dann Teil (ohne Nummer ist Teil 1); Namen, die nicht so aussehen, gehören nicht zum Journal.
- **Zeilen:** UTF-8, eine Hülle `{ "name", "id", "at", "payload" }` je Zeile als JSON, mit `\n` am Ende, genau wie über jede Verbindung. In einer Datei stehen die Ereignisse in der Reihenfolge, in der der Sink sie vergab; über Dateien hinweg ebenso.
- **Lesen:** Nur ganze Zeilen zählen. Das Stück nach dem letzten `\n` schreibt die App vielleicht gerade, oder ein Absturz hat es abgebrochen. Eine Zeile, die kein Ereignis des Katalogs ist (kaputt, unbekannter Name, andere Nutzlast), wird übersprungen. Eigene Ereignisse der Erweiterungen (`ext.<id>.<was-geschah>`, Nutzlast aus Wörtern) liest ein Leser ohne App roh mit: Er weiß nicht, welche Erweiterung sie heute noch erklärt. So liest `readJournal` (`src/main/adapters/event-journal/read.ts`); der Lesetest liest die Fixture `fixtures/erweiterungen/event-journal/`.
- **Haltbarkeit:** Die App hängt jede Zeile ganz an, bevor eine Verbindung das Ereignis sieht. Findet sie beim Öffnen einer Datei ein halb geschriebenes Ende, schneidet sie es ab. Nach einem Absturz des Systems kann das Ende fehlen; ein Cursor darauf ist dann unbekannt.
- **Grenzen:** höchstens 7 Tage (der neueste mitgezählt) und 50 MB. Beim Wechsel in eine neue Datei fallen die ältesten Dateien zuerst weg.
- **Cursor:** die `id` des letzten Ereignisses, das ein Client gesehen hat, `<startkennung>:<nummer>`. Die Startkennung ist neu je Start der App (die Startzeit in Basis 36); die Nummer zählt je Start ab 1. Ein Cursor gilt über Starts hinweg, solange sein Ereignis im Journal steht.
- **`events.since(cursor)`:** die Ereignisse nach dem Cursor in der Reihenfolge des Journals, höchstens 500 auf einmal (`JOURNAL_PAGE`). Eigene Ereignisse einer Erweiterung nur, solange eine laufende sie mit passendem Schema erklärt; ältere Zeilen überspringt es ohne Fehler, und ein Cursor darauf gilt weiter. Mit `more: true` liest der Client ab dem letzten weiter. Steht der Cursor nicht (mehr) im Journal, lautet die Antwort `{ reason: 'expired' }`: Der Client liest dann den Stand neu, wie nach einem Wiederverbinden (ADR 0024).

## Gegendruck

Je Verbindung stehen höchstens 1000 Ereignisse unquittiert aus (`EVENT_QUEUE_LIMIT` in `src/main/page/event-sink.ts`). `events.on` quittiert mit der Nachricht `events.ack`, einmal je Runde mit der letzten `id`, nachdem alle Handler das Ereignis hatten. Passt das nächste Ereignis nicht mehr in die Warteschlange, trennt der Kern eine Verbindung über Rahmen (Erweiterungs-Host, später lokale Clients) mit dem Grund `slow-consumer` und schickt es nicht. Der Client sieht den Grund in `closed` seiner Verbindung (`connectFrames`), verbindet neu und liest mit der `id` seines letzten Ereignisses über `events.since` nach: Kein Ereignis fällt still weg. Den Erweiterungs-Host startet der Kern selbst neu; den Cursor (seine letzte Quittung, `LiveEvents.onSlowConsumer`) gibt er dem neuen Host über `extension-host.cursor`, der damit nachliest ([erweiterungs-api.md](erweiterungs-api.md#haupt-teil-im-erweiterungs-host-erweiterungen12-q12-q23)). Wiederholt sich die Trennung binnen 60 s, schaltet der Kern die zuletzt aktive Erweiterung mit `too-slow` ab. Ein Fenster lässt sich so nicht trennen; es bekommt weiter jedes Ereignis, ein hängendes Fenster meldet die Rückfrage bei hängender Seite (`page-health`).
