---
stage: verify
---
# 08: Inbox-Chats im Inhalt durchsuchen

**What to build:** Der Reiter „Text“ findet auch Text in Nachrichten der Inbox-Chats, nach Inhalt, Agent und Referenz, ohne die Liste zu blockieren; Enter öffnet den Chat an der Nachricht.

**Type:** task

**Blocked by:** 03, 06

**Status:** ready-for-agent

**Früher:** `agent-inbox/16` (Teil „Suche im Inhalt“)

Plan: [App-Suche](../specs/app-suche.md), Q17, Q22. Herkunft: [agent-inbox/16](../../agent-inbox/issues/16-snooze-und-volltextsuche.md), Q26, D12 der [Agent-Inbox-Spezifikation](../../agent-inbox/spec.md).

## Abnahmekriterien

- [x] Nachrichten unter `.minimap/chats/` werden im Reiter „Text“ gefunden, nach Inhalt, Agent und Referenz.
- [x] Die Suche blockiert weder das Overlay noch die Inbox.
- [x] Enter öffnet den Chat in der Inbox an der Nachricht.
- [x] Unit-Tests; E2E: Text einer Nachricht finden und den Chat öffnen.

## Comments

- 2026-12-12: Aus agent-inbox/16 abgetrennt (Grilling App-Suche, Q11). Vertagen bleibt dort.
- 2026-12-12: AFK-fertig geprüft (ready-for-orchestrator). Auf Wunsch noch nicht übergeben: wartet auf die Abnahme des Klickdummys aus 01; danach Kriterien gegen den Dummy abgleichen und auf `ready-for-agent` setzen.
- 2026-12-12: Klickdummy abgenommen; im Lauf implement-feature auf `feature/suche` gebaut.
- 2026-12-12: Gebaut in Welle 3 und in `feature/suche` gemergt; Prüfung am Ende des Laufs. Inbox-Filter durchsucht weiter keine Nachrichtentexte (agent-inbox UI02 „P1 Volltext“ ohne Ticket).
- 2026-12-12: Prüfung am Ende des Laufs: `npm run check` mit Typprüfung, Lint, Format, Build, Budget und Qualität grün; Unit-Tests 8363 bestanden, 3 nur unter Last rot (ProjectSetup, claude-provider/turns), allein grün; `npm run quality:change` gegen 61a12688 ohne Befund; E2E fake 214 bestanden, 3 unter Last rot und allein grün, dazu 22b „Strg+F öffnet die Suche …“ nachgeführt und grün (Strg+F aus der Seitenleiste öffnet die Suche mit „Sessions“, wie im abgenommenen Klickdummy). Alle Kriterien erfüllt, in die Prüfspalte. Offen außerhalb des Tickets: Der Filter der Inbox durchsucht weiter keine Nachrichtentexte (agent-inbox UI02 „P1 Volltext“ hat kein Ticket).
- 2026-12-13: Der offene Punkt „Inbox-Filter durchsucht keine Nachrichtentexte“ ist erledigt: Die eigene Volltextsuche der Inbox kam mit agent-inbox/16 (Inbox V2: lokaler Index mit Operatoren und Chips, ein Treffer öffnet die Nachricht). In 08 ist nichts mehr offen. Dass die App-Suche diesen Index nutzt, statt selbst zu suchen, ist [suche/10](10-chat-text-ueber-den-index-der-inbox.md).
