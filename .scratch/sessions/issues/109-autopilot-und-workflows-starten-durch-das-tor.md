# 109: Autopilot, Workflows und Inbox starten durch das Tor

**What to build:** Autopilot, Workflow, Automation und Inbox rufen das Tor mit eigener Kennung und einem festen Recht: Sie starten Sessions und setzen fort, was ein Starter begonnen hat. Der Chat zeigt, wer ihn gestartet hat.

**Type:** task

**Blocked by:** 108

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 2 · Entscheidungen 72, 105, 381, 387

**Anforderungen:** A3, A9, A11, A24

Diese Starts entstehen im Kern ohne Aufrufer (Liste in 103). Das Tor kennt `owner`, `device`, `minimap-agent`, `external` und `plugin` (`src/shared/agent-api/caller.ts`), aber keine Art für Minimaps eigene Automaten. Das Handy geht schon als `device` durch das Tor.

Der Starter ist nicht der Agent (E387): Er steht als Herkunft am Chat; gearbeitet wird mit den Rechten des Agenten. Antwortet der Nutzer auf eine Rückfrage eines Autopilot-Laufs, setzt die Inbox dessen Session unter der Kennung `autopilot` fort. Zustellungen in einem Faden bleiben Läufe, bis agent-inbox/72 sie umstellt.

## Abnahmekriterien

- [ ] Der Aufrufer hat eine neue Art für Minimaps eigene Starter, mit einer Kennung je Starter (`autopilot`, `workflow`, `automation`, `inbox`). Nur der Zusammenbau erzeugt sie; kein Token, kein MCP-Client und keine Erweiterung kann sie annehmen.
  - Prüfung: critical · Test: Aufrufe mit gefälschter Art über CLI, MCP und HTTP werden abgewiesen · manual
- [ ] Die feste Liste erlaubt nur `sessions.start`, auch zum Fortsetzen einer Session mit derselben Herkunft. Jede andere Operation antwortet mit einem geschlossenen Grund, und niemand kann die Liste über eine Erteilung erweitern.
  - Prüfung: critical · Test über alle Operationen des Katalogs je Starter · manual
- [ ] Der Lauf bekommt das Token des Agenten, nie die Rechte des Starters. Bis 120 ist das `minimap`.
  - Prüfung: critical · Test: Token eines Autopilot-Laufs nennt `minimap` · manual
- [ ] Der Eintrag nennt den Starter als Herkunft, dazu Ticket oder Workflow-Lauf als Kennung. Die Liste im Fenster zeigt ihn als Wort (de/en) an der Stelle, an der heute „automatisch“ steht.
  - Prüfung: standard · Test je Starter; Komponententest · manual
- [ ] Nach einem Neustart beginnt kein Starter, bevor der Abgleich seines Ordners fertig ist (E105). Ein Start, den der Absturz traf, wird nicht wiederholt.
  - Prüfung: critical · Test mit offenem Eintrag `unclear` und mit Absturz nach der Übergabe · manual
- [ ] Limits, Konto, belegter Ordner und Zeitplan wirken wie vorher. In der Liste der Starts am Tor vorbei (103) bleibt von ihnen nur der Auftrag in einen ausgewählten Chat.
  - Prüfung: standard · Bestehende Tests der Starter; Regeltest aus 103 · manual

## Comments

- 2026-12-28: Offen, hält den Bau nicht auf: E387 sagt, Starter „dürfen nur starten“. Heute halten sie auch an: der Autopilot an der Zeitgrenze (`autopilot/time-limit.ts`), der Halt eines Workflows (`app/workflow-session-halt.ts`), die Inbox vor einer Rückfrage (`agent-inbox/session-hold.ts`). Bis zur Antwort bleibt das Anhalten ein Aufruf des Session-Dienstes im Kern (108) und kein Recht am Tor. Empfehlung: Ein Starter darf anhalten, was er selbst gestartet hat, sonst nichts.
- 2026-12-28: Offen, hält den Bau nicht auf: Ein Workflow schickt heute auch Aufträge in einen Chat, den der Nutzer ausgewählt und bestätigt hat (`reuse` in `workflow-native-delivery.ts`). Auch das ist mehr als „nur starten“. Bis zur Antwort bleibt der Weg, wie er ist, und in der Liste aus 103. Empfehlung: weiter erlauben, nur mit der Bestätigung des Nutzers.
