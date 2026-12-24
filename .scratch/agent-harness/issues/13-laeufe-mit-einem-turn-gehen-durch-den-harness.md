# 13: Läufe mit einem Turn gehen durch den Harness

**What to build:** Die Wege über `AgentTurns` (Inbox, Autopilot mit einem anderen Anbieter als der Vorgabe, Antworten ohne Schreibrecht) und die unabhängige Prüfung (`NativeAgentProvider.review`) laufen als Session mit einem Turn über den Harness.

**Type:** task

**Blocked by:** 10

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 46, 72

**Anforderungen:** A6

**Wartet auf:** Pull Request #352 (Inbox im Alltag) in `main` (E143): Er bringt eine weitere Implementierung von `AgentTurns` für Codex.

## Abnahmekriterien

- [ ] Jeder dieser Läufe hat einen Eintrag im Session-Register mit seiner Herkunft und endet mit einem Ergebniswort.
  - Prüfung: standard · Test je Weg mit dem Fake-Anbieter · manual
- [ ] Das Verhalten der Aufrufer ist unverändert: Inbox, Interview, Ideation, Workflow-Assistent und Prüfung bekommen dieselben Antworten.
  - Prüfung: standard · Bestehende Tests dieser Bereiche laufen · manual
- [ ] `AgentTurns.startTurn` hat außerhalb des Harness keinen Aufrufer mehr.
  - Prüfung: review · Suche im Code, Ergebnis im Kommentar des Tickets · manual
- [ ] Antworten der Interaktionsseiten erreichen eine Session über `sessions.send` statt über `InteractionReach`, sobald agenten-zugriff/26 gebaut ist; bis dahin bleibt dieser Punkt offen und steht als Kommentar am Ticket.
  - Prüfung: review · Test oder Kommentar · manual

## Comments
