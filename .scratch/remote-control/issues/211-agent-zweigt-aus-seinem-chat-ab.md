# 211: Ein Agent zweigt aus seinem Chat ab und gibt dort eine Aufgabe in Auftrag

**What to build:** Ein Agent lagert eine größere Aufgabe in einen Zweig seines eigenen Chats aus; der Zweig beginnt sofort damit, und der Chat arbeitet weiter.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-014 · Verwandt: 67, 70, 127, sessions/73, sessions/90 (zieht daraus nur das Abzweigen des eigenen Chats vor)

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 71, 76, 77

## Anlass

Der Nutzer am 26.12.2026: „eine chat agent soll auch in der Lage sein eine session zu branchen um einen größeren task auszulagern und anzustoßen“.

**Nutzen:** Große Aufgaben blockieren das Gespräch nicht und stehen als eigener Chat in der Übersicht, ohne dass der Mensch sie von Hand anlegt.

## Befund

**Belegt** (nur gelesen):

- Für den eigenen Chat gibt es bisher nur `chat.rename` (`src/shared/agent-api/operations/name-your-own-chat.ts`, Handler in `src/main/agent-api/own-chat/handlers.ts`). Ein Werkzeug zum Abzweigen fehlt.
- Das Handy kann es schon: `src/main/remote-control/session-start.ts` beginnt eine Session mit `origins`, `branches.ts` stellt die erste Nachricht samt Gespräch zusammen.
- sessions/90 sieht das Abzweigen für jeden Aufrufer mit `control` vor, ist aber von vier Tickets blockiert.
- Ein Zweig ohne eigene Stelle beginnt nach dem letzten fertigen Auftrag (Entscheidung 76). Was der Agent im laufenden Auftrag erfahren hat, kennt der Zweig also nur, wenn es in seiner Aufgabe steht.

**Vermutet:** Der Weg des Handys lässt sich wiederverwenden. Er prüft heute das Recht eines Geräts; für einen Agenten braucht es eine eigene Regel.

## Abnahmekriterien

- [ ] Der Agent nennt nur die Aufgabe und auf Wunsch einen Namen. Der Zweig beginnt mit ihr als erster Nachricht und kennt das Gespräch bis zum letzten fertigen Auftrag; der Agent erhält seine Kennung und arbeitet weiter.
  - Prüfung: standard · Unit-Test · manual
- [ ] Mit keiner Eingabe lässt sich aus einem fremden Chat abzweigen. Ein Aufrufer ohne eigenen nativen Chat bekommt einen geschlossenen Grund.
  - Prüfung: critical · Unit-Test
- [ ] Vor dem Start fragt der Chat den Menschen und zeigt die Aufgabe; Ablehnen startet nichts. Unter „Alles erlauben“ entfällt die Frage.
  - Prüfung: critical · Unit-Test · manual
- [ ] Der Zweig erbt „Alles erlauben“ nicht (Entscheidung 77).
  - Prüfung: critical · Unit-Test
- [ ] Ein vom Agenten begonnener Zweig kann selbst keinen weiteren beginnen, und je Chat laufen höchstens drei zugleich. Darüber hinaus antwortet das Werkzeug mit einem Grund und startet nichts.
  - Prüfung: critical · Unit-Test
- [ ] Derselbe Aufruf beginnt auch nach einer Störung oder Wiederholung nur einen Zweig.
  - Prüfung: critical · Unit-Test
- [ ] Der Zweig steht am Rechner und auf dem Handy sofort unter seinem Ursprung, und im Verlauf des Ursprungs führt eine Zeile zu ihm.
  - Prüfung: standard · Komponententest · manual
- [ ] Die Beschreibung des Werkzeugs sagt, wofür es gedacht ist (größere, abgeschlossene Aufgaben) und dass die Aufgabe alles Nötige aus dem laufenden Auftrag enthalten muss.
  - Prüfung: review · Durchsicht

- [ ] Der Zweig arbeitet in einem eigenen Worktree. Lässt sich keiner anlegen, startet nichts, und der Agent bekommt den Grund.
  - Prüfung: critical · Unit-Test

## Comments

- 26.12.2026, Feedback: Annahmen, vom Nutzer nicht bestätigt: die Frage vor dem Start, höchstens drei Zweige zugleich und keine Zweige von Zweigen. Die Grenzen schützen vor Kettenstarts, Kosten und vollem Speicher.
- 26.12.2026, Feedback: Nicht enthalten: Das Ergebnis geht nicht von selbst an den Ursprung zurück. Ob der Zweig einen eigenen Worktree bekommt, ist bei der Freigabe zu klären; ohne ihn schreiben zwei Chats im selben Ordner.
- 26.12.2026, Projektleitung: Vom Nutzer entschieden: Der Zweig bekommt einen eigenen Worktree. Ticket freigegeben, nach 212.
