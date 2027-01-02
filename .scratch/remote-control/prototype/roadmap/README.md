# Clickdummy: Roadmap im Backlog am Handy (remote-control/569)

Bauen: `node .scratch/remote-control/prototype/roadmap/build.mjs`, Ergebnis `dist/clickdummy.html`. Nicht mit `npm run clickdummy`: Die Werkbank kennt Nuxt UI nicht, das die Handyseite braucht.

## Durchklicken

- `#roadmap`: nächstes Release oben, darunter Jetzt, Danach, Später; „Nicht geplant“ ist zugeklappt.
- `#release`, `#vorhaben`: ein Tipp zeigt Warum, „Fertig, wenn“, Stand und was dazugehört.
- `#arbeit`: eine andere Ansicht; links oben umschalten.
- Mit `&`: `ruhig` (nur zeigen, was abweicht), `zahlen`, `ohne-release`, `fehlt`, `unlesbar`, `lang=en`.

## Echt und erfunden

Echt sind Rahmen, Zeilen, Auswahl, Blatt und Reiter der Handyseite und der Inhalt: `roadmap.md` ist die Fassung aus Pull Request 51 im Fork (15056f8231). Gelesen wird sie in `lesen.ts`; das Ergebnis gleicht dem von `npm run ueberblick`. Die Zahlen sind damit am 2. Januar 2027 auf main 43233e774f gerechnet und festgehalten, ohne offene Pull Requests. Erfunden sind die drei Zeilen unter „Arbeit“ und die Zahlen an den Reitern.

## Was der Entwurf festlegt

- **Umschalter:** die vorhandene Auswahl bekommt einen dritten Eintrag. Sie ist bei jeder Zahl von Ansichten gleich breit, auch bei 320 px.
- **Release:** steht nur oben, nicht noch einmal unter „Jetzt“. Nur hier ein Balken.
- **Nur lesen:** kein Knopf ändert etwas. „Neu laden“ liest die Datei neu. Fehlt sie, steht das da, mit ihrem Pfad.
- **Englisch:** Now, Next, Later, Not planned. Der Inhalt der Datei wird nicht übersetzt.

## Was 570 dafür braucht

- **„Wartet auf“** hat in der Datei kein Feld; der Entwurf nimmt den Satz aus „Warum“. Vorschlag: eine Zeile `**Wartet auf:** …`.
- **Woran die App das nächste Release erkennt:** Der Entwurf nimmt das Vorhaben mit `epic:releasing-and-publishing`. Eine eigene Angabe in der Datei wäre sicherer.
- **Fortschritt:** Ein Vorhaben zählt alle Tickets seiner Bereiche, auch alte. „Mehrere Factories“ gälte so mit 69 von 131 als halb gebaut, obwohl es gerade beginnt. Darum zeigt die Liste ein Wort und keinen Balken, und auch das heißt fast überall „In Arbeit“.

## Geprüft

Chromium bei 320 und 390 px: umschalten, öffnen, schließen mit Esc, „Nicht geplant“, Englisch, fehlende Datei; kein seitliches Rollen, alle Ziele mindestens 44 px. Nicht geprüft: echtes iPhone, VoiceOver.
