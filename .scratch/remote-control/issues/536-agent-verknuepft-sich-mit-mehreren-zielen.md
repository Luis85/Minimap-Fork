# 536: Ein Agent verknüpft sich mit mehreren Tickets, Epics, Features, Pull Requests und Sessions

**What to build:** Ein Agent verknüpft den Chat, in dem er arbeitet, mit beliebig vielen Tickets, Features, Epics, Pull Requests und anderen Sessions, viele auf einmal, und löst sie wieder.

**Type:** task

**Blocked by:** 535

**Status:** ready-for-agent

Verwandt: 238 (heutiges Verknüpfen), 239 (Ereignisse der Verknüpfungen), 530 (Tickets am Pull Request), 533, 535, sessions/55, kosten/13

## Anlass

Der Nutzer am 31.12.2026: „Agents müssen sich mit mehreren Tickets, Epics, Features, PRs, Sessions verknüpfen können. Auch das ist Asap“

**Nutzen:** Ein Agent, der einen Release oder ein Feature führt, hat selten nur ein Ticket. Der Nutzer sieht an einer Stelle, woran er arbeitet, und kommt von dort hin und zurück.

## Befund

**Belegt** (nur gelesen, `main` auf `c192afbe31`):

- `chat.links` gibt es für CLI und MCP. Je Aufruf geht ein Ziel.
- Ein Chat hat höchstens **ein** Ticket oder Feature; ein zweites ersetzt das erste (`sharePlace` in `src/shared/sessions/chat-links.ts`, Regel aus sessions/55).
- Epics, Pull Requests, Branches und Worktrees dürfen mehrere sein.
- Eine andere Session lässt sich nicht verknüpfen; die Art fehlt.

## Abnahmekriterien

- [x] Ein Chat hat beliebig viele Tickets und Features nebeneinander, ebenso Epics und Pull Requests. Ein neues ersetzt keines mehr; `replace` alter Aufrufe schadet nicht.
  - Prüfung: critical · Vertragstest für CLI und MCP
  - Beleg: `chat-links.test.ts` („stellt ein Ticket neben das andere, auch mit dem alten „replace““), `link-places.test.ts`, CLI und MCP über `face-examples.testutil.ts`
- [ ] Neue Art „Session“: Der Agent verknüpft andere Sessions desselben Projekts, die er sehen darf. Beide Seiten zeigen die Verknüpfung. Sie gibt kein Leserecht, sendet nichts und weckt nicht.
  - Prüfung: critical · Vertragstest, auch mit einer Session, die er nicht sehen darf
- [x] Ein Aufruf nimmt mehrere Ziele zum Verknüpfen und Lösen, auch gemischt. Die Antwort nennt das Ergebnis je Ziel; ein Fehler lässt die anderen gelten. Dieselbe Form wie in 530 und 533. Ein einzelnes Ziel geht weiter wie bisher.
  - Prüfung: critical · Vertragstest mit altem und neuem Aufruf
  - Beleg: `chat-links-many.test.ts` (gemischt, doppelt, je Ziel ein Ergebnis), alter Aufruf in `chat-links.test.ts` und `own-chat.test.ts`
- [x] Was der Nutzer verknüpft hat, löst ein Agent weiter nur nach Rückfrage. Betrifft ein Aufruf mehrere davon, kommt eine Frage mit der ganzen Liste.
  - Prüfung: critical · Unit-Test
  - Beleg: `chat-links-many.test.ts` (eine Frage mit Zahl und Zeile je Ziel, Nein lässt alle stehen), aufklappbar ab elf: `NativeDecision.test.ts`, `Approvals.test.ts`
- [x] Bestehende Verknüpfungen bleiben. Verknüpfen ändert weiter keine Datei des Projekts (265) und verschiebt kein Ticket.
  - Prüfung: critical · Test mit bestehendem Bestand
  - Beleg: `link-places.test.ts` (Dateien unverändert, was in der Datei steht, zählt als Arbeit), `board-sessions.test.ts` (alte Zeilen ohne das neue Feld)
