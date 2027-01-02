# Clickdummy: Neuer Chat bis zum ersten Senden (sessions/131 und 132)

`npm run clickdummy -- sessions/neuer-chat`, als eine Datei `npm run clickdummy:build -- sessions/neuer-chat`. Entwurf zu sessions/112 und 111, Pull Request 62 im Fork.

## Durchklicken

- `#leer`: schreiben und mit Enter senden. Nach dem ersten Senden wird der Entwurf an derselben Stelle zum Chat. Vorher noch einmal „Neuer Chat“: Ist das Feld leer, geht der Fokus dorthin; steht etwas darin, öffnet sich ein zweiter Entwurf.
- `#entwuerfe`: zwei Entwürfe in der Liste. Neu laden ersetzt den Neustart, Entwürfe und begonnene Chats sind dann noch da.
- `#senden`: der Versand bleibt stehen. Inzwischen den zweiten Entwurf öffnen, einen Nachtrag schreiben oder abbrechen.
- `#fortsetzen`, `#seitenleiste`, `#terminal`: die anderen Einstiege, immer derselbe Composer.
- `#abgelehnt`: sicher nicht gesendet; mit `limit` und `platte` zwei andere Gründe.
- `#verfallen`: Das gewählte Konto gibt es nach dem Neustart nicht mehr.
- `#zwei-fenster`: Der erste Entwurf ist in einem anderen Fenster offen.
- `#unklar-beendet`, `#unklar-laeuft`, `#unklar-offen`: die drei Fälle nach einem Absturz (E395).
- Dazu mit `&`: `viele` (acht Entwürfe), `lang=en`.

## Echt und erfunden

Echt sind der Composer samt Dateien, Rechten, Modell, Aufwand und Tasten, die Zeilen der Chatliste und der Kopf des Chats. Die Statuswörter kommen aus [chat-status](../chat-status/README.md), Startschritte, Ordnernamen und die verfallene Wahl wörtlich von der Handyseite. Neu sind die Gruppe „Entwürfe“, die Zeile über dem Feld, die Vorschau der Übergabe und die Meldungen; ihre Wörter stehen in [texte.ts](texte.ts) auf Deutsch und Englisch. Erfunden sind Chats, Antworten, Anmeldung und die Terminalfläche; gespeichert wird nur im Browser.

## Vorschläge zu den vier Fragen aus Pull Request 62

1. **Wiederfinden: in der Chatliste**, als eigene Gruppe „Entwürfe“ ganz oben, mit der ersten Textzeile. Ab dem vierten steht „n weitere“, damit „braucht dich“ sichtbar bleibt. Entwürfe zählen in keinem Zähler.
2. **Schließen: behalten.** Nur ein leerer Entwurf verschwindet. Dateien, Name und Übergabetext zählen als Inhalt. „Verwerfen“ ist ein eigener Knopf; jeder verworfene Entwurf lässt sich an seiner Stelle zurückholen, eine Rückfrage braucht es dann nicht.
3. **Zweiter Klick: Fokus ins leere Feld**, sonst ein neuer Entwurf.
4. **Übergabetext: zwei Zeilen Vorschau**, ganz zu sehen mit einem Klick. Drei Häkchen wie am Handy bestimmen, was mitgeht.

## Was der Entwurf außerdem vorschlägt

- **Der Dialog „Neue Session“ entfällt für den Alltag.** Ordner mit Worktree, Anbieter mit Konto, Art und Ticket stehen über dem Feld, Modell, Aufwand und Rechte darin, der Name im Kopf. Abweichungen von der Vorgabe sind heller.
- **Die letzte Wahl gilt weiter:** Anbieter, Konto, Modell, Aufwand und Rechte der letzten Nachricht, nicht aber Ordner, Art und Ticket.
- **Jeder Entwurf sendet für sich.** Während der eine startet, lässt sich im anderen schreiben. Was nach dem Senden schon wieder im Feld steht, bleibt, auch bei Abbruch oder Ablehnung.
- **Ein Entwurf gehört einem Fenster.** Ein Klick im anderen holt das erste nach vorn.
- **Terminal:** Mit leerem Feld heißt der Knopf „Ohne Nachricht starten“, denn dort zählt schon der Start (E401).
- **Nicht gesendet:** ein Grund in zwei, drei Wörtern und der Knopf, der ihn behebt. Pull Request 62 will ein Wort, E403 für die volle Platte einen Satz. Diesen Widerspruch muss jemand auflösen.
- **Unklar:** „Ankunft unklar“ und was über den alten Prozess bekannt ist. Läuft er noch, lässt er sich nur beenden; erst danach geht „Erneut senden“, daneben „Nicht erneut senden“. Minimap sendet nie von selbst.
- **Nach dem Start** stehen Ordner, Anbieter, Art und Ticket fest; die Zeile verschwindet.

## Abgleich mit dem Composer am Handy

Vorbild sind `PhoneComposer.vue`, `ComposerDock.vue` und `components/start/` unter `src/renderer/src/phone/`.

- **Übernommen:** Ort über dem Text im selben Rahmen, Rechte und Modell darunter, Abweichungen hervorgehoben, Nachricht sofort im Verlauf mit Startschritt und „Abbrechen“, Zustimmung bei verfallener Wahl, Häkchen für die Übergabe, dieselben Wörter.
- **Bleibt verschieden:** Enter sendet am Rechner und macht am Handy eine neue Zeile. Das Handy kennt heute nur einen Entwurf je Ort; mehrere dort sind ein eigenes Ticket.

## Durchsicht mit Impeccable

Zwei unabhängige Durchsichten der Fassung davor: 23 von 40 Punkten, ein schwerer Befund (der Versand sperrte alle Entwürfe) und zehn wichtige. Die Befunde am Entwurf sind in dieser Fassung behoben, neu bewertet wurde sie nicht. Vier Befunde betreffen Bausteine der App und gehören in eigene Tickets:

- Bei 380 px bricht die Modellwahl im Composer um.
- „unklar“ und „braucht dich“ haben dieselbe Farbe; nur das Wort trennt sie.
- Das Textfeld hat keinen eigenen Fokusring.
- Gekürzte Titel in der Chatliste zeigen den vollen Titel nicht.

## Nicht dabei

Die Wahl des Agenten (133), Vorlagen, Arbeitsstand, Bilder aus dem Fenster und der Entwurf am Handy. Die Zeile über dem Feld hat Platz für den Agenten.

## Geprüft

Mit Playwright durchgeklickt, 66 Prüfungen: Neuladen, Wechsel während des Sendens, Nachtrag, Abbruch, mehrfaches Rückgängig, Ablehnung, alle Wege bei „unklar“, Terminal, Tastatur in der Liste, kein Überlauf bei 380, 600 und 700 px. Beim Senden verschiebt sich das Feld um 0 px, der Fokus bleibt. Nicht geprüft: ein echter Vorleser, zwei echte Fenster, die laufende App.
