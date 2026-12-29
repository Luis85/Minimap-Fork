# 35: Idee: Whiteboards, auf denen sich Agenten voll ausdrücken können

**What to build:** Ein Agent gestaltet auf dem Whiteboard so frei wie ein Mensch: Er ordnet Formen, Farben, Flächen, Verbindungen und Beschreibungen an und arbeitet dort mit dem Nutzer zusammen.

Plan: [Canvas als Whiteboard](../spec.md), Entscheidungen 4, 5, 10

**Type:** task

**Status:** needs-triage

## Gedanke des Nutzers (2026-12-29)

„Whiteboards; die müssen AI-Agent-Native sein. Es müssen alle tools und möglichkeiten geboten werden damit ein ai-agent seine lösungen vollkommen ausdrücken kann. Er soll formen, farben, flächen, verbindungen und beschreibungen arrangieren und komponieren können. Der Agent Zugang bietet dafür alle nötigen tools zur Verfügung um die Mensch-Ai interaktion auf dem whiteboard zu einem kollaborativen und wertschaffenden erlebnis werden zu lassen“

## Was schon geplant ist

- [05](05-agent.md): Der Agent schlägt Diagramme, Gruppen, Verbindungen und Layouts vor, der Nutzer übernimmt oder verwirft.
- [31](31-board-chat.md): Chat am unteren Rand des Boards. [29](29-actor-freigabe.md): Actors mit eigenen Rechten.
- [whiteboards/12](../../whiteboards/issues/12-bibliothek-lesen-und-beobachten.md) und [13](../../whiteboards/issues/13-bibliothek-schreiben.md): Agenten lesen und schreiben die Bibliothek und ihre Boards.

## Was der Gedanke darüber hinaus verlangt

- **Werkzeuge zum Gestalten** in der Agenten-API: einzelne Elemente anlegen, ändern, verbinden, einfärben, gruppieren und anordnen, statt nur ein ganzes Board zu speichern.
- **Gleiche Ausdruckskraft:** Was der Mensch im Editor kann, kann auch der Agent. Fehlt etwas, ist es benannt.
- **Sehen, was entstand:** Der Agent bekommt ein Bild oder eine Beschreibung des Ergebnisses und verbessert es selbst, etwa bei Überlappungen.
- **Gemeinsam arbeiten:** Beide sehen, wer was geändert hat und woran der andere gerade arbeitet.

## Offene Fragen

- Schreibt der Agent direkt aufs Board, oder bleibt es beim Vorschlag aus 05? Denkbar ist beides: direkt in einem eigenen Rahmen, sonst als Vorschlag.
- Gilt das für alle Agenten oder zuerst nur für Sessions aus Minimap?
- Woran zeigt sich, dass die Zusammenarbeit Wert schafft?

## Abnahmekriterien

- [ ] Ein Versuch zeigt an drei echten Aufgaben, etwa Architektur, User-Flow und Ideensammlung, was ein Agent heute auf einem Board ausdrücken kann und was ihm fehlt.
  - Prüfung: review · Boards und Liste der Lücken · manual
- [ ] Die offenen Fragen sind mit dem Nutzer geklärt, 05, 29 und 31 sind damit abgeglichen, und daraus sind baubare Tickets geschnitten.
  - Prüfung: review · Entscheidung des Nutzers · Nutzer

## Comments

- 2026-12-29 · Als Gedanke festgehalten. Abgeglichen mit den vorhandenen Tickets, nicht mit dem Code des Editors.
