---
stage: verify
---

# 103: Regel: Kein neuer Weg am Session-Dienst vorbei

**What to build:** Ein Regeltest nennt jede Stelle, die heute selbst ins Register der Sessions schreibt oder eine Session am Tor vorbei startet. Eine neue Stelle lässt ihn scheitern; die Liste wird nur kürzer.

**Type:** task

**Blocked by:** keine

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 2 (davor) · Entscheidungen 375, 381

**Anforderungen:** A9, A24

ADR 0066 macht den Session-Dienst zur einzigen Stelle, die Sessions anlegt und ins Register schreibt. Bis dahin sind die alten Wege Ausnahmen (E381). Muster: `tests/lint/core-glieder-erlaubt.ts` und `tests/lint/kein-gesicht-am-tor-vorbei.test.ts`. Gelesen am Stand `99c7fabee6`; sessions/76 bis 79 ändern einige Stellen, darum zählt das Ticket beim Bau neu.

**Wer ins Register schreibt** (sieben Dateien unter `src/main`):

| Datei | Was |
| --- | --- |
| `sessions/sessions.ts` | `project`, `moved` |
| `sessions/native-overview.ts` | `project` |
| `sessions/session-events.ts` | `start`, `change`, `finish`, `activity`, `project` |
| `sessions/single-run.ts` | `start`, `change`, `finish`; gerufen aus `harness-review.ts`, `harness-commit.ts` und `app/provider-registry.ts` |
| `providers/ownership.ts` | `markWriter`, `finish` |
| `app/catalog-session-commands.ts` | `background`, `change`, `finish` |
| `app/phases/providers.ts` | reicht `terminal` und `background` als `trackSession` und `sessionStarted` an `terminal/terminal-observer.ts` und `terminal/terminals.ts` |

Dazu schreibt `adapters/app-data/session-links.ts` die Tabellen unter `links` in dieselbe Datei, am Register vorbei. Bis 99 ist das der benannte zweite Schreiber der Datei.

**Wer am Tor vorbei startet oder fortsetzt** (Pfade unter `src/main`):

| Stelle | Weg |
| --- | --- |
| `ipc/routes/native.ts` | `open`, `fork`, `resume`, `acceptLogin`, dazu `transfer`, `teamLaunch`, `mailCommand`, `automation` |
| `ipc/routes/new-session.ts` | `startNewSession` aus dem Dialog |
| `ipc/routes/start-direct.ts` (Route `shell.startAgent`) | direkte PTY; 79 stellt sie um |
| `ipc/routes/handoff-terminal.ts` | `startNewSession`, `startDirect` |
| `ipc/routes/sessions.ts` | `resumeSession` |
| `autopilot/start-ticket.ts`, `autopilot/ticket-turn.ts` | `startNewSession`; ein Lauf für andere Anbieter |
| `app/workflow-interactive.ts`, `app/workflow-native-delivery.ts`, `app/workflow-session-halt.ts` | `startNewSession`, `resumeSession`, `sessions.open`, `resumeWithPrompt` |
| `ipc/plugins/inbox/resume.ts`, `ipc/plugins/inbox/autopilot.ts` | `background.resume` mit der Antwort des Nutzers |
| `agent-inbox/delivery-turn.ts` | setzt die Session eines Fadens mit einem Lauf fort |
| `sessions/native-team.ts`, `native-handoff.ts`, `mail-delivery.ts`, `automation-run.ts` | `openLinked` im Kern, teils ohne Handlung des Nutzers |

**Durch das Tor, aber mit eigenem Startcode** (ebenso): `device-sessions/session-start.ts` (Handy) und `app/catalog-session-commands.ts` (CLI, MCP).

## Abnahmekriterien

- [x] Ein Regeltest unter `tests/lint/` vergleicht die Stellen im Code genau mit zwei Listen in einer eigenen Datei: Schreiber des Registers, darunter `session-links.ts` als benannter zweiter Schreiber der Datei bis 99, und Starts am Tor vorbei. Je Eintrag stehen Datei, Aufruf und das Ticket, das ihn abbaut.
  - Prüfung: critical · Probe mit einer neuen Datei je Liste: Der Test scheitert und nennt Datei und Aufruf · manual
- [x] Ein Eintrag, den der Code nicht mehr braucht, lässt den Test ebenfalls scheitern. So wird die Liste nur kürzer.
  - Prüfung: critical · Probe mit einem überzähligen Eintrag · manual
- [x] Auch ein umbenannter Import, ein weitergereichtes Register (`trackSession: sessionRegister.terminal`) und ein Aufruf über den Einstieg `src/main/sessions/index.ts` zählen.
  - Prüfung: critical · Eine Probe je Form · manual
- [x] Eine dritte Liste führt, wer Sessions anhält, freigibt, archiviert oder löscht: die Aufrufer von `stopRunning`, `NativeConversation.close`, `confirmLost`, `archiveSession` und `deleteHistory`.
  - Prüfung: standard · Liste im Diff, Probe mit einer neuen Stelle · manual
- [x] `docs/architecture.md` nennt die Regel in der Tabelle der Prüfer, `src/main/sessions/CLAUDE.md` in einem Satz. Am Verhalten der App ändert sich nichts.
  - Prüfung: review · Dokumente im Diff; keine Änderung unter `src/` außer der Regeldatei · manual

## Comments

**Gebaut am 30. Dezember 2026** am Stand `df1a253412`, neu gezählt mit den Typen des Compilers statt mit Namen:

- **Register:** acht Dateien, neu gegenüber der Tabelle oben ist `sessions/chat-remains.ts` (`forget`), dazu `adapters/app-data/session-links.ts` als zweiter Schreiber der Datei bis 99.
- **Starts:** neu gegenüber der Tabelle sind `device-sessions/native-chat.ts`, `device-sessions/waiting-start.ts` und `sessions/native-verification.ts`, außerdem die Helfer unter `sessions/`, die der Dienst übernimmt. Der Lauf von `agent-inbox/delivery-turn.ts` beginnt in `agent-inbox/turn-outcome.ts`; ihn baut agent-inbox/72 ab.
- **Halten:** auch `sessions/native-folder-work.ts`, das den Chat hinter einer eigenen Schnittstelle nimmt.
- **Aufrufe, die bleiben:** Acht stehen mit Grund statt Ticket in `KEPT`, etwa der Handler von `sessions.send` hinter dem Tor und die Freigabe vor dem Anbieter.
- **Zuordnung:** Welches Ticket eine Zeile abbaut, folgt dem Text von 79, 87, 99, 105 bis 109 und 126. Wer ein Ticket davon baut, prüft seine Zeilen.
- **Grenzen** stehen im Kopf von `tests/lint/session-wege.ts`: Ein Cast über `unknown`, ein berechneter Name, eine schmale eigene Schnittstelle bei Starts und Halten und ein zweiter Aufruf desselben Wegs in derselben Datei fallen nicht auf.
