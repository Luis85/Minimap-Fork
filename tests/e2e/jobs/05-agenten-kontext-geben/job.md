# Job 05: Agenten Kontext geben

> Wenn ein Agent eine Datei kennen soll, will ich sie ihm übergeben, ohne den Pfad zu tippen.

`describe` je Use Case: `Agenten Kontext geben › <Use Case>`. Bestand und Herkunft der Fälle: technik/206, `## Comments`.

## Ausgangslage

Aus Nordlicht (`seedFixtures`): Umgebung Nordlicht mit `README.md` und Ordner `docs` (`docs/Konzept.md`), die beendete Session „Startseite entwerfen“ (`…0003`).

`ausgangslage.mjs` legt zusätzlich an:

- **Session im Hintergrund:** „Startseite entwerfen“ als `background`, `idle` in `agents.json`, je Journey mit eigener `attachId` (die Mitschrift `eingabe-<attachId>` wächst sonst über Journeys hinweg). `afterEach` schreibt `agents.json` der Vorlage zurück (aus `seedFixtures`, nicht von der Platte).
- **Zwischenablage** (nur Use Case 3): Die Journey hält sie mit `holdClipboard` (tests/e2e/support/clipboard.mjs), eine Sperre gegen parallele Teile; am Ende des Falls steht ihr Text wieder wie vorher.

Keine weiteren Dateien.

## 1. Datei auf die Session ziehen

Datei: `datei-auf-die-session-ziehen.e2e.mjs`

- **Auslöser:** Eintrag aus dem Explorer auf das Terminal einer Session im Vollbild ziehen.
- **Ergebnis:** `@pfad ` steht in der Eingabe der Session, nicht abgeschickt; die Tastatur ist im Terminal.
- **Grenzen:** Ziehen im Fenster, Fokus, IPC, PTY (nachgebautes `attach`).

### Journey: Datei und Ordner stehen als @pfad in der Eingabe der Session, ohne Enter

1. Umgebung Nordlicht öffnen, Reiter „Dateien“ → Kachel „Startseite entwerfen“ zeigt ihr Terminal.
2. `README.md` auf die Kachel im Raster ziehen → das Raster bleibt, keine Session öffnet sich.
3. Kachel öffnen → Vollbild mit dem Terminal der Session.
4. `README.md` aufs Terminal ziehen → die Tastatur ist im Terminal.
5. Ordner `docs` aufs Terminal ziehen → die Tastatur ist im Terminal.
6. Mitschrift `eingabe-<attachId>` → genau `@README.md ` und `@docs `, je als Eingefügtes, ohne Enter (auch: nichts aus Schritt 2).

## 2. Datei über das Menü in die Session einfügen

Datei: `datei-ueber-das-menue-einfuegen.e2e.mjs`

- **Auslöser:** Rechtsklick auf einen Eintrag im Explorer, „In „<Session>“ einfügen“.
- **Ergebnis:** `@pfad ` steht in der Eingabe der Session, nicht abgeschickt; die Tastatur ist im Terminal.
- **Grenzen:** Kontextmenü des Systems (Hauptprozess), IPC, Fokus, PTY.

### Journey: README.md steht über „In „Startseite entwerfen“ einfügen“ in der Eingabe der Session

1. Umgebung Nordlicht öffnen, Reiter „Dateien“, Kachel „Startseite entwerfen“ öffnen → Vollbild mit dem Terminal der Session.
2. Rechtsklick auf `README.md` → Menü mit „In „Startseite entwerfen“ einfügen“, wählbar.
3. Eintrag wählen → die Tastatur ist im Terminal.
4. Mitschrift `eingabe-<attachId>` → genau `@README.md ` als Eingefügtes, ohne Enter.

## 3. Dateien und Bild aus der Zwischenablage einfügen (nur Windows)

Datei: `aus-der-zwischenablage-einfuegen.e2e.mjs`

- **Auslöser:** Strg+V im Terminal der Session; in der Zwischenablage liegen Dateien aus dem Datei-Explorer oder ein Bild.
- **Ergebnis:** Dateien stehen als volle Pfade in der Eingabe; ein Bild liest Claude Code selbst (Alt+V).
- **Grenzen:** Zwischenablage von Windows (über .NET gesetzt), Hauptprozess, PTY.

### Journey (nur Windows): Kopiertes Bild und kopierte Dateien kommen mit Strg+V bei der Session an

1. Umgebung Nordlicht öffnen, Kachel „Startseite entwerfen“ öffnen → Vollbild, die Tastatur ist im Terminal.
2. Ein Bild in die Zwischenablage legen (wie aus dem Snipping Tool), Strg+V → Mitschrift: Alt+V.
3. Zwei Dateien in die Zwischenablage legen (wie aus dem Datei-Explorer), Strg+V → Mitschrift: `"C:\Ordner mit Leerzeichen\a.txt" C:\b.txt ` als Eingefügtes, ohne Enter.

## 4. Neue Session mit Datei starten

Datei: `neue-session-mit-datei.e2e.mjs`

- **Auslöser:** Rechtsklick auf eine Datei im Explorer, „Neue Session mit Datei…“.
- **Ergebnis:** Der Dialog „Neue Session“ hat `@pfad` in der ersten Nachricht.
- **Grenzen:** Kontextmenü des Systems (Hauptprozess), IPC, Dialoge im Fenster.

### Journey: Die Datei steht als @pfad in der ersten Nachricht der neuen Session

1. Umgebung Nordlicht öffnen, Reiter „Dateien“ → `README.md` im Explorer.
2. Rechtsklick auf `README.md` → Menü mit „Neue Session mit Datei…“.
3. Eintrag wählen → „Neue Session mit Vorlage“, „Mit der Datei README.md“, „Keine Vorlage“ gewählt, Prompt `@README.md `.
4. „Recherche ohne Ticket“ wählen → Prompt beginnt mit `/research @README.md`.
5. „Weiter“ → Dialog „Neue Session“, „Erste Nachricht“ beginnt mit `/research @README.md`, „Startordner“ bedienbar, „Modell“ zur Wahl.

## 5. Pfad an eine Shell geben

Datei: `pfad-an-eine-shell-geben.e2e.mjs`

- **Auslöser:** Eintrag aus dem Explorer auf eine Shell im Feld ziehen.
- **Ergebnis:** Der absolute Pfad in der Schreibweise der Shell steht in der Eingabezeile, mit Leerzeichen dahinter, ohne Enter; die Tastatur ist in der Shell.
- **Grenzen:** Ziehen im Fenster, Fokus, IPC, PTY der Shell (`fake-shell.cjs`).

### Journey: Datei und Ordner stehen als absolute Pfade in der Eingabezeile der Shell

1. Umgebung Nordlicht öffnen, Reiter „Dateien“ → `README.md` im Explorer.
2. „Neues Terminal“ → Shell im Feld mit der Eingabezeile `fake$`.
3. `README.md` auf die Shell ziehen → die Tastatur ist in der Shell.
4. Ordner `docs` auf die Shell ziehen → die Tastatur ist in der Shell.
5. Puffer der Shell → `fake$ <Pfad README.md> <Pfad docs> ` in einer Eingabezeile (Windows `"…"`, sonst `'…'`), nichts abgeschickt.
