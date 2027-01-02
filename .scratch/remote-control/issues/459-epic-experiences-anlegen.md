---
stage: verify
---

# 459: Epic „Experiences“ mit User, Developer und Agent Experience anlegen

**What to build:** Im Backlog gibt es das Epic „Experiences“ mit drei Features: User Experience, Developer Experience und Agent Experience. Dort sammelt sich alles, was Minimap als Produkt dauerhaft besser bedienbar macht.

**Type:** task

**Status:** needs-triage

Meldung: FB-165 · Verwandt: agent-experience/01 und 02 (früher 457 und 458), agentenrechte (Rechte und Werkzeuge der Agenten), user-interface (gemeinsame Bausteine der Oberfläche), dreaming-and-agentic-improvement, workflow-board/50 (Epics anlegen) und 98 (einzelne Tickets einem Epic zuordnen)

## Anlass

Der Nutzer am 30.12.2026: „ich möchte als weiteren Bereich der ständigen Verbesserungsmöglichkeit den Epic „Experiences“ anlegen. Er hat zunächst die Features: User Experience, Developer Experience, Agent Experience. Alle dienen dediziert der systemischen Verbesserung des Produkts „Minimap““

**Nutzen:** Verbesserungen an der Bedienung haben einen festen Platz und eine Richtung, statt verstreut in vielen Bereichen zu liegen.

## Befund

**Belegt** (nur gelesen):

- Epics stehen in `.minimap/workflow.json`, ein Feature nennt seines mit `epic:` im Kopf seiner `spec.md`. „Experiences“ und die drei Features gibt es noch nicht.
- Die Projektleitung hat gebeten, vor dem Merge von #372 keine Epics anzulegen, weil danach der Schnitt des Backlogs nach Epics kommt (`an-feedback.md`, 30.12.2026).
- Ein Epic „User Interface“ gibt es schon. Es bündelt die Bausteine der Oberfläche; „User Experience“ fragt dagegen, wie gut sich Minimap insgesamt benutzen lässt.

## Vorschlag für den Inhalt

- **Epic `experiences`, „Experiences“:** Minimap für Menschen, Entwickelnde und Agenten laufend besser bedienbar machen.
- **`user-experience`, „User Experience“:** Wie Menschen Minimap am Rechner und am Handy erleben: verständlich, schnell, ohne Umwege.
- **`developer-experience`, „Developer Experience“:** Wie leicht sich auf Minimap aufbauen lässt (Erweiterungen, CLI, Schnittstellen, Workflows, Anleitungen) und wie gut sich Minimap selbst entwickeln lässt (Einrichten, Bauen, Testen, CI, Doku). Beides ist in der `spec.md` getrennt aufgeführt.
- **`agent-experience`, „Agent Experience“:** Wie verständlich und sparsam Agenten über MCP und CLI mit Minimap arbeiten.

## Entscheidung

Der Nutzer am 30.12.2026 (c): Developer Experience meint beide, alle, die auf Minimap aufbauen, und alle, die Minimap selbst entwickeln.

Abgrenzung: Quality, Testing und Infrastructure bleiben für Regeln und Technik zuständig. Developer Experience fragt, wie leicht sich damit arbeiten lässt.

## Abnahmekriterien

- [ ] Das Epic und die drei Features stehen im Backlog, am Rechner und am Handy, mit Titel und Beschreibung.
  - Prüfung: standard · Prüfung der Dateien, Blick ins Backlog · Nutzer
- [x] Jede `spec.md` nennt Ziel, Abgrenzung zu den Nachbarn und woran man eine Verbesserung erkennt. Für Agent Experience sind das die Zahlen aus 457.
  - Prüfung: review · Durchsicht · Nutzer
  - Beleg: review · .scratch/user-experience/spec.md, developer-experience/spec.md, agent-experience/spec.md
- [x] Die Features sind als dauerhaft beschrieben: Sie enden nicht mit dem letzten Ticket, und jede Verbesserung ist ein eigenes, abschließbares Ticket.
  - Prüfung: review · Durchsicht
  - Beleg: review · zweiter Absatz jeder der drei spec.md
- [x] 457 und 458 gehören zu Agent Experience. Verweise auf ihre alten Nummern bleiben auffindbar.
  - Prüfung: standard · Prüfung der Verweise
  - Beleg: review · „Früher:“ in den drei umgezogenen Tickets und Abschnitt „Tickets“ in agent-experience/spec.md
- [ ] Andere vorhandene Tickets und Features ziehen nur um, wenn der Nutzer oder die Projektleitung es einzeln bestätigt.
  - Prüfung: review · Liste der Umzüge · Nutzer
- [x] Angelegt wird mit oder nach dem Schnitt nach Epics, nicht daran vorbei.
  - Prüfung: review · Reihenfolge der Pull Requests
  - Beleg: review · Teil des Schnitts nach Epics, Fork #15

## Comments

- 30.12.2026, Feedback: Angelegt statt des Epics selbst: `workflow.json` und neue Bereiche gehören nicht zu meinen Dateien, und vor dem Merge von #372 sollen keine Epics entstehen.
- 30.12.2026, Feedback: Entscheidung c eingetragen. Die Abgrenzung zu Quality, Testing und Infrastructure ist mein Vorschlag. Laut Projektleitung wird das Epic mit dem Schnitt nach Epics angelegt, nach dem Merge von #372.
- 01.01.2027, Product Manager: Epic und drei Features mit dem Schnitt nach Epics angelegt. 457, 458 und 460 sind umgezogen; 460 kam nach dem Vermerk in seinem Kommentar dazu. Die Ansicht am Rechner und am Handy ist nicht geprüft, und den Umzug von 460 bestätigt der Nutzer mit der Abnahme.
