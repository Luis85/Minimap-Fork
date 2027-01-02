# Clickdummy: Ein Composer und ein Verlauf für Rechner und Handy (composer/05, sessions/131 und 132)

`npm run clickdummy -- sessions/neuer-chat`, als eine Datei `npm run clickdummy:build -- sessions/neuer-chat`. Entwurf zu sessions/112 und 111, Pull Request 62 im Fork.

## Durchklicken

- `#leer`: schreiben und mit Enter senden. Nach dem ersten Senden wird der Entwurf an derselben Stelle zum Chat. Vorher noch einmal „Neuer Chat“: Ist das Feld leer, geht der Fokus dorthin; steht etwas darin, öffnet sich ein zweiter Entwurf.
- `#menue`, `#suche`: das Kontextmenü am Plus mit Projektsuche und Schnellaktionen; `#handy-menue` am Handy.
- `#auftrag`: „Fehler beheben“ mit zwei Angaben. Im Menü unter „So geht es hinaus“ steht der ganze Text.
- `#ticket`, `#aenderungen`, `#seitenleiste`: Das Umfeld bestimmt Vorschläge, Schnellaktionen und was schon mitgeht.
- `#lang`: eine lange Antwort mit dem Weg an ihren Anfang und zurück ans Ende.
- `#verknuepft`: ein Zähler ist offen. `#laeuft`: Der Agent arbeitet, eine Nachricht wartet. `#freigabe`: Er braucht eine Freigabe.
- `#entscheidung`: eine Entscheidung mit Auswahl, eigener Antwort und Rückfrage. `#clickdummy`: ansehen, markieren, senden; danach kommt die nächste Fassung.
- `#verlauf`, `#handy-verlauf`: derselbe Verlauf an beiden Geräten. Ein Klick neben das Feld zeigt den Composer in Ruhe.
- `#handy`: derselbe Composer mit 390 px. Enter beginnt dort eine neue Zeile. In der echten Handyseite von Remote Control: [handy](../../../composer/prototype/handy/README.md).
- `#entwuerfe`: zwei Entwürfe in der Liste. Neu laden ersetzt den Neustart, Entwürfe und begonnene Chats sind dann noch da.
- `#senden`: der Versand bleibt stehen. Inzwischen den zweiten Entwurf öffnen, einen Nachtrag schreiben oder abbrechen.
- `#fortsetzen`, `#seitenleiste`, `#terminal`: die anderen Einstiege, immer derselbe Composer.
- `#abgelehnt`: sicher nicht gesendet; mit `limit` und `platte` zwei andere Gründe.
- `#verfallen`: Das gewählte Konto gibt es nach dem Neustart nicht mehr.
- `#zwei-fenster`: Der erste Entwurf ist in einem anderen Fenster offen.
- `#unklar-beendet`, `#unklar-laeuft`, `#unklar-offen`: die drei Fälle nach einem Absturz (E395).
- Dazu mit `&`: `viele` (acht Entwürfe), `lang=en`.

## Echt und erfunden

Plus-Menü und Angaben setzt der Entwurf von außen in den Composer der App ein; im Bau gehören sie hinein. Die Projektsuche sucht in erfundenen Daten. Die Karten für Entscheidung und Clickdummy sind nachgebaut, die Entscheidung mit den Wörtern der App; die Großansicht fehlt.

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

## Kontextmenü am Plus

Der Plan dazu: [Ein Composer, ein Verlauf](../../../composer/specs/ein-composer.md). Kurz:

- **Oben die Suche** über Tickets, Dateien, Dokumente, Chats, Lieferungen und Arbeitsstände; mehrere Treffer nacheinander.
- **Schnellaktionen** passen zur Lage und füllen das Feld. Senden bleibt beim Nutzer.
- **Auftrag:** Worum geht es, welches Ergebnis, welche Angaben. Eine Wahl bringt ihre Vorgaben mit und höchstens zwei Angaben.
- **Vorgehen:** „Bei Unklarem nachfragen“ ist an und geht nur mit der ersten Nachricht hinaus, „Erst planen“ nur bei „Etwas bauen“.
- **Nichts Verstecktes:** „So geht es hinaus“ zeigt den Wortlaut vor dem Senden, „Kontext und Auftrag“ an der Nachricht danach.

Was am Chat hängt, steht nicht im Plus, sondern in der Reihe über dem Feld: Ein Zähler öffnet direkt darüber genau seine Art.

**Kein „Pull Request“:** Der Entwurf sagt „Lieferung“ (Nutzer, 2. Januar 2027).

„Platz schaffen“ und „Anleitungen“ hießen bisher „Verdichten“ und „Skills“ (composer/11). Platzhalter und Dateisuche kommen aus der App und sagen noch „Skills“.

## Abgleich mit dem Composer am Handy

Vorbild sind `PhoneComposer.vue`, `ComposerDock.vue` und `components/start/` unter `src/renderer/src/phone/`.

- **Übernommen:** Ort über dem Text im selben Rahmen, Rechte und Modell darunter, Abweichungen hervorgehoben, Nachricht sofort im Verlauf mit Startschritt und „Abbrechen“, Zustimmung bei verfallener Wahl, Häkchen für die Übergabe, dieselben Wörter.
- **Bleibt verschieden:** Enter sendet am Rechner und macht am Handy eine neue Zeile. Das Handy kennt heute nur einen Entwurf je Ort.

