---
stage: build
---
# 03: Sessions, Tickets, Chats, Worktrees und Terminals in der Suche

**What to build:** Die Suche findet Sessions (auch archivierte und lange beendete), Features, Epics und Tickets, Inbox-Chats, Worktrees und Terminals des offenen Ordners und öffnet sie wie ein Klick, mit Mod+Enter daneben.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

Plan: [App-Suche](../specs/app-suche.md), Q12, Q15, Q16, Q19, Q25.

## Abnahmekriterien

- [ ] Quellen Sessions, Tickets (Features, Epics, Tickets; `#42` trifft Ticket 42), Chats, Worktrees, Terminals hinter `SearchSource`, aus den vorhandenen Stores.
- [ ] Archivierte und vor mehr als sieben Tagen beendete Sessions werden gefunden, stehen hinter den aktiven und sind gekennzeichnet.
- [ ] Rechts in der Zeile der Kontext (Feature, Ticket, Branch).
- [ ] Enter: Session im Hauptbereich, Ticket in den Ticket-Details, Feature im Board, Chat in der Inbox, Worktree und Terminal wie ein Klick in der Seitenleiste. Mod+Enter öffnet Sessions und Terminals daneben.
- [ ] Nur der offene Ordner.
- [ ] Unit-Tests je Quelle; E2E: Session, Ticket und Chat über die Suche öffnen.

## Comments
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 2 und in `feature/suche` gemergt; Prüfung am Ende des Laufs.
