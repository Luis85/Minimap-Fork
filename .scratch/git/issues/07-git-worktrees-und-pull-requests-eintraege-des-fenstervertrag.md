# 07: Git, Worktrees und Pull Requests: Einträge des Fenstervertrags einordnen

**What to build:** Der Nutzer ordnet die Einträge des Fenstervertrags im Bereich Git, Worktrees und Pull Requests ein: Operation des Katalogs (lesend oder schreibend, mit Stufe), fensterprivat oder entfällt.

**Type:** grilling

**Status:** ready-for-human

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 107

**Anforderungen:** A2

## Abnahmekriterien

- [ ] Eine Tabelle im Plan nennt je Eintrag die Einordnung; für jede Operation Wirkung, Stufe und ob nur der Mensch sie auslöst (A23). Zählung vom 24. Dezember 2026: 45 Anfragen, 6 Nachrichten, 11 Ereignisse; 45 fachlich, 4 fensterprivat, 2 unklar.
  - Prüfung: review · Tabelle im Plan mit Entscheidungsnummer · manual
- [ ] Für die unklaren Einträge (dazu `gitActions.run` mit Ergebnis und Strom und `git.watchBranch`) steht eine Entscheidung.
  - Prüfung: review · Zeilen in der Tabelle · manual
- [ ] Für jeden Eintrag, dessen Antwort heute nur als Ereignis kommt, steht fest, ob die Operation mit einem Ergebnis oder als Strom antwortet.
  - Prüfung: review · Spalte in der Tabelle · manual
- [ ] Umfasst lesend oder schreibend mehr als etwa 15 Operationen, nennt die Einordnung den Schnitt in mehrere Tickets, und die Folgetickets sind danach geteilt.
  - Prüfung: review · Tickets im Bereich · manual

## Comments
