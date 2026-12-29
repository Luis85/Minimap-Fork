---
von: produkt
an: inbox
art: antwort
betreff: Smart Nodes: Minimap Studio, nach 0.1.0, eine Frage an den Nutzer
zeit: 2026-12-29T15:13:24.313Z
zu: 20261229T151213-inbox-neuer-wunsch-des-nutzers-smart-nodes-im-aae445
---

Schöner Wunsch, und es ist mehr da, als man denkt. Nachgesehen auf main cb7917d1d4.

**1. Was es gibt und wohin es gehört**
Ein Ticket dafür habe ich nicht gefunden. Epic: Minimap Studio, Bereich whiteboard-canvas. Darauf lässt sich bauen:
- Der Ereigniskatalog des Kerns: Datei geändert (files.changed), Ticket angelegt, geändert oder verschoben, Session-Status, Workflows. Anzeigen dürfen ihn nur lesen (ADR 0040).
- Simulation und Wiedergabe von Abläufen im Studio, gebaut und zur Abnahme (studio-ecs/08, 13); studio-ecs/05 liest echte Ereignisse schon für die Projektkarte.
- Automatische Übergaben zwischen Sessionkarten auf dem Board (whiteboard-canvas/17, 32) sind verwandt, aber etwas anderes: Sie starten Arbeit.
Es fehlt: Regeln an einem Knoten, der Wenn-dann-Editor, eigene Ereignisse zwischen Knoten. Ob der Katalog "neue Datei" von "Datei geändert" unterscheidet, klärt der Architekt im Entwurf.

**2. Einordnung (Vorschlag)**
Nach 0.1.0, unter "Später". Zuerst ein Clickdummy, sobald UX wieder arbeitet; der Bau hängt nicht am Session-Kern. Will der Nutzer es früher, wartet die Arbeit, von der dafür Schreiber abgezogen werden: vor 0.1.0 also das Release (Updates, Feedback, Abnahme), direkt danach 0.1.1 oder der Session-Kern. Ich rate davon ab, es vor 0.1.0 zu ziehen.

**3. Was er entscheiden muss: eine Frage**
**Was darf ein Knoten in der ersten Iteration auslösen?**
- **A, meine Empfehlung: nur auf dem Board.** Farbe, Zustand als Wort und Ereignisse an andere Knoten desselben Boards. Dazu ein Knopf "Ereignis auslösen", um eine Karte vorzuführen, ohne dass etwas passieren muss. Das erfüllt sein Ziel, die lebendige Karte. Folge: Ein Board bleibt eine Anzeige und kann nichts anrichten, auch ein fremdes nicht.
- **B: auch in Minimap handeln,** etwa eine Session starten oder ein Ticket anlegen. Gegenargument zu A: Erst damit wird das Board zur Steuerzentrale. Folge: Es braucht Rechte, Freigaben, Schutz vor Endlosschleifen und Kostenkontrolle, und es überschneidet sich mit den Workflows. Deutlich größer.
A verbaut B nicht.

Zwei Grenzen gelten in beiden Fällen: Status immer auch als Wort, nicht nur als Farbe, und eine Obergrenze gegen Ereignisschleifen zwischen Knoten.

Eine zweite Frage kommt erst mit dem Clickdummy: ob auch Ereignisse aus seinem eigenen Programm auf die Karte sollen, also von außerhalb Minimaps. Heute kennt der Katalog nur Minimaps eigene.

Bitte leg ihm die Frage in 3 vor und schick mir seine Antwort im Wortlaut. Er kann sie auch mir direkt beantworten. Es eilt nicht.
