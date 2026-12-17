# Ereignisse des Kerns

Der Kern meldet, was geschah, als geschlossene Liste typisierter Ereignisse ([ADR 0027](adr/0027-ereignisse-als-typisierter-strom-mit-journal.md), erweiterungen/14). Ereignisse sind nur zum Lesen: Kein Abonnent kann eine Aktion verhindern oder Daten ändern; gehandelt wird über Befehle.

- **Hülle:** Jedes Ereignis kommt als `{ name, id, at, payload }`. `id` ist `<startkennung>:<nummer>`, fortlaufend je Start der App; `at` die Zeit in Millisekunden seit 1970. Beides vergibt nur der Sink im Hauptprozess.
- **Nutzlast:** nur Kennungen, Marken und Wörter aus geschlossenen Mengen, keine Inhalte. Wer Inhalte braucht, liest sie über die API.
- **Abo:** in einem Fenster `window.minimap.events.on(name, handler)`; das gibt das Abmelden zurück. Das Abo endet mit der Verbindung (Schließen, Neuladen, Absturz).
- **Keine hochfrequenten Ereignisse:** Terminal-Ausgabe und Tasten gehen über eigene Ströme mit Flusskontrolle (ADR 0026).
- **Änderungen:** Jede Änderung an Name oder Nutzlast steht in [breaking-changes.md](breaking-changes.md).

Ein neues Ereignis: [Rezept](howto/anfrage-oder-ereignis.md#ereignis-des-katalogs).

## Katalog

Die Tabelle entsteht aus dem Manifest des Vertrags (`tests/support/event-catalog.ts`); `tests/unit/main/ipc/event-catalog-doc.test.ts` prüft, dass sie stimmt. Neu schreiben: `MINIMAP_EVENTS_DOC=write npx vitest run --project node tests/unit/shared/contract/event-catalog-doc.test.ts`.

<!-- Katalog: erzeugt aus dem Manifest, nicht von Hand ändern -->

| Ereignis | Was geschah | Nutzlast | Verbindungen |
| --- | --- | --- | --- |
| `session.status-changed` | Eine laufende Session hat einen anderen Status. | `sessionId`: Kennung<br>`status`: `needs-you`, `free`, `running` | window, extension-host, local |
| `session.ended` | Eine Session läuft nicht mehr: Claude Code listet sie nicht mehr. | `sessionId`: Kennung | window, extension-host, local |
| `ticket.created` | Die App hat ein Ticket angelegt. | `environment`: Kennung<br>`ticket`: Kennung | window, extension-host, local |
| `ticket.moved` | Die App hat ein Ticket geändert, und es steht jetzt in einer anderen Spalte. | `environment`: Kennung<br>`ticket`: Kennung<br>`from`: Kennung (`^[a-z0-9][a-z0-9_-]{0,39}$`)<br>`to`: Kennung (`^[a-z0-9][a-z0-9_-]{0,39}$`) | window, extension-host, local |
| `environment.opened` | Ein Fenster zeigt jetzt diese Umgebung. | `environment`: Kennung | window, extension-host, local |
| `environment.closed` | Das Fenster der Umgebung ist geschlossen. | `environment`: Kennung | window, extension-host, local |
| `terminal.ended` | Der Prozess eines Terminals ist zu Ende. | `terminalId`: Kennung<br>`kind`: `attach`, `start`, `direct`, `shell`<br>`end`: `exited`, `killed`, `open-failed`, `start-timeout`, `host-lost` | window, extension-host, local |
| `files.changed` | In einem Ordner, den ein Fenster zeigt, hat sich der Inhalt geändert. | `environment`: Kennung<br>`folder`: Kennung | window, extension-host, local |

<!-- Ende des Katalogs -->

## Woher jedes Ereignis kommt

Jedes Ereignis entsteht an genau einer Stelle im Kern, über den Port `EventSink` (`src/main/ports/event-sink.ts`). `tests/lint/ereignisse-des-kerns.test.ts` hält die Tabelle fest.

| Ereignis | Stelle im Kern | Wann |
| --- | --- | --- |
| `session.status-changed` | `src/main/sessions/activity.ts` (`report`) | Eine Abfrage von `claude agents` nennt einen anderen Status als die vorige. Nicht bei der ersten Abfrage und nicht nach einer Pause. |
| `session.ended` | `src/main/sessions/activity.ts` (`report`) | Eine gelistete Session fehlt in der nächsten Abfrage. |
| `ticket.created` | `src/main/workflow/write-ticket.ts` (`createTicket`) | Die App hat ein Ticket angelegt („Neues Ticket“). Tickets, die Agenten oder andere Programme schreiben, meldet nur `files.changed`. |
| `ticket.moved` | `src/main/workflow/write-ticket.ts` (`writeTicket`) | Die App hat ein Ticket geschrieben, und seine Spalte (`columnOf`) ist danach eine andere. |
| `environment.opened` | `src/main/windows/windows.ts` (`showEnvironmentWindow`) | Ein neues Fenster zeigt die Umgebung; nicht, wenn es nur nach vorn kommt. |
| `environment.closed` | `src/main/windows/windows.ts` (`showEnvironmentWindow`) | Das Fenster der Umgebung ist geschlossen. |
| `terminal.ended` | `src/main/terminal/terminals.ts` (`dispatch`) | Der Prozess einer PTY jeder Art ist zu Ende (Ereignis `exit` des Lebenszyklus). |
| `files.changed` | `src/main/explorer/watch.ts` (`createExplorerWatch`) | Der Inhalt eines Ordners, den ein Fenster im Explorer zeigt, hat sich geändert, gebündelt wie der Wächter. Nicht der erste Stand. |
