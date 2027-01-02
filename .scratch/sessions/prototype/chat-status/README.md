# Clickdummy: Ein Statuswort je Lage (sessions/129)

`npm run clickdummy -- sessions/chat-status`, als eine Datei `npm run clickdummy:build -- sessions/chat-status`.

## Durchklicken

- `#karten`: Übersicht. Ein Klick auf einen Chat mit „bereit“ öffnet ihn; nach knapp einer Sekunde gilt er als gelesen, und Kopf und Baum wechseln auf „wartet“. Zurück in der Übersicht steht er bei den gelesenen.
- `#tabelle`: dieselbe Übersicht als Tabelle.
- `#gelesen`: Zwei Antworten werden nach kurzer Zeit am Handy gelesen. Keine Karte wechselt dabei ihren Platz.
- `#chat-bereit`, `#chat-unklar`: geöffnete Chats.
- `#heute`: dieselben Chats mit den Wörtern von heute, zum Vergleich.
- Dazu mit `&`: `last` (30 Chats), `graustufen`, `unklar-eigen`, `terminal-wartet`, `lang=en`.

## Echt und erfunden

Echt sind Kachel, Tabelle, Zähler, Zeilen des Baums und Kopf des Chats; Wörter und Farben legt `woerter.ts` über den Katalog. Erfunden sind die Chats, der Rahmen und der Text im geöffneten Chat. Das Lesen ist mit einem Zeitgeber nachgestellt; in der App gilt die Regel aus remote-control/294: Das Ende der Antwort war zu sehen, und das Fenster war vorn. Die App hat nur ein dunkles Design, darum gibt es keine hellen Bilder.

## Ein Wort je Lage

| Lage | Deutsch | Englisch | Farbe | Titel in der Liste | Platz |
| --- | --- | --- | --- | --- | --- |
| Frage oder Freigabe offen | braucht dich | needs you | gelb, Karte getönt | kräftig | 1 |
| Ausgang einer Nachricht ungewiss | unklar | unclear | gelb, nur Rahmen | kräftig | 1, hinter „braucht dich“ |
| Fertig, Antwort ungelesen | bereit | ready | grün | kräftig | 2 |
| Agent arbeitet | läuft | running | blau, Punkt atmet | kräftig | 3 |
| Fertig und gelesen | wartet | waiting | grau, kein farbiger Rahmen | zurückgenommen | 4 |
| Terminal ohne Agenten zu Ende | beendet | ended | grau, Terminal-Zeichen statt Punkt | zurückgenommen | eigene Gruppe |

Gleich in Karten, Tabelle, Baum, Kopf des Chats, Zählern und am Handy. Der Baum und die Chatliste am Handy behalten ihre feste Folge; nur die Übersicht ordnet nach Platz.

## Antworten auf die offenen Fragen

Vom Nutzer am 1. Januar 2027 angenommen.

1. **Unklar** zählt unter „braucht dich“, am Chat steht „unklar“. Vergleich: `unklar-eigen`.
2. **Terminal:** dieselbe Regel wie im Chat. „Bereit“, bis der Nutzer das Terminal nach dem Ende des Laufs in Minimap vorn hatte. Eine fremde Session, die Minimap nur liest, ist nie „bereit“: Ob der Nutzer sie anderswo gelesen hat, weiß Minimap nicht. Vergleich: `terminal-wartet`.
3. **„Wartet“ an anderer Stelle:** Direkt am Chat darf es nichts anderes heißen. „Wartet auf deine Erlaubnis“ und „wartet auf deine Eingabe“ werden „fragt nach deiner Erlaubnis“ und „fragt nach deiner Eingabe“, am Handy ebenso „Chat wartet auf deine Antwort“ und „Der Agent wartet auf dich“. Läufe, Autopilot und Nachrichten in der Schlange behalten ihr Wort; sie sind keine Chats.
4. **Knopf „Beendet“** entfällt. Gelesene Chats, in denen sieben Tage nichts geschah, stehen zusammengefasst als „n ältere“ am Ende der Übersicht und je Gruppe im Baum. Das Archiv bleibt.

Dazu die **Reihenfolge:** Die Übersicht ordnet sich beim Betreten und bleibt dann liegen; nur ein Chat, der den Nutzer braucht, rückt sofort nach vorn (im Entwurf nicht nachgestellt).

## Aufgefallen, nicht Teil des Entwurfs

- Hinter jedem nativen Chat steht im Baum „Agenten-Session“ und nimmt dem Titel den Platz. Der Entwurf lässt es weg; mit „Chat“ als Regelfall braucht nur das Terminal einen Zusatz.
- Im Baum mit 252 px kürzt das Wort den Titel: Neben „braucht dich“ bleiben etwa sieben Zeichen („Anmeldu…“). Das ist heute schon so und gehört zu sessions/136, das den Platz in der Zeile festlegt.
- Die Kachel eines nativen Chats zeigt seine letzte Nachricht zweimal: als Zeile und noch einmal in der Fläche darunter.

## Geprüft

Chromium bei 1280 und 1030 px mit Baum, 700 px ohne: Lesen im Chat, Lesen von außen ohne Sprung, Filter, „ältere“, Deutsch und Englisch, 30 Chats, Graustufen. Kontrast der Wörter auf der Karte mindestens 7,5 zu 1, im Baum 7,9 zu 1. Nicht geprüft: Vorleser, Handy, die laufende App.
