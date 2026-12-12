# Markdown-Quelltext

Für die Quelltextansicht einer Markdown-Datei lädt `FilePreviewContent.vue` die Komponente `MarkdownEditor.vue` über einen dynamischen Import. In der Leseansicht bleibt der Renderer von Markdown-it zuständig. Für andere Dateiformate bleibt `FilePreviewCode.vue` erhalten. Sehr große Markdown-Dateien bleiben bei der abschnittsweisen Anzeige.

## Pflege und Lizenz

Die sieben direkten CodeMirror-6-Pakete für Ansicht, Zustand, Befehle, Suche, Klammerpaare, Sprache und Markdown sind in `package.json` einzeln versioniert. Sie stehen unter der MIT-Lizenz. Die gemeinsamen Erweiterungen liegen in `src/renderer/src/preview/markdown-editor.ts`. Die Komponente gibt Änderungen als Text an den vorhandenen Editor der Dateivorschau weiter. Der Editor bleibt für Konflikte, Entwurfsstatus und automatisches Speichern zuständig. Beim Wechsel zur Vorschau behält Vue die Instanz mit Auswahl und Rückgängig-Verlauf.

Bei einem Update mit `node scripts/package/licenses.mjs` die Lizenzliste neu erzeugen. Das Skript liest die Einträge unter `toolingDependencies` in `.fallowrc.jsonc` und schließt die transitiven Abhängigkeiten ein. Die erzeugte Liste liegt unter `build/licenses/THIRD-PARTY-LICENSES.txt`.

## Einstiegsbudget

Das Budget bleibt bei 872 912 Bytes mit zehn Prozent Toleranz. Alle sieben direkt verwendeten CodeMirror-Pakete stehen in `scripts/quality/entry-budget.json` unter `forbiddenPackages`. Nach einem Build prüft `npm run budget`, dass keines davon im statischen Einstieg der Oberfläche landet. Die Unit-Tests in `MarkdownEditor.test.ts` prüfen das tatsächliche Verhalten von Auswahl, Suche, Ersetzen, Falten und Schreibschutz.