## Durchsicht mit Impeccable

**Erste Runde**, Entwürfe und Senden: 23 von 40 Punkten, ein schwerer Befund (der Versand sperrte alle Entwürfe) und zehn wichtige, behoben.

**Zweite Runde**, Plus-Menü, Handy und Verlauf: wieder 23 von 40, dazu eine eigene Messung im Browser. Behoben sind unter anderem:

- **Getipptes ging am Handy verloren**, wenn man zitierte oder in neuem Chat fortsetzte.
- **Der erste Tipp ging ins Leere:** Der Composer öffnete und schloss sich schon mit dem Fokus, und der Knopf rutschte unter dem Finger weg. Jetzt wecken Plus, Zähler und Senden ihn nicht, und er schließt erst nach dem Loslassen.
- **In Ruhe war nicht zu sehen, was mitgeht.** Eine Zeile nennt es jetzt.
- **„So geht es hinaus“ war unvollständig:** Übergabe, Ticket, Dateien und die Art des Auftrags fehlten.
- **Dasselbe Ticket stand dreimal da.** Das erste Ticket ist jetzt die Zuordnung, und die Suche hakt Vorhandenes an.
- **Schnellaktionen** gehen mit den Pfeiltasten, und lange Wörter sprengen nichts mehr.

**Dritte Runde**, der ganze Chat mit Karten, Lauf und Abzweigen: 24 von 40, zwei schwere Befunde, dazu eine eigene Messung im Browser. Die Grundform trägt; die Schwächen lagen dort, wo sich Abläufe kreuzen. Behoben sind:

- **Getipptes ging auf sechs Wegen verloren,** etwa bei „Eigene Antwort“ mit anschließender Auswahl oder beim Chatwechsel. Jetzt gibt es je Chat ein Ziel, das den Entwurf beiseitelegt und zurückholt.
- **„Zurücknehmen“** brachte nur den Text zurück, jetzt auch Dateien, Rückmeldungen und den Stand der Karte.
- **Nach „Unterbrechen“** hing die wartende Nachricht fest. Sie heißt dann „Nicht gesendet“ und lässt sich senden.
- **Offene Entscheidungen** verloren „braucht dich“, sobald man etwas anderes schrieb. Eine abgelehnte Freigabe verschwand spurlos.
- **Die Clickdummy-Ansicht** war bei 320 px und mit Tastatur zu eng. Der Kopf bleibt stehen, Nummern stehen an den Stellen.
- **Der Fokus** fiel nach 15 Aktionen ins Leere, und wer oben las, wurde ans Ende gerissen, wenn eine wartende Nachricht nachrückte.
- **Kleiner:** Daumen zeigen „Passt“ statt „accepted“, Kopieren zeigt einen Haken, Lieferungen haben ein Paket statt eines dritten Git-Zeichens, Neuladen behält angefangenen Text.

Nicht übernommen: „Markieren“ beim Öffnen gleich einschalten. Einen neuen Clickdummy probiert man zuerst aus.

Neu bewertet wurde die Fassung danach nicht. Was die App selbst betrifft, gehört in eigene Tickets:

- Bei schmaler Breite ragt die Modellwahl unter „Senden“ (native-agent-sessions/116); der Entwurf kürzt sie.
- „unklar“ und „braucht dich“ haben dieselbe Farbe; nur das Wort trennt sie.
- Das Textfeld hat keinen eigenen Fokusring.
- Gekürzte Titel in der Chatliste zeigen den vollen Titel nicht.
- Derselbe Zustand heißt am Rechner „wartet“ und am Handy „frei“ (sessions/130).
- Am Handy ist die Zahl am Reiter „Chats“ 10 px groß, und der Reiter der Lieferungen trägt noch einen anderen Namen.
- Der Plus-Knopf nennt für Vorleser noch die Dateisuche; der Entwurf überschreibt das.

## Nicht dabei

Die Wahl des Agenten (133), gespeicherte eigene Vorlagen, das Mikrofon und Fragen mit mehreren Möglichkeiten. „Öffnen“ zeigt im Entwurf nur einen Platzhalter. Die Zeile über dem Feld hat Platz für den Agenten.

## Geprüft

Mit Playwright durchgeklickt, 190 Prüfungen, dazu 104 an der Handyseite und 72 für gekreuzte Abläufe auf beiden (auf dem Stand davor scheiterten 58 davon): Neuladen, Wechsel während des Sendens, Nachtrag, Abbruch, mehrfaches Rückgängig, Ablehnung, alle Wege bei „unklar“, Terminal, Tastatur in der Liste, kein Überlauf von 320 bis 700 px. Dazu Suche, Schnellaktionen, Angaben, Kapsel, Zähler, Zitat, Enter am Handy und Ziele ab 44 px. Beim Senden verschiebt sich das Feld um 0 px, der Fokus bleibt. Nicht geprüft: ein echter Vorleser, zwei echte Fenster, die laufende App.
