# Markdown-Quelltext

Für die Quelltextansicht einer Markdown-Datei lädt `FilePreviewContent.vue` die Komponente `MarkdownEditor.vue` über einen dynamischen Import. In der Leseansicht bleibt der Renderer von Markdown-it zuständig. Für andere Dateiformate bleibt `FilePreviewCode.vue` erhalten. Sehr große Markdown-Dateien bleiben bei der abschnittsweisen Anzeige.

## Pflege und Lizenz

Die sieben direkten CodeMirror-6-Pakete für Ansicht, Zustand, Befehle, Suche, Klammerpaare, Sprache und Markdown sind in `package.json` einzeln versioniert. Sie stehen unter der MIT-Lizenz. Die gemeinsamen Erweiterungen liegen in `src/renderer/src/preview/markdown-editor.ts`. Die Komponente gibt Änderungen als Text an den vorhandenen Editor der Dateivorschau weiter. Der Editor bleibt für Konflikte, Entwurfsstatus und automatisches Speichern zuständig. Beim Wechsel zur Vorschau behält Vue die Instanz mit Auswahl und Rückgängig-Verlauf.

Bei einem Update mit `node scripts/package/licenses.mjs` die Lizenzliste neu erzeugen. Das Skript liest die Einträge unter `toolingDependencies` in `.fallowrc.jsonc` und schließt die transitiven Abhängigkeiten ein. Die erzeugte Liste liegt unter `build/licenses/THIRD-PARTY-LICENSES.txt`.

## Einstiegsbudget

Das Budget bleibt bei 872 912 Bytes mit zehn Prozent Toleranz. Alle sieben direkt verwendeten CodeMirror-Pakete stehen in `scripts/quality/entry-budget.json` unter `forbiddenPackages`. Nach einem Build prüft `npm run budget`, dass keines davon im statischen Einstieg der Oberfläche landet. Die Unit-Tests in `MarkdownEditor.test.ts` prüfen das tatsächliche Verhalten von Auswahl, Suche, Ersetzen, Falten und Schreibschutz.

## Formatleiste und Schreibhilfen

In einer bearbeitbaren Markdown-Quelle blendet „Formatleiste“ die Werkzeuge ein. Sie wirken auf die Auswahl oder die Zeilen der Auswahl. In „Schreibhilfen“ lassen sich Listen, Nummerierung, Aufgaben, Zitate, Codezäune, Einzug, Tabellen-Tab, URL-Verknüpfung und Umschließen einzeln abschalten. Die Wahl gilt für die offene Editorinstanz. Über die Voreinstellungen entscheidet `writingDefaults()` in `preview/markdown-writing.ts`.

Die folgenden Kürzel gelten am CodeMirror-Textfeld. Sie verwenden unter Windows und Linux Strg, unter macOS die Befehlstaste.

| Aktion | Windows und Linux | macOS |
| --- | --- | --- |
| Fett | Strg+B | Cmd+B |
| Kursiv | Strg+I | Cmd+I |
| Link | Strg+K | Cmd+K |
| Inline-Code | Strg+E | Cmd+E |
| Zwischen Lesen und dem letzten Bearbeitungsmodus wechseln | Strg+Umschalt+P | Cmd+Umschalt+P |
| Überschrift 1 bis 6 | Strg+Alt+1 bis 6 | Cmd+Alt+1 bis 6 |

`markdown-format.test.ts` vergleicht die Kombinationen je Plattform mit dem App-Menü und den UI-Befehlen. Die Formatkürzel sind dort frei. Den Moduswechsel übernimmt die Dateivorschau über den Fensterbefehl `document-edit`. CodeMirror belegt Mod+I normalerweise mit der Auswahl des übergeordneten Syntaxelements. Im Markdown-Editor erhält Kursiv Vorrang. Die Tasten des Fensters und die Belegung im Terminal bleiben unverändert.

## Blockauswahl

Ein einzelnes `/` am Anfang einer leeren Zeile öffnet die Vorlagen. Der Text dahinter filtert die Liste. Die Pfeiltasten wählen einen Eintrag, Enter übernimmt ihn. Tab und Umschalt+Tab wechseln die Platzhalter. Escape schließt die Liste und lässt den eingegebenen Text stehen. Die Auswahl lässt sich in „Schreibhilfen“ abschalten. Eingefügte Pfade und Codeblöcke lösen sie nicht aus.

## Geteilte Ansicht

Im Modus „Geteilt“ steht der Editor zunächst links. Unter 600 Pixeln Feldbreite stehen beide Seiten untereinander. Die Schaltflächen über der Teilung tauschen die Seiten, ändern die Anordnung oder vergrößern eine Seite vorübergehend. Der Trenner reagiert auf Ziehen und auf die Pfeiltasten der jeweiligen Achse. Pos1 und Ende setzen den Anteil der ersten Seite auf 20 bzw. 80 Prozent. Eingabe und Doppelklick halbieren die Ansicht. Gemerkt wird der Anteil des Editors.