- [x] Nur das Ticket, an dem der Chat arbeitet, ist für den Autopiloten gesperrt und zeigt „braucht dich“: das, aus dem er gestartet ist, oder eines, das der Agent ausdrücklich so nennt. Verknüpft der Nutzer selbst eines, auch am Board, ist es nur verknüpft. Bestehende Verknüpfungen zählen wie bisher.
  - Prüfung: critical · Unit-Test je Fall, auch frei gestarteter Chat neben dem Autopiloten
  - Beleg: `ticket-work.test.ts` (aus dem Ticket gestartet, vom Agenten genannt, vom Nutzer verknüpft, alter Bestand, je mit Sperre und „braucht dich“), `ticket-claim.test.ts`, `queue.test.ts`, `ticket-held.test.ts`, `autopilot-sessions.test.ts`, `linked-sessions.test.ts`
- [x] Was bisher von „einem Ticket je Chat“ ausging, ist geprüft und steht hier: Kosten je Ticket (nichts doppelt gezählt), Start aus einem Ticket, Board, Abos auf „alle“ (239), Pull Request aus dem Chat.
  - Prüfung: critical · Liste im Ticket, Test je Stelle
  - Beleg: Liste unter „Geprüfte Stellen“
- [ ] Das Handy zeigt unter „Mehr zum Chat“ alle Verknüpfungen, nach Art geordnet, und löst jede einzeln. Auf der Seite des Agenten (535) stehen die Ziele seiner Sessions zusammengefasst, jedes einmal, je mit Weg dorthin.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Eine Obergrenze von mindestens 200 Zielen je Chat steht in der Beschreibung; darüber lehnt Minimap ab. Das Öffnen eines Chats mit 100 Verknüpfungen liest nicht jedes Ziel einzeln.
  - Prüfung: critical · Unit-Test und Messung in eigener Instanz

## Geprüfte Stellen (Teil 1)

- **Kosten je Ticket:** unverändert, jedes Ticket voll, Summen einmal; bloß verknüpft zählt gleich (`tests/unit/shared/costs/assignment.test.ts`).
- **Start aus einem Ticket:** Die Session arbeitet daran: Jeder Start schreibt `linkSession` ohne `linked`, auch über eine bloße Verknüpfung hinweg. Vergisst ein Weg das Feld, bleibt das Ticket gesperrt. Wege: Knopf und Dialog am Ticket, „Verknüpfen mit“ im Dialog, Start eines Features mit seinem ersten Ticket, Nacharbeit aus der Prüfung (`writeLink`), Autopilot und übergebene Pull Requests (`link-started.ts`), CLI und MCP (`board.link-session`, `chat.links` mit `working`). Vom Handy startet keine Session aus einem Ticket; Abzweigen und Übergabe nehmen keine Verknüpfung mit; Fortsetzen behält sie über `replaces`; Workflows halten das Ticket über ihr Laufjournal.
- **Von Hand verknüpft:** steht weiter in der Datei, dazu eine Zeile mit `linked: true` und dem Pfad des Tickets (`file`) auf diesem Rechner. Nur diese Zeile zählt gegen die Datei, und nur bei gleicher Kennung und gleichem Titel; nach dem Umbenennen oder Umnummerieren sperrt der Chat das Ticket wieder. Ziehen und „Verknüpfung ändern“ stufen nichts herab; zieht man eine Session von einem Ticket, an dem sie arbeitet, arbeitet sie am neuen weiter, auch wenn sie dort schon bloß verknüpft war. Wartet am selben Ticket noch die gescheiterte Verknüpfung eines Starts, behält Verknüpfen von Hand deren Bedeutung und Zielspalte. Lässt sich die Zeile nicht speichern, bleibt das Ticket gesperrt.
- **Urstand:** Der Urstand entsteht auch, wenn vorher nur ein Chat verknüpft war (`assignment.test.ts`).
- **Änderungen:** Der Worktree einer Session gilt nur für Tickets, an denen sie arbeitet (`ticket-changes.test.ts`).
- **Board:** „braucht dich“ und der dringendste Status kommen nur von Sessions, die daran arbeiten; der Chip der Session nennt zuerst dieses Ticket (`linked-sessions.test.ts`, `board.sessions.test.ts`).
- **Abos auf „alle“ (239):** bleiben ein Abo und eine Meldung je Ereignis, auch mit neuen Verknüpfungen (`link-wakes.test.ts`). Mit vielen Tickets wacht der Chat öfter auf.
- **Pull Request aus dem Chat:** hängt nicht an der Zahl der Tickets; mehrere Pull Requests gingen schon. Unverändert: Hat der Autopilot einen davon, gilt der ganze Chat als gehalten.
- **„Ticket 12“ im Chat:** bei mehreren Bereichen untippbar, nie das falsche (`chat-references.test.ts`).
- **Desktop:** „Verknüpfung ändern“ fügt hinzu und löst einzeln; Ziehen nimmt nur die Verknüpfung mit, unter der die Session steht (`workflow-writes.relink.node.test.ts`, `LinkTicketDialog.test.ts`, `SessionTree.link.test.ts`).

