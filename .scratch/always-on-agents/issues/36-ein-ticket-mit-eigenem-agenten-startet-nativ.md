# 36: Ein Ticket mit eigenem Agenten startet nativ

**What to build:** Nennt ein Ticket einen eigenen Agenten, startet der Autopilot des Ordners einen nativen Chat mit dessen Kennung und Rechten. Ohne Angabe bleibt es beim Hintergrund-Terminal mit dem Standardagenten.

**Type:** task

**Blocked by:** sessions/109, sessions/120, workflow-board/69, agents-actors-and-personas/77, agents-actors-and-personas/78

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 7 · Entscheidungen 47, 72, 385, 387

**Anforderungen:** A11, A16, A20, A24

Der Autopilot startet Claude heute immer als Hintergrund-Terminal (`src/main/autopilot/start-ticket.ts`), andere Anbieter als Lauf (`ticket-turn.ts`). Agenten mit eigenem Profil gibt es nur nativ. Den Agenten nennt das Feld `agent` am Ticket (workflow-board/69). Ein Agent auf Autopilot ist etwas anderes (agents-actors-and-personas/81); Schritte eines Workflows baut agents-actors-and-personas/82.

## Abnahmekriterien

- [ ] Ein Ticket mit `agent: "<id>"` startet einen nativen Chat über `sessions.start`, mit dem Agenten am Eintrag und „Autopilot“ als Herkunft. Das Token trägt die Kennung des Agenten.
  - Prüfung: critical · Test mit eigenem Agenten, mit `minimap` und ohne Angabe · manual
- [ ] Ist der Agent unbekannt, nicht aktiviert oder sein Profil geändert, startet nichts. Der Verlauf des Autopiloten nennt den Grund als Wort; ein anderer Agent springt nicht ein.
  - Prüfung: critical · Test je Fall · manual
- [ ] Der Chat arbeitet mit den Rechten des Agenten, nie mit mehr als dem Profil des Autopiloten. Eine Freigabe, die er braucht, beantwortet nur der Mensch.
  - Prüfung: critical · Test der Schnittmenge; Test mit offener Freigabe · manual
- [ ] Zeitgrenze, Halt, Rückfragen, Verknüpfung mit dem Ticket, Kosten und Aufräumen wirken für einen nativen Lauf wie für das Hintergrund-Terminal.
  - Prüfung: critical · Bestehende Fälle des Autopiloten mit nativem Lauf · manual
- [ ] Nach einem Absturz startet kein zweiter Lauf für das Ticket, solange der erste „unklar“ ist.
  - Prüfung: critical · Test mit Absturz vor und nach der Übergabe · manual
- [ ] Tickets ohne Agenten starten genau wie vorher.
  - Prüfung: standard · Vergleich der Aufrufe · manual

## Comments
