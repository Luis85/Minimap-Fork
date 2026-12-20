# 03: Modell der Karte

**What to build:** Der Hauptprozess baut aus Ideen, Board, Sessions aller Anbieter, Session-Baum, Worktrees, Läufen des Autopiloten und Arbeitsständen das Modell der Projektkarte (Knoten je Stufe, abgeleitete Kanten) und schickt es über einen neuen Vertragsbereich `project-map.*` an die Oberfläche.

**Type:** task

**Plan:** Entscheidungen 2, 9, 15, 16, 18, 22, 23 der [Spec](../spec.md); ADR 0036; Logik als Vorlage in `prototype/projektkarte/karte.ts`; Quellen in `research/projektkarte/bestand-verknuepfungen.md`.

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Knoten: Idee, Feature, Ticket, Session, Worktree, Pull Request; Kanten nur abgeleitet (Feature → Idee über `ideas:`, Ticket → Feature, Session → Ticket über `sessions:` und Erbe, Session → Session über gestartet aus, abgezweigt und Nachfolge, Worktree → Session und Ticket über Branchname, Pull Request → Worktree). Jede abgeleitete Kante trägt ihre Quelle.
  - Prüfung: review · Fixture eines Ordners mit allen Kantenarten ergibt das erwartete Modell · manual
- [ ] Jede Session trägt ihren Anbieter (Claude Code, Codex, Gemini, Ollama, weitere über den Anbietervertrag) und, wo bekannt, Agent und „automatisch“; nichts setzt Claude-Transkripte voraus, was nur ein Anbieter liefert, darf fehlen.
  - Prüfung: review · Sessions von vier Anbietern im Modell, eine ohne Transkript · manual
- [ ] Abzweigung als Kante an der Session (heute `forkOf` nur in den Kosten) und gestartet aus kommen aus derselben Quelle wie der Session-Baum.
  - Prüfung: review · Session-Baum und Karte zeigen dieselben Eltern · manual
- [ ] Erledigtes ist gefaltet: geschlossene Tickets je Feature als Zahl, beendete Sessions je Ticket als Zahl, verworfene Ideen als Zahl; älter als 30 Tage (Einstellung) nur auf Wunsch.
  - Prüfung: standard · Grenzfälle 29 und 31 Tage · manual
- [ ] Das Modell folgt den Ereignissen des Kerns (Sessions, Tickets, Dateien, Worktrees) und schickt neue Stände ohne eigenes Polling; die Reihenfolge der Knoten ist stabil.
  - Prüfung: review · Leistungsvertrag zählt Abfragen bei 150 Sessions · manual
- [ ] Vertrag `project-map.*` mit Valibot-Schemas, Ergebnis mit `reason` aus geschlossener Menge, Fake-API-Antwort für Clickdummy und Webtests.
  - Prüfung: standard · Router-Tests und Fake-API · manual

## Comments

- 2026-12-20: Aus dem Grilling (Entscheidungen 2, 9, 15, 16, 18; Bestand in [research/projektkarte/bestand-verknuepfungen.md](../research/projektkarte/bestand-verknuepfungen.md)). Logik des Clickdummys in `prototype/projektkarte/karte.ts` als Vorlage.
- 2026-12-20: Übergabe an den Autopilot.
