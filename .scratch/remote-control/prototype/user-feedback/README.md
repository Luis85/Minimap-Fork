# User Feedback ausprobieren

Dieser Entwurf für Remote Control verwendet die Minimap-Werkbank, den früheren Kopf der Handyseite (`../teile/ScreenHeader.vue`), ihre Hinweiszeile (`../teile/ScreenNotice.vue`) sowie Nuxt UI (`UButton`, `UTextarea`). Er übernimmt die Farb- und Schriftwerte der App. Die im Browser sichtbaren Chatnachrichten, Agentenantworten und das Issue sind simuliert. Kein Netzwerkzugriff, kein echter GitHub-Auftrag. Änderungen bleiben bis zum Neuladen im Speicher.

## Lokaler Build

Im eingerichteten Worktree aus dem Projektstamm ausführen. Der eigene Einstieg ergänzt die Werkbank für diesen Entwurf um das Vite-Plugin von Nuxt UI. Der allgemeine Clickdummy-Befehl enthält dieses Plugin noch nicht. Die zusätzlichen Pakete liegen ausschließlich im ignorierten Arbeitsordner des Prototyps.

~~~sh
npm install --prefix artifacts/tmp/feedback-ui --no-audit --no-fund --ignore-scripts @nuxt/ui@4.13.3 tailwindcss@4.3.5
node .scratch/remote-control/prototype/user-feedback/build.mjs
~~~

`dist/clickdummy.html` in diesem Ordner öffnen. Die gebaute Einzeldatei funktioniert offline.

## Durchspielen

1. Im Projekt eine Nachricht beginnen, dann im Kopf „Feedback“ öffnen.
2. „Problem melden“ füllt ein Beispiel ein. Alternativ einen eigenen Text schreiben. Absenden und bei Bedarf die Rückfrage beantworten. „Direkt zum Entwurf“ überspringt die Ergänzung.
3. Im Entwurf Titel und Beschreibung prüfen und bearbeiten. Zurück zum Chat und ohne neue Antwort wieder zum Entwurf gehen. Eine neue Antwort erzeugt im Beispiel eine neue Vorschau.
4. „Issue veröffentlichen“ simuliert die Übermittlung. Die Bestätigung zeigt eine Beispielnummer. Zurück im Projekt bleibt die Eingabe aus Schritt 1 erhalten.

Die Zustände sind über `#start`, `#chat`, `#frage`, `#vorschau` und `#fertig` erreichbar. `#vorschau&auth` zeigt fehlenden GitHub-Zugang, `#vorschau&offline` nach dem Absenden einen unklaren Ausgang. „Status prüfen“ simuliert ein wiedergefundenes Issue. `#vorschau&last` enthält zwölf Schritte. Die Schaltfläche „Prototyp“ gehört zur Werkbank.
