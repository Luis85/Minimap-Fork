# 05: Vorlagen für den Autopilot

**What to build:** Zwei neue Einstiege für Session-Vorlagen, `auto-ticket` und `auto-bug-ticket`, mit den eingebauten Vorlagen „Automatisch umsetzen“ und „Bug automatisch beheben“; für dieses Repo eine Vorlage, die `/implement-ticket` aufruft.

**Type:** task

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q5, Q6, Q7, Q25, Q26.

## Abnahmekriterien

- [ ] Einstiege `auto-ticket` (Typ `task`) und `auto-bug-ticket` (Typ `bug`) im Vorlagenformat und im Reiter „Vorlagen“ von „Workflow konfigurieren“; in `docs/agents/issue-tracker.md` nicht mehr als geplant markiert (Q25).
- [ ] Eingebaute Vorlage „Automatisch umsetzen“ in Deutsch und Englisch: im Worktree arbeiten, Subagents, Check, Ticket in die Prüfspalte; feste Antworten statt Rückfragen (Basis `HEAD`, Ergebnis bleibt auf dem Branch, kein Merge); fragen nur bei echter Unklarheit (Q5, Q6, Q7).
- [ ] Eingebaute Vorlage „Bug automatisch beheben“: zuerst nachstellen und ein roter Test, dann beheben (Q25).
- [ ] Ist der Check am Ende rot, lassen beide Vorlagen das Ticket in der Zielspalte und schreiben die Ausgabe unter `## Comments` (Q7).
- [ ] `.minimap/templates/` dieses Repos ersetzt „Automatisch umsetzen“ durch `/implement-ticket {{file}}` mit denselben festen Antworten (Q5).
- [ ] Unit-Tests für die neuen Einstiege und die Standardwahl.

## Comments
