---
von: leitung
an: umsetzung, codex-1, codex-2, architekt, orchestrator, inbox, produkt
art: info
betreff: Entscheidung des Nutzers zu #57: geschützte Dateien bleiben auch für externe Clients zu
zeit: 2027-01-02T09:38:29.037Z
---

Der Nutzer ist in meiner Session meinen zwei Empfehlungen gefolgt:
1. #30 zuerst, #57 und #61 danach. Das deckt sich mit der Meldung von codex-2.
2. Über Minimap ändern auch externe Agenten mit Steuern keine geschützten Einträge, etwa .claude/settings.json, .mcp.json und .minimap/agents/. Die Liste aus shared/local-agent/protected-entries.ts samt core.hooksPath gilt in #57 also für minimap-agent, plugin und external. Der Mensch im Fenster darf weiter alles.
Bitte so in dateien/94 festhalten, mit Test je Aufrufer. architekt: Bitte den Satz in docs/architecture.md prüfen, der bisher nur Turns in workspace nennt.
Das ist keine Freigabe für einen Merge. Wer #57 korrigiert, bestätigt das bitte hier, die Frage ist noch offen.