## Comments

- 31.12.2026, 15:22 Uhr, Projektleitung: Angelegt, dringend. Annahme: Verknüpft wird der Chat, in dem der Agent arbeitet; am Agenten selbst erscheint, was seine Sessions verknüpft haben (535). So gibt es nur eine Ablage. Höchstens ein Arbeitsstand als Schreibziel bleibt, das war nicht gefragt.

- 31.12.2026, 15:28 Uhr, Umsetzung: Bestandsaufnahme im Code (Stand `3017a7b6fd`, nur gelesen, nichts ausgeführt). Die Grenze „ein Ticket oder Feature“ sitzt in `sharePlace` (`src/shared/sessions/chat-links.ts`); Ablagen und Kostenbuch können mehrere schon, ein neues Dateiformat braucht es nicht.
  - **Muss mit:** der Kern (`src/main/device-sessions/chat-links.ts`: Liste je Aufruf, Ergebnis je Ziel, eine Rückfrage, ein Lesen je Aufruf; groß). „Verknüpfung ändern“ und Ziehen im Baum am Rechner (`relinkSession` in `src/renderer/src/stores/workflow-writes.ts`) lösen heute alle übrigen Tickets und Features (groß, weil Bedienung). `looseFrom` (`src/main/workflow/board-sessions.ts`) löst nach Titel und träfe gleichnamige Tickets anderer Bereiche (klein). Verlorene Ziele bleiben stehen, bis jemand sie löst (klein).
  - **Braucht eine Entscheidung:** Autopilot: Ein laufender Chat sperrt jedes verknüpfte Ticket (`src/shared/workflow/ticket-claim.ts`). Kosten: Jedes Ticket zeigt die Session voll, Summen zählen einmal; gestartete Sessions erben alle Tickets des Starters (`src/shared/costs/assignment.ts`). Board: Wartet die Session, zeigen alle ihre Tickets „braucht dich“ (`src/shared/workflow/board.ts`). Änderungen: Ihr Worktree gilt für alle ihre Tickets (`src/shared/git/ticket-changes.ts`). Urstand: Er entfällt für Tickets, an denen schon eine Session hängt (`src/main/workflow/assignment.ts`).
  - **Zeigt nur das erste, nichts geht verloren:** Chip und Menü der Session, Baum und flache Liste, Projektkarte, Suche, Zurück-Link der Kosten. Bei mehreren Bereichen ist „#12“ im Chat nicht mehr antippbar (`chat-references.ts`).
  - **Pull Requests** gehen schon mehrfach. Arbeitet der Chat, lässt sich keiner davon an den Autopiloten geben; hat dieser einen, gilt der ganze Chat als gehalten.
  - **Abos:** „alle“ bleibt ein Abo und ein Ereignis eine Meldung; mit vielen Tickets wacht der Chat öfter auf. Die Rückfrage listet jedes Ziel und wird bei 200 unlesbar.
  - **Neue Art „Session“:** Die Gegenseite fehlt ganz (`LinkMarks` kennt nur die eigene Richtung), ebenso das Aufräumen des Titels nach dem Löschen. Eine noch offene ältere Handyseite verwirft das ganze Blatt „Mehr zum Chat“, wenn sie die Art nicht kennt (`src/shared/remote/about.ts`); darum ein eigenes optionales Feld.
