# Textsuche mit ripgrep

Entscheidung aus der [App-Suche, Q31](../../.scratch/suche/specs/app-suche.md). Status: Entwurf, wird mit [suche/06](../../.scratch/suche/issues/06-textsuche-mit-ripgrep.md) bestätigt oder verworfen.

Der Reiter „Text“ der Suche durchsucht Dateiinhalte im offenen Ordner. Minimap nutzt dafür ripgrep aus dem Paket `@vscode/ripgrep`, aufgerufen im Hauptprozess hinter einem Port. Das Binary liegt über `asarUnpack` im Paket, für Windows, macOS und Linux. ripgrep beachtet `.gitignore`, ist schnell genug für große Repos und liefert Treffer als JSON-Strom, den Minimap gebündelt an die Oberfläche gibt und bei neuer Eingabe abbricht.

Verworfen: ein eigener Grep in Node. Er wäre deutlich langsamer und bräuchte eine eigene `.gitignore`-Logik. Ebenfalls verworfen: ein dauerhafter Volltextindex. Er kostet Speicher und Pflege bei jeder Änderung, und für einen Ordner reicht die Suche zur Laufzeit.

Folgen: Das Paket wird je Plattform um etwa 4–6 MB größer. `npm install` lädt das Binary von GitHub; ohne Netz schlägt die Installation fehl, wenn es nicht im Cache liegt. Das Lizenzverzeichnis der gebündelten Pakete nimmt ripgrep (MIT/Unlicense) auf. Ohne lauffähiges Binary zeigt der Reiter „Text“ einen Fehler, die übrige Suche geht weiter.
