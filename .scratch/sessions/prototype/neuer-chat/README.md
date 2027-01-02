# Clickdummy: Neuer Chat bis zum ersten Senden (sessions/131 und 132)

`npm run clickdummy -- sessions/neuer-chat`, als eine Datei `npm run clickdummy:build -- sessions/neuer-chat`. Entwurf zu sessions/112 und 111, Pull Request 62 im Fork.

## Durchklicken

- `#leer`: schreiben und mit Enter senden. Nach dem ersten Senden wird der Entwurf an derselben Stelle zum Chat. Vorher noch einmal „Neuer Chat“: Ist das Feld leer, geht der Fokus dorthin; steht etwas darin, öffnet sich ein zweiter Entwurf.
- `#entwuerfe`: zwei Entwürfe in der Liste. Neu laden ersetzt den Neustart, sie sind dann noch da.
- `#fortsetzen`, `#seitenleiste`, `#terminal`: die anderen Einstiege, immer derselbe Composer.
- `#abgelehnt`: sicher nicht gesendet; mit `limit` und `platte` zwei andere Gründe.
- `#unklar-beendet`, `#unklar-laeuft`, `#unklar-offen`: die drei Fälle nach einem Absturz (E395).
- Dazu mit `&`: `viele` (acht Entwürfe), `lang=en`.

## Echt und erfunden

Echt sind der Composer samt Dateien, Rechten und Tasten, die Zeilen der Chatliste und der Kopf des Chats. Die Statuswörter kommen aus [chat-status](../chat-status/README.md). Neu sind die Gruppe „Entwürfe“, die Zeile mit Ordner, Anbieter und Art, die Vorschau der Übergabe und die Meldungen. Erfunden sind Chats, Antwort und Anmeldung; die Entwürfe liegen im Speicher des Browsers.

## Vorschläge zu den vier Fragen aus Pull Request 62

1. **Wiederfinden: in der Chatliste**, als eigene Gruppe „Entwürfe“ ganz oben, mit der ersten Textzeile. Ohne Entwürfe fehlt die Gruppe. Entwürfe haben keinen Status und zählen in keinem Zähler.
2. **Schließen: behalten.** Nur ein leerer Entwurf verschwindet. Dateien und Übergabetext zählen als Inhalt. „Verwerfen“ ist ein eigener Knopf und lässt sich rückgängig machen; eine Rückfrage braucht es dann nicht.
3. **Zweiter Klick: Fokus ins leere Feld**, sonst ein neuer Entwurf.
4. **Übergabetext: zwei Zeilen Vorschau**, ganz zu sehen mit einem Klick, und er lässt sich entfernen.

## Was der Entwurf außerdem vorschlägt

- **Der Dialog „Neue Session“ entfällt für den Alltag.** Ordner, Anbieter und Art stehen über dem Feld, Modell und Rechte darin. Konto, Name, Aufwand und Worktree aus dem heutigen Dialog haben hier noch keinen Platz; das ist offen.
- **Terminal:** Mit leerem Feld heißt der Knopf „Ohne Nachricht starten“, denn dort zählt schon der Start (E401).
- **Nicht gesendet:** ein Wort für den Grund und der Knopf, der ihn behebt. Text und Auswahl bleiben. Das erfüllt „ein Wort“ aus Pull Request 62; E403 verlangt für die volle Platte einen Satz. Diesen Widerspruch muss jemand auflösen.
- **Unklar:** „Ankunft unklar“ und was über den alten Prozess bekannt ist. Läuft er noch, lässt er sich nur beenden; erst danach geht „Erneut senden“. Daneben steht „Kommt vielleicht doppelt an“. Minimap sendet nie von selbst.
- **Nach dem Start** stehen Ordner, Anbieter und Art fest; die Zeile verschwindet.

## Nicht dabei

Die Wahl des Agenten (133), das Handy, Bilder aus dem Fenster und der Arbeitsstand. Die Zeile über dem Feld hat Platz für den Agenten.

## Geprüft

Mit Playwright durchgeklickt bei 1280 px: zwei Entwürfe, Neuladen, Verwerfen und Rückgängig, Senden (das Feld verschiebt sich um 0 px, der Fokus bleibt), Ablehnung, alle Wege bei „unklar“. Bilder bei 1280 und 600 px und in Englisch. Nicht geprüft: Vorleser, zwei Fenster zugleich, die laufende App.
