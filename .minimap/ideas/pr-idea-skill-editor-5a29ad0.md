# Skill-Editor und Skill-Verwaltung

[Pull Request](../pull-requests/pr-idea-skill-editor-5a29ad0.md)

## Ausgangsidee

In einer eigenen Editor-Ansicht einen Skill anlegen oder bearbeiten und dabei Dateien, Tools und Workflows referenzieren. In einer Übersicht die eigenen Skills verwalten.

## Situation (Antwort vom 25.12.2026)

Während der Arbeit fallen dem Nutzer Skills ein, die Aufgaben automatisieren. Der Agent legt sie an. Über die Zeit möchte der Nutzer gezielt an ihnen arbeiten, sie verfeinern und testen. Der übliche Weg ist also: Der Agent erstellt, der Mensch verbessert.

Folge (Annahme): Der Schwerpunkt liegt auf dem Verbessern vorhandener Skills. Anlegen von Grund auf ist der seltenere Fall.

## Woran ein Skill gemessen wird (Antwort vom 25.12.2026)

Alle drei Mängel kommen vor und sollen sich verbessern lassen:

1. **Auslösen:** Der Skill springt nicht oder zur falschen Zeit an.
2. **Ausführen:** Der Agent lässt Schritte aus oder macht sie falsch.
3. **Aufwand:** Das Ergebnis stimmt, aber der Weg ist zu lang oder zu teuer.

## Stand

Ausgearbeitet am 25.12.2026. Alle Entscheidungen (D1 bis D22), Umsetzung und offene Punkte stehen in der [Spezifikation](../../.scratch/skills/spec.md); sie gilt, wo diese Notiz abweicht.

## Erste Entscheidungen

- **D1 Testen in zwei Stufen (25.12.2026):** Zuerst wertet Minimap echte Sessions aus: wo der Skill lief, wo er hakte, was er gekostet hat. Später wird aus einem solchen Fall eine feste Testaufgabe, mit der sich alte und neue Fassung vergleichen lassen. Nicht in der ersten Version: Testaufgaben.
- **D2 Projekt-Skills bearbeiten, persönliche nur anzeigen (25.12.2026):** Die Übersicht zeigt beide, auch doppelte Namen. Minimap schreibt nur unter `.claude/skills/` und `.agents/skills/` im Projekt, nie im Benutzerordner. Dafür braucht es eine neue ADR, weil ADR 0035 nur selbst erzeugte Skill-Ordner erlaubt.
- **D3 Verweise sind geprüfter Text, Werkzeuge lassen sich zusätzlich freigeben (25.12.2026):** Datei, Werkzeug und Workflow werden als normaler Text eingefügt, sind anklickbar und werden auf ihr Ziel geprüft. Ein Werkzeug kann zusätzlich in `allowed-tools` stehen. Zu beachten: Claude Code wendet `allowed-tools` eines Projekt-Skills auch in nicht vertrauten Ordnern an ([Recherche](../../.scratch/workflows/research/workflows-als-skills/agent-skills.md)). Verworfen: eigene Verweise, die nur mit Minimap funktionieren.
- **D4 Freigaben sind ein eigener Schritt (25.12.2026):** Eigener Bereich „Läuft ohne Rückfrage“, eng vorbelegt, breite Freigaben nur mit zusätzlicher Bestätigung, Unterschied vor dem Speichern. Die Übersicht zeigt je Skill, ob er Freigaben hat. Verworfen: breite Freigaben ganz sperren; ein Haken direkt am Verweis.
- **D5 Verwalten heißt finden, aufräumen und abgleichen (25.12.2026):** Suchen, filtern, öffnen, anlegen, umbenennen, duplizieren und löschen, dazu der Abgleich zwischen `.claude/skills/` und `.agents/skills/`, damit Claude Code und Codex dieselbe Fassung nutzen. Umbenennen und Löschen zeigen vorher, welche Skills und Workflows darauf verweisen.

## Was es schon gibt

- [harness-evaluation](../../.scratch/harness-evaluation/spec.md): Änderungen an Skills und Vorlagen an wiederholbaren Tickets messen. Idee, noch nicht gegrillt.
- Minimap zählt schon heute die Skill-Aufrufe je Claude-Session (`src/shared/claude-data/usage-metrics.ts`).
- [workflows/36](../../.scratch/workflows/issues/36-evals-fuer-workflow-skills.md): Testanfragen für Workflow-Skills, zurückgestellt.
- [Workflows als Skills](../../.scratch/workflows/specs/workflows-als-skills.md): Ein veröffentlichter Workflow wird zum Skill.
- [ADR 0035](../../docs/adr/0035-eigene-skill-ordner-fuer-workflows.md): Minimap schreibt nur selbst erzeugte Skill-Ordner mit Marker.
- [workflows/47](../../.scratch/workflows/issues/47-skill-bezug-in-beide-richtungen.md) und [workflows/38](../../.scratch/workflows/issues/38-aufruf-anderer-workflows-und-skills.md): Workflows verweisen auf Skills, beide offen.
- [agentenwerkzeuge](../../.scratch/agentenwerkzeuge/spec.md): Werkzeuge und ihre Rechte.

## Bezüge

- Epic `agentic-development`
- Feature `.scratch/skills`
- `.scratch/skills/issues/01-abgleich-zwischen-agenten.md`
- `.scratch/skills/issues/02-schreibregeln-und-freigaben.md`
- `.scratch/skills/issues/03-maengel-aus-sessions-erkennen.md`
- `.scratch/skills/issues/04-clickdummy.md` und die Tickets zur Umsetzung, `05` bis `13`
