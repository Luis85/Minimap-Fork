# Coding-Guidelines

Für alle, die hier Code ändern, zuerst für Agenten. Eine Seite, in fünf Minuten gelesen. Sie sagt, was wir unter gutem Code verstehen und wie wir abwägen. Was eine Maschine prüfen kann, prüft die Maschine und steht nicht hier.

**Die eine Frage:** Findet die nächste Person oder der nächste Agent *eine* naheliegende Stelle für die nächste Änderung, und kann sie dort ändern, ohne den Rest zu lesen?

## So fängst du an

1. **Suche, bevor du schreibst.** `npm run code-doku:suche -- <Begriff>` zeigt, was es schon gibt. Danach die Nachbarn deiner Stelle lesen: Aufrufer und Tests.
2. **Rezept statt Rätsel.** Für häufige Änderungen steht die Reihenfolge der Dateien in [docs/howto](howto/README.md).
3. **Architektur nur, wo du sie brauchst.** [Wer entscheidet was?](howto/architektur-einstieg.md) genügt meistens. In [architecture.md](architecture.md) nur den Abschnitt zu deiner Schicht lesen.
4. **Kleinster Schritt, der die Aufgabe ganz löst.** Beim Vorbeigehen Gefundenes nennen, nicht mitbauen.

## Grundsätze

Jeder nennt den Grund. Passt der Grund an deiner Stelle nicht, passt der Grundsatz dort nicht.

### 1. Schneide nach Entscheidungen, nicht nach Schritten
Ein Modul verbirgt eine Entscheidung, die sich ändern kann: ein Format, eine Regel, einen Anbieter. Gut ist eine kleine Schnittstelle mit viel Verhalten dahinter.
*Warum:* Wer ändert, muss dann nur dieses Modul verstehen.
*Warnzeichen:* Ein Modul reicht nur weiter. Zwei Module lassen sich nur zusammen verstehen. Ein Schalter-Parameter ändert, was eine Funktion tut.
Zeilengrenzen sind eine Notbremse, kein Entwurfsziel. Eine lange, gerade Funktion ist besser als fünf, zwischen denen man springen muss.

### 2. Die Regel innen, die Welt außen
Entscheidungen sind reine Funktionen: Daten hinein, Ergebnis heraus. Dateien, Prozesse, Netz, Uhr und Fenster liegen dahinter oder darum herum.
*Warum:* Reine Regeln testet man ohne Attrappen, und sie gelten für Fenster, Handy und CLI gleich.
*Vorbild:* `quitsWhenAllClosed` und `activateShows` in [window-lifecycle.ts](../src/main/app/window-lifecycle.ts).
Einen Port gibt es für eine echte Grenze nach außen, nicht für jede Klasse.

### 3. Einmal an der Grenze prüfen, danach den Typen vertrauen
Alles Fremde (Datei, IPC, Anbieter, Netz) geht einmal durch ein Schema. Innen prüfst du nicht noch einmal.
*Warum:* Doppelte Prüfungen verdecken, wo die Garantie entsteht, und behandeln Fälle, die es nicht gibt.
*Genug Absicherung ist:* geprüft an der Grenze, geschlossene Gründe für alles, was im Alltag scheitert, sonst nichts.
*Vorbild:* Marken in [brands.ts](../src/shared/brands.ts).

### 4. Mach Falsches unmöglich statt verboten
Lass den Typ verlangen, was sonst jemand vergisst: geschlossene Mengen, eine Pflichtzeile je Fall, keine Paare von Wahrheitswerten, die sich widersprechen können.
*Warum:* Ein Typfehler erreicht jeden Agenten sofort, ein Satz in einem Dokument nicht.
*Vorbild:* `FOLDER_RULES` in [folder-rules.ts](../src/main/adapters/app-data/folder-rules.ts): Eine neue Datei ohne Zeile übersetzt nicht.

### 5. Jedes Wissen hat einen Besitzer
Eine Regel, eine Liste, ein Zustand, ein Schreiber. Doppeltes *Wissen* zusammenführen, ähnlichen *Code* aushalten, bis klar ist, dass er sich aus demselben Grund ändert.
*Warum:* Zwei Listen laufen auseinander. Eine zu frühe gemeinsame Abstraktion koppelt, was nicht zusammengehört.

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
