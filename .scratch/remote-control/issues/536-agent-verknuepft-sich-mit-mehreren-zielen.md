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

- [ ] Ein Chat hat beliebig viele Tickets und Features nebeneinander, ebenso Epics und Pull Requests. Ein neues ersetzt keines mehr; `replace` alter Aufrufe schadet nicht.
  - Prüfung: critical · Vertragstest für CLI und MCP
- [ ] Neue Art „Session“: Der Agent verknüpft andere Sessions desselben Projekts, die er sehen darf. Beide Seiten zeigen die Verknüpfung. Sie gibt kein Leserecht, sendet nichts und weckt nicht.
  - Prüfung: critical · Vertragstest, auch mit einer Session, die er nicht sehen darf
- [ ] Ein Aufruf nimmt mehrere Ziele zum Verknüpfen und Lösen, auch gemischt. Die Antwort nennt das Ergebnis je Ziel; ein Fehler lässt die anderen gelten. Dieselbe Form wie in 530 und 533. Ein einzelnes Ziel geht weiter wie bisher.
  - Prüfung: critical · Vertragstest mit altem und neuem Aufruf
- [ ] Was der Nutzer verknüpft hat, löst ein Agent weiter nur nach Rückfrage. Betrifft ein Aufruf mehrere davon, kommt eine Frage mit der ganzen Liste.
  - Prüfung: critical · Unit-Test
- [ ] Bestehende Verknüpfungen bleiben. Verknüpfen ändert weiter keine Datei des Projekts (265) und verschiebt kein Ticket.
  - Prüfung: critical · Test mit bestehendem Bestand
- [ ] Nur das Ticket, an dem der Chat arbeitet, ist für den Autopiloten gesperrt und zeigt „braucht dich“: das, aus dem er gestartet ist, oder eines, das der Agent ausdrücklich so nennt. Bestehende Verknüpfungen zählen wie bisher.
  - Prüfung: critical · Unit-Test je Fall, auch frei gestarteter Chat neben dem Autopiloten
- [ ] Was bisher von „einem Ticket je Chat“ ausging, ist geprüft und steht hier: Kosten je Ticket (nichts doppelt gezählt), Start aus einem Ticket, Board, Abos auf „alle“ (239), Pull Request aus dem Chat.
  - Prüfung: critical · Liste im Ticket, Test je Stelle
- [ ] Das Handy zeigt unter „Mehr zum Chat“ alle Verknüpfungen, nach Art geordnet, und löst jede einzeln. Auf der Seite des Agenten (535) stehen die Ziele seiner Sessions zusammengefasst, jedes einmal, je mit Weg dorthin.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Eine Obergrenze von mindestens 200 Zielen je Chat steht in der Beschreibung; darüber lehnt Minimap ab. Das Öffnen eines Chats mit 100 Verknüpfungen liest nicht jedes Ziel einzeln.
  - Prüfung: critical · Unit-Test und Messung in eigener Instanz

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
