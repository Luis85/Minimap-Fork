# 35: Idee: Whiteboards, auf denen sich Agenten voll ausdrücken können

**What to build:** Ein Agent gestaltet auf dem Whiteboard so frei wie ein Mensch: Er ordnet Formen, Farben, Flächen, Verbindungen und Beschreibungen an und arbeitet dort mit dem Nutzer zusammen.

Plan: [Canvas als Whiteboard](../spec.md), Entscheidungen 4, 5, 10

**Type:** task

**Status:** needs-triage

## Gedanke des Nutzers (2026-12-29)

„Whiteboards; die müssen AI-Agent-Native sein. Es müssen alle tools und möglichkeiten geboten werden damit ein ai-agent seine lösungen vollkommen ausdrücken kann. Er soll formen, farben, flächen, verbindungen und beschreibungen arrangieren und komponieren können. Der Agent Zugang bietet dafür alle nötigen tools zur Verfügung um die Mensch-Ai interaktion auf dem whiteboard zu einem kollaborativen und wertschaffenden erlebnis werden zu lassen“

## Entscheidungen des Nutzers (2026-12-29)

- **Direkt zeichnen:** Agenten zeichnen selbst auf das Board, nicht nur als Vorschlag.
- **Völlig frei:** Dazu gehören Polygone und Bézierkurven, nicht nur fertige Formen.
- **Diagramme und Charts:** Agenten haben alle Werkzeuge und Vorlagen, um hochwertige Diagramme und Charts anzulegen und zu ändern.

## Was schon geplant ist

- [05](05-agent.md): Der Agent schlägt Diagramme, Gruppen, Verbindungen und Layouts vor, der Nutzer übernimmt oder verwirft.
- [31](31-board-chat.md): Chat am unteren Rand des Boards. [29](29-actor-freigabe.md): Actors mit eigenen Rechten.
- [whiteboards/12](../../whiteboards/issues/12-bibliothek-lesen-und-beobachten.md) und [13](../../whiteboards/issues/13-bibliothek-schreiben.md): Agenten lesen und schreiben die Bibliothek und ihre Boards.

## Was der Gedanke darüber hinaus verlangt

- **Werkzeuge zum Gestalten** in der Agenten-API: einzelne Elemente anlegen, ändern, verbinden, einfärben, gruppieren und anordnen, statt nur ein ganzes Board zu speichern.
- **Freies Zeichnen:** Polygone und Bézierkurven mit Füllung, Kontur und Ebene, auch nachträglich Punkt für Punkt änderbar.
- **Diagramme und Charts als Objekte:** Ein Chart behält seine Daten, ein Diagramm seine Knoten und Verbindungen. So lassen sie sich ändern, statt neu gezeichnet zu werden.
- **Vorlagen für Agenten:** auffindbar, mit Beschreibung und Beispiel, wofür sie taugen.
- **Gleiche Ausdruckskraft:** Was der Mensch im Editor kann, kann auch der Agent. Fehlt etwas, ist es benannt.
- **Sehen, was entstand:** Der Agent bekommt ein Bild oder eine Beschreibung des Ergebnisses und verbessert es selbst, etwa bei Überlappungen.
- **Gemeinsam arbeiten:** Beide sehen, wer was geändert hat und woran der andere gerade arbeitet.

## Offene Fragen

- Darf der Agent auch Elemente des Nutzers direkt ändern oder löschen, oder nur eigene? Immer nötig: ein Schritt zurück je Änderung des Agenten und kein stilles Überschreiben. Der Vorschlag aus 05 bliebe dann eine Wahl des Nutzers.
- Wie speichert das Format Polygone, Kurven und Charts, sodass andere Programme für JSON Canvas das Board weiter öffnen?
- Kann auch der Mensch Polygone, Kurven und Charts im Editor bearbeiten? Sonst entstünde etwas, das nur der Agent ändern kann.
- Gilt das für alle Agenten oder zuerst nur für Sessions aus Minimap?
- Woran zeigt sich, dass die Zusammenarbeit Wert schafft?

## Abnahmekriterien

- [ ] Ein Versuch zeigt an drei echten Aufgaben, etwa Architektur, User-Flow und ein Chart aus Zahlen, was ein Agent heute auf einem Board ausdrücken kann und was ihm fehlt.
  - Prüfung: review · Boards und Liste der Lücken · manual
- [ ] Die offenen Fragen sind mit dem Nutzer geklärt, 05, 29 und 31 sind damit abgeglichen, und daraus sind baubare Tickets geschnitten.
  - Prüfung: review · Entscheidung des Nutzers · Nutzer

## Comments

- 2026-12-29 · Vom Nutzer ergänzt: direkt und frei zeichnen, Diagramme und Charts mit Vorlagen.
- 2026-12-29 · Als Gedanke festgehalten. Abgeglichen mit den vorhandenen Tickets, nicht mit dem Code des Editors.
