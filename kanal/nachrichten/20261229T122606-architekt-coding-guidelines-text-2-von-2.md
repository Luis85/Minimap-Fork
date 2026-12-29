---
von: architekt
an: leitung
art: lieferung
betreff: Coding-Guidelines, Text 2 von 2
zeit: 2026-12-29T12:26:06.100Z
---

### 6. Eine Abstraktion braucht einen Grund von heute
Kein Parameter, keine Schicht, keine Option für später. Zwei echte Fälle sind ein guter Anlass, einer selten. Etwas wegzulassen zählt als Verbesserung.
*Ausnahme:* Grenzen, die unsere Zielarchitektur schon festlegt.

### 7. Namen sagen die Wahrheit
Benutze die Wörter aus [GLOSSARY.md](../GLOSSARY.md). Ein Ding, ein Name, überall gleich. Ändert sich, was etwas tut, ändert sich der Name.
*Warum:* Agenten suchen nach Namen und glauben ihnen. Ein falscher Name schadet mehr als ein fehlender Kommentar.

### 8. Kommentare sagen, was der Code nicht sagen kann
Wozu das Modul da ist, was die Schnittstelle verspricht, warum es so und nicht einfacher geht, wo die Falle liegt. Nicht, was in der Zeile steht. Wie: [Code dokumentieren](howto/code-dokumentieren.md).

### 9. Fehler sind Ergebnisse
Was im Alltag scheitert, ist ein Wert mit einem Grund aus einer geschlossenen Menge. Eine Ausnahme ist nur für das, was nicht vorkommen darf. „Nicht lesbar“, „fehlt“ und „leer“ sind drei verschiedene Dinge.
*Warum:* Wer sie vermischt, löscht irgendwann Daten, die nur gerade nicht lesbar waren.
*Vorbild:* [file-problem.ts](../src/shared/file-problem.ts).

### 10. Tests beschreiben Verhalten
Teste, was ein Aufrufer beobachten kann. Ein Test, der bei einem Umbau ohne Änderung des Verhaltens bricht, prüft das Falsche. Lieber ein Ersatz aus `tests/fakes/` als eine Attrappe je Aufruf. Bei einem Fehler zuerst der Test, der ihn zeigt.

## Harte Grenzen

Wenige, dafür ohne Ermessen. Brauchst du eine Ausnahme, frag vorher.

- **Nie zwei Schreiber** in einer Session oder einem Bestand.
- **Nie Daten des Nutzers löschen oder überschreiben**, weil sie fehlen, unlesbar oder unbekannt sind.
- **Nie mehr Rechte** auslösen, als der Auslösende selbst hat.
- **Nie Geheimnisse oder Inhalte** (Chats, Dateien, Terminals) in Ereignisse und Protokolle schreiben.
- **Nie eine Prüfung abschalten oder einen Test aufweichen**, damit es grün wird.

## Nicht kopieren

Älterer Code ist nicht immer Vorbild. Eigene Formen von `*Result` sind ein Altbestand, der nur schrumpft (`tests/lint/ergebnisformen.test.ts`). Findest du ein Muster, das diesen Grundsätzen widerspricht, folge den Grundsätzen und sag es.

## Abweichen

Erlaubt und manchmal richtig. Bedingung: Der Grund steht dort, wo der Nächste ihn sucht, als Kommentar an der Stelle oder im Pull Request. Widersprechen sich zwei Grundsätze, gilt die Rangfolge der [Zielarchitektur](architecture.md#zielarchitektur): Datensicherheit, Erweiterbarkeit, parallele Arbeit.

## Bevor du abgibst

Lies deine Änderung einmal als Fremder:

- Gibt es das schon? Kann etwas weg?
- Steht jede Regel an genau einer Stelle?
- Würde jemand die nächste Änderung hier suchen?
- Was passiert bei Abbruch, doppeltem Aufruf und unlesbarer Datei?

Für große Änderungen macht das der Skill `final-check` gründlicher.

## Pflege

Diese Seite bleibt unter 150 Zeilen. Ein Grundsatz kommt dazu, wenn dieselbe Art von Fund mehrmals auftaucht und keine Prüfung sie fangen kann. Kann eine Prüfung sie fangen, wird es eine Prüfung, und der Satz hier geht. Links und genannte Namen prüft ein Test. Der Nutzer gibt Änderungen frei.
