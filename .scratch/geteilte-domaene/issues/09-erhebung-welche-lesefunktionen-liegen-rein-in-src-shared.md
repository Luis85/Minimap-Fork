# 09: Erhebung: Welche Lesefunktionen liegen rein in `src/shared`?

**What to build:** Eine Erhebung nennt für Tickets, Board, Pull Requests, Workflows, Agenten und die Spur von Anforderung zu Ticket, welche Lesefunktionen heute ohne Electron, ohne Ports und ohne Zustand in `src/shared` liegen und was dafür fehlt.

**Type:** research

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 68, 107

**Anforderungen:** A13

## Abnahmekriterien

- [ ] Eine Tabelle im Plan nennt je Abfrage die Funktion, ihre Datei und ob sie rein ist; für jede, die es nicht ist, was zu verschieben wäre.
  - Prüfung: review · Tabelle im Abschnitt „Projekt-Kit“ des Plans · manual
- [ ] Die Erhebung nennt die Größe des Bündels als Schätzung und ob `scripts/dev/wertstrom.mjs` und der Parser der Tickets dieselben Funktionen nutzen.
  - Prüfung: review · Absatz im Plan · manual
- [ ] Braucht eine Abfrage einen Umbau, entsteht dafür ein Ticket im Bereich; 10 nennt es als Blocker.
  - Prüfung: review · Tickets im Bereich · manual

## Comments