- 31.12.2026, 15:31 Uhr, Projektleitung: Vom Nutzer entschieden („accepted“), siehe neues Kriterium. Kosten bleiben, wie sie sind. Zwei Pull Requests: erst Tickets, Features, Epics und Pull Requests, dann die Art „Session“.
- 31.12.2026, Umsetzung: Teil 1 örtlich gebaut (Tickets, Features, Epics, Pull Requests). „Arbeitet an“ braucht ein Feld: `linked: true` an neuen, bloß verknüpften Zeilen in `board-sessions.json`; ohne das Feld arbeitet der Chat daran, darum gelten bestehende Verknüpfungen wie bisher. Die Handyansicht ist gebaut und durch `ChatLinks.test.ts`, `SessionAgents.test.ts` und `agent-sessions.test.ts` belegt; ihr Kriterium wartet auf den Blick des Nutzers. Offen bleibt die Art „Session“ (Teil 2).
- 31.12.2026, Umsetzung: Gemessen auf dem kleinen Rechner, mit den Tickets dieses Projekts (3.209, Dateien im Speicher, echter Leseweg, je 9 Mal): Die Verknüpfungen eines Chats zu lesen dauert im Median 59 ms mit einer und 71 ms mit 100, beide Male wird das Board einmal gelesen. 100 auf einmal verknüpfen: 96 ms. Die Messung in einer eigenen Instanz der App steht noch aus, darum bleibt das Kriterium offen.
- 31.12.2026, Umsetzung: Entscheidung der Projektleitung eingebaut (von Hand verknüpft ist nur verknüpft) und die Gegenlesung von `b9c298b3e9` abgearbeitet: Ein Arbeitsstand des Nutzers geht nie mehr vor seinem Ja, auch nicht, wenn er erst nach dem Lesen dazukam; jede Zeile einer gemischten Frage sagt, was geschieht; die 200 gelten auch bei gleichzeitigen Aufrufen; die Agentenseite liest nur neu, wenn sich ihre Sessions ändern; gescheiterte Verknüpfungen stehen je Ziel. Grenzen: Ein anderer Rechner liest nur die Datei, dort hält auch eine bloße Verknüpfung das Ticket. Dasselbe gilt hier, sobald ein bloß verknüpfter Chat endgültig gelöscht ist: Seine Kennung bleibt in der Datei, die Zeile geht mit ihm.
- 31.12.2026, Umsetzung, offen: Wirft eine Ablage mitten in einem Aufruf mit mehreren Zielen, meldet `own()` in `chat-links.ts` den ganzen Aufruf als `unavailable`, obwohl frühere Ziele schon verknüpft sind. Ein zweiter gleicher Aufruf nennt sie dann `unchanged`.
- 31.12.2026, Umsetzung: Zweite Gegenlesung abgearbeitet. Eine Session in der Datei gilt nur noch als bloß verknüpft, wenn eine Zeile das Verknüpfen von Hand in genau diesem Ticket belegt; vorher konnten eine andere Fassung im Worktree, eine doppelte Nummer oder ein gleicher Titel Arbeit still herabstufen (`ticket-work.test.ts`, `board-sessions.test.ts`). Ein alter Arbeitsstand bleibt, wenn der neue nicht zustande kommt (`chat-links-many.test.ts`). Vor dem Start liest der Autopilot die Verknüpfungen neu (`autopilot-sessions.test.ts`). Die Agentenseite liest auch beim Zurückkehren und nach einem Lauf neu, dies höchstens einmal je Minute, und sagt, wenn das erste Lesen scheitert (`use-agent-links.test.ts`, `SessionAgents.test.ts`).
- 31.12.2026, Umsetzung: Dritte Gegenlesung (`5560cf7642`): vor dem Merge nichts zu beheben. Bewusst offen, alle selten:
  - Startet ein Chat aus einem Ticket genau zwischen den zwei Schreibschritten einer Verknüpfung von Hand mit demselben Ticket, erscheint es frei. Weg: Datei und Zeile je Ticket gemeinsam über `state.serially` schreiben.
  - Verschwindet die Kennung außerhalb von Minimap aus der Ticketdatei und kommt ebenso zurück, gilt eine alte Verknüpfung von Hand wieder als bloß verknüpft. Ein Start über Minimap berichtigt es.
  - Nennt ein Agent als neuen Arbeitsstand einen, den es nicht gibt, und löst im selben Aufruf den alten, ist der alte gelöst; scheitert erst das Speichern, bleibt er. Die Antwort nennt beides richtig.
