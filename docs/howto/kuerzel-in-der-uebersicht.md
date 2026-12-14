# Kürzel in der Übersicht

Die Übersicht der Tastenkürzel (hotkeys-anzeigen) zeigt jedes Kürzel der App, gegliedert nach Bereichen: Allgemein, Suche, Gehe zu, Felder, Raster, Explorer und Session-Baum, Board, Ansicht, Terminal. Ihr Modell baut `buildKeyOverview({ host, window, m })` in `src/shared/key-overview.ts` aus zwei Quellen; der Filter ist `filterOverview` in `src/shared/key-overview-filter.ts`. Wohin ein neues Kürzel gehört, hängt davon ab, ob es ein Befehl ist.

## Befehl mit Taste: ins Register

Ein Kürzel, das einen Befehl auslöst (meist mit Modifier, im ganzen Fenster oder in einer Ansicht), ist ein Eintrag im Befehls-Register: App-Menü in `src/shared/app-menu-commands.ts`, Kürzel der Oberfläche in `uiCommands` in `src/shared/commands.ts`. Wie, sagt [Menübefehl mit Kürzel](menuebefehl-mit-kuerzel.md). Danach:

1. `commandPlaces` in `src/shared/key-overview.ts`: die Kennung mit ihrem Bereich (`area`), wo nötig dem Ort (`where`, Text unter `keyOverview.where` in `src/shared/i18n/de/key-overview.ts` und `en/`) und, außerhalb des App-Menüs, ob es auf der Startseite gilt (`windows: 'start'` oder `'both'`, sonst nur in einer Umgebung). Im App-Menü leitet die Übersicht das aus `enabled` mit `inEnvironment` ab.
2. Fehlt der Eintrag, scheitert die Typprüfung (Gruppen, die `commandPlaces` kennt) oder der Test „Vollständigkeit des Registers“ in `tests/unit/shared/key-overview.test.ts` (jede Gruppe in `src/shared/*commands.ts`). Steht dieselbe Taste schon über einen anderen Befehl da, kommt die Kennung mit `{ omit: 'Grund' }` hinein.

Titel und Tasten nimmt die Übersicht aus dem Register: Ein geänderter Titel oder eine neue Taste erscheint ohne weiteres Zutun. `visible` false fehlt, `enabled` false bleibt (Nachschlagewerk, kein Zustand). Gleiche Aktion am gleichen Ort wird eine Zeile mit allen Tasten.

## Ortsgebundenes Kürzel: in den Katalog

Eine Taste, die nur an einem Ort gilt und kein Befehl ist (Pfeiltasten im Raster, `/` im Session-Baum, Esc in der Leseansicht, Terminal-Tasten unter Windows und Linux, Rollen von Electron wie Cmd+Q), ist ein Eintrag in `keyCatalog` in `src/shared/key-catalog.ts`:

1. `area`, `keys` (Schreibweise des Registers, `Mod` für Cmd bzw. Strg, je System `{ darwin, other }`; `Click` und `Drag` für die Maus), `title`, wo nötig `where`, `windows`, `hosts` (nur diese Systeme) und `series` (Tasten als Reihe statt „oder“).
2. Texte unter `keyOverview.actions` bzw. `keyOverview.where` in `src/shared/i18n/de/key-overview.ts` und `en/`; ein vorhandener Text aus dem Katalog geht auch (`m.menu.file.close`). Ein neuer Name einer Taste, der je Sprache anders heißt (Pos1, Leertaste), kommt unter `keyOverview.keys`.

Der Handler bleibt, wo er ist: Der Katalog beschreibt nur, er steuert nichts. `tests/unit/shared/key-catalog.test.ts` prüft Texte in beiden Sprachen, Bereich und Systeme.

Dateien ohne Tests: Befehl 1 (`commandPlaces`) zusätzlich zum Rezept des Befehls, mit Ort 3; ortsgebunden 3 (Katalog, Text zweifach).
