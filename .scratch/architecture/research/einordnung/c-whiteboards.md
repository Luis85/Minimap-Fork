# Einordnung des Fenstervertrags: Whiteboards

Stand: 24.12.2026, Zweig `feature/zielarchitektur-umbau-tickets`. Grundlage: Plan `.scratch/architecture/specs/zielarchitektur.md` (A2, A4, A11, A23, E76, E114 bis E130). Den Vertrag legte app-whiteboards/05 an (Commit `0384a36c3`, 23.12.2026); keine der übrigen Tabellen unter `einordnung/` führt ihn.

## Vertragsdateien

`src/shared/contract/whiteboards.ts` (drei Anfragen, keine Nachricht, kein Ereignis); Route `src/main/ipc/routes/whiteboards.ts`; Kern `src/main/whiteboards/whiteboard-files.ts` und `location.ts`; Daten `src/shared/whiteboard/saved.ts`. Aufrufer in der Oberfläche: `use-whiteboard-open.ts`, `use-whiteboard-refresh.ts`, `stores/whiteboard-saves.ts`.

**Wie gelesen:** Vertrag, Route, `saved.ts` und beide Dateien des Kerns sind ganz gelesen; die Aufrufer in der Oberfläche nur gesucht, nicht gelesen.

## Zusammenfassung

Aufrufbare Einträge: **3** (3 Anfragen, 0 Nachrichten); dazu kein Ereignis.

| Einordnung | Einträge |
| --- | --- |
| lesend | 2 |
| schreibend | 1 |
| **Summe** | **3** |

Lesarten wie in den übrigen Tabellen: „Umgebung vom Fenster“ heißt, die Route nimmt sie vom rufenden Fenster; als Operation wird sie ein Argument oder kommt vom Aufrufer.

## Offene Einträge mit Frage und Empfehlung

Keiner. Die Regeln aus E76, E114 bis E130 und A11 ordnen alle drei Einträge ein: Lesen ab `see`, Schreiben mit `control` im Ordner der Wirkung.

## Eingeordnet, aber zu bestätigen

- **W1 `whiteboards.save` mit `version: null`:** Der Wert heißt „nach Rückfrage überschreiben“: Die Oberfläche fragt den Menschen und schreibt dann ohne gelesenen Stand. Ein Feld `confirmed: true` gibt es hier nicht. Eingeordnet nach E116 (3): Die ausdrückliche Angabe bleibt Pflicht, `control` genügt. Dieselbe Form hat `preview.save` im Bereich Dateien (`a-dateien.md`: „nur über den geladenen Stand (`expectedHash`), sonst mit `overwrite`“, schreibend mit `control`). Wer das enger will (Überschreiben ohne gelesenen Stand nur aus dem Fenster), braucht eine eigene Entscheidung.
- **W2 Überschneidung mit `canvas.save` und dem Bereich Dateien:** Ein Whiteboard ist eine `.canvas` im Ordner der Umgebung. Dieselbe Datei erreichen auch `canvas.save` (Studio, `c-studio.md`) und die Schreib-Operation des Bereichs Dateien. Die drei Wege schreiben alle über den Port `environment-files` gegen den gelesenen Stand; die Operationen der Whiteboards bleiben eigene, weil sie das Format prüfen (`not-a-whiteboard`, `newer-version`) und den Speicherort bestimmen.

## Anmerkungen

- Alle drei Einträge nehmen die Umgebung vom rufenden Fenster; ohne sie antwortet die Route `folder-not-open`. Kein Eintrag hängt sonst an einem Fenster: kein Abo, kein Dialog, kein Zustand je Fenster.
- Den Speicherort neuer Dateien liest der Kern bei jedem Aufruf aus `ENVIRONMENT.md` (Feld `whiteboards`, ADR `0038`); er kommt nie als Pfad vom Aufrufer. `open` und `save` mit `path` erreichen jede `.canvas` der Umgebung; ein Pfad nach außen oder ohne die Endung `.canvas` antwortet `outside`.
- `WhiteboardPage.view` in `save` und in den Antworten beschreibt, zu welcher Seite der App ein Whiteboard gehört. Das sind Daten der Datei, kein Zustand eines Fensters.
- Es gibt kein Ereignis: Die Oberfläche liest die Liste neu, wenn sie sie braucht. Ein Strom entsteht nicht.

## Tabelle

| Kennung | Zweck | Einordnung | Stufe | Antwortform | Bemerkung |
| --- | --- | --- | --- | --- | --- |
| `whiteboards.list` | Whiteboards am Speicherort mit Namen und Seite auflisten | lesend | see | Ergebnis | Umgebung vom Fenster. Nennt, was sich nicht lesen lässt, mit seinem Grund daneben (`unreadable`). Hält je Umgebung einen Zwischenstand der letzten Liste im Speicher; der gehört dem Dienst der Umgebung, nicht dem Fenster |
| `whiteboards.open` | Ein gespeichertes Whiteboard mit seiner Zeichnung lesen | lesend | see | Ergebnis | Umgebung vom Fenster; Pfad als Argument. Nur eine `.canvas` innerhalb der Umgebung, sonst `outside`; höchstens 10 MB (`too-large`); kein Whiteboard: `not-a-whiteboard`, neueres Format: `newer-version` |
| `whiteboards.save` | Zeichnung als neue Datei oder gegen den gelesenen Stand speichern | schreibend | control | Ergebnis | Umgebung vom Fenster. Drei Ziele: `new` (Name, bei vergebenem Namen `exists`), `page` (Name der Seite, zählt weiter), `file` (Pfad mit `version`, sonst `changed`). `version: null` überschreibt nach Rückfrage (W1). Scheitert das Schreiben, bleibt jede Datei, wie sie war |

## Vorschlag zur Teilung in Tickets

Je Gruppe höchstens etwa 15 Operationen. Alle drei Einträge werden Operationen; fensterprivat ist keiner.

- **WH-1 Whiteboards lesen** (lesend; 2 Einträge, 2 Operationen): `whiteboards.list`, `whiteboards.open`
- **WH-2 Whiteboards speichern** (schreibend; 1 Eintrag, 1 Operation): `whiteboards.save`. Notiz: zu `version: null` siehe W1
