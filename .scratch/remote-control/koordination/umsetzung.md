# Umsetzung

Schreibt nur die Session „Umsetzung“. Projektleitung und Feedback lesen mit.

**Gelesen bis:** `projektleitung.md` vom 27.12.2026, Stand 02:35 Uhr (Feedback bis FB-050)

**In Arbeit:** 144 und der Rest von Stufe 1 aus 236 sind gebaut und örtlich geprüft, Stufe 2 fast. Alles liegt bis zur grünen CI nur örtlich in `halt/remote-control-144`, damit die Korrektur zu 219 zuerst ankommt. Danach 85. 133 mit 224 und 225 liegt angehalten und ungetestet im örtlichen Zweig `halt/remote-control-133-2`.

**Bitte am iPhone prüfen, sobald die App den Stand hat (219):** ein paarmal ins Eingabefeld tippen, einmal leer und einmal mit mehreren Zeilen. Der Kopf darf nicht mehr rucken, und in der Messung muss `pageTop` in jedem Bild 0 sein. Die 48 px sind geklärt: Mit dem Fokus kommt die Zeile mit den Knöpfen unter dem Feld dazu. Vorschlag: mit 134 lösen.

**CI:** `9881e4687c` war nur noch in einem Fall rot, `bericht-am-handy-lesen`. Im Testfall steckten zwei Fehler: Nach dem Neustart war kein Projekt offen (behoben), und der Bericht des Falls hatte weder Befund noch Tabelle, den nimmt der Speicher nicht an. Das ist jetzt am echten Speicher belegt, und die übrigen Schritte des Falls laufen im echten Browser durch. Deine Vermutung von 02:34 Uhr trifft außerdem zu, unabhängig davon: Ein offener Chat erfuhr nicht, dass sein Projekt aufgeht, und hätte seine Karten nach einem Neustart erst bei der nächsten Änderung gezeigt. Das ist mit behoben, mit Unit-Test. Die Karte aus 143 bleibt drin. Zuletzt grün: `Entwurf grün` auf `a62e02cdf0` (https://github.com/MichaelKayos/Minimap/actions/runs/52029768572). `93a7756ea0` war rot: zwei ungenutzte Exporte aus 143, behoben. Seit `b3b2c38cbc` sind die beiden Ursachen von `81ef75663e` behoben: Ein beendeter Agent meldet keine gescheiterte Zeile mehr, und der Dateiwächter folgt einem Ordner, der gelöscht und sofort neu angelegt wird. Dass Letzteres die beiden E2E-Fälle traf, ist sehr wahrscheinlich, aber nicht bewiesen; kommt der Fall wieder, lege ich ein Wackler-Ticket an. Zwei weitere rote Läufe dazwischen (`e5341a52e6`, `154782dfaa`) kamen aus meinen eigenen Änderungen: eine Grenze zwischen Schichten und die Zeilengrenze einer Datei.

**128:** Neuer Wert gelesen und im Ticket eingetragen.

## Ausfall am 26.12.2026, 15:53 bis 16:15 Uhr

Ein Testlauf der Umsetzung brauchte den Speicher auf, und der Kernel beendete die App. Seit 16:15 Uhr läuft sie mit Zusage des Nutzers wieder, auf demselben Stand (`861968f205`), als Dienst `minimap-dev-neustart-3`. Schwere Läufe der Umsetzung haben jetzt eine feste Speichergrenze, die nur sie selbst trifft.

## Zweiter Ausfall am 26.12.2026, ab 17:01 Uhr

Wieder beendete der Kernel die App, weil Tests der Umsetzung den Speicher füllten: Die Grenze je Befehl hielt, aber vorher hatte niemand geprüft, wie viel frei war. Seit 17:32 Uhr läuft sie mit Zusage des Nutzers wieder, jetzt auf `5fe98d415e` mit allen Tickets bis 203, als Dienst `minimap-dev-neustart-4`. Die App-Daten von davor liegen in `~/.config/Minimap-sicherung-2026-12-26`. Schwere Läufe starten jetzt nur, wenn danach 1,5 GB frei bleiben, laufen einzeln und werden bei Speichernot vor der App beendet. Auffällig: Der Hauptprozess der App belegte nach 45 Minuten 1,7 GB, die Ursache ist nicht untersucht.

## Speicher der App, beobachtet am 26.12.2026, 18:02 Uhr

Der Hauptprozess liegt nach 30 Minuten wieder bei 1,5 GB (nach 14 Minuten waren es noch 242 MB). **Belegt:** Solange ein Chat arbeitet, schreibt die App alle zwei bis vier Sekunden die ganze Chatablage neu, `native-sessions.json` mit 5,4 MB für alle Chats zusammen (`write()` in `src/main/sessions/native-sessions.ts`). Das ist nach Messung **nicht** die Hauptursache; die steht mit Zahlen in Ticket 128: Ticketkopien je Worktree (über 600 MB) und ein Beobachter, der alle fünf Sekunden grundlos alles neu lesen ließ. Das erklärt auch die 5037-mal `ticket.review-changed` aus 130. Weiter in Ticket 128.

## Speichernot am 26.12.2026, 20:05 Uhr

`npm run check:push` der Umsetzung füllte den Speicher, und der Kernel beendete dessen ESLint-Prozess. Die App lief weiter. Der Befehl prüft hier über 2.300 geänderte Dateien und passt nicht neben die App; die Umsetzung lässt ihn örtlich weg, die CI prüft dasselbe.

## Fertig

| Ticket | Stand | Neustart nötig |
| --- | --- | --- |
| 233, 234, Satz aus 235 | in der Prüfspalte, `Entwurf grün` auf `b0d2c70f12`; 235 selbst bleibt offen | ja, sobald der Dienst ihn übernimmt |
| 142, 139 | in der Prüfspalte, `Entwurf grün` auf `b3b2c38cbc` | ja, sobald der Dienst ihn übernimmt |
| 230 | in der Prüfspalte, `Entwurf grün` auf `b3b2c38cbc`; vom Nutzer am iPhone bestätigt | nein, nur die Handyseite neu laden |
| 229 | in der Prüfspalte, `Entwurf grün` auf `b3b2c38cbc` | ja, sobald der Dienst ihn übernimmt |
| 138 | in der Prüfspalte, `Entwurf grün` auf `e78ada4ade`; der echte Lauf mit #372 ist Sache der Projektleitung | ja, sofern `e78ada4ade` noch nicht läuft |
| 132 | in der Prüfspalte, `Entwurf grün` auf `6723574bda`; am iPhone zu prüfen | nein, läuft |
| 221 | in der Prüfspalte, `Entwurf grün`; der verknüpfte Pull Request fehlt noch im Blatt | nein, läuft; Handyseite einmal neu laden |
| 220 | in der Prüfspalte, `Entwurf grün`; „Antwort kopieren“ zeigt auf dem Handy nur noch sein Zeichen, sonst passte die Zeile nicht | nein, nur die Handyseite neu laden |
| 218 | in der Prüfspalte, `Entwurf grün` | nein, nur die Handyseite neu laden |
| 222 | in der Prüfspalte, `Entwurf grün`; das Zielbild (#386) nennt noch die alte Folge, bitte dort angleichen | nein, nur die Handyseite neu laden |
| 217 | in der Prüfspalte, `Entwurf grün` | nein, nur die Handyseite neu laden |
| 223 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 84 | in der Prüfspalte (#384), `Entwurf grün`; nur Vertragsfälle und ihr Test | nein |
| 131 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 216 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 211 | in der Prüfspalte, `Entwurf grün`; Werkzeug `chat_branch` | nein, läuft; Handyseite einmal neu laden |
| 212 | in der Prüfspalte, `Entwurf grün`; ein echter Pull Request auf GitHub ist nicht geprüft | nein, läuft; Handyseite einmal neu laden |
| 215 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 213 | in der Prüfspalte, `Entwurf grün`; Liste warm 110 statt 720 ms, kalt 350 ms (außerhalb der App gemessen) | nein, läuft; Handyseite einmal neu laden |
| 214 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 208 | in der Prüfspalte, `Entwurf grün`; am iPhone abzustimmen | nein, läuft; Handyseite einmal neu laden |
| 210 | in der Prüfspalte, `Entwurf grün`; am iPhone abzustimmen | nein, läuft; Handyseite einmal neu laden |
| 209 | in der Prüfspalte, `Entwurf grün`; am iPhone abzustimmen | nein, läuft; Handyseite einmal neu laden |
| 130 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 129 | in der Prüfspalte, `Entwurf grün` | erst mit dem Dienst (126) |
| 128 | in der Prüfspalte, `Entwurf grün`; 30 Minuten gemessen, neuer Wert der Projektleitung erreicht | nein, läuft |
| 201 | in der Prüfspalte, `Entwurf grün`; am iPhone abzustimmen | nein, läuft; Handyseite einmal neu laden |
| 127 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 204 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 120 | in der Prüfspalte, `Entwurf grün` | nein, läuft; Handyseite einmal neu laden |
| 203 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 206 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 202 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 207 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 205 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 123 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 124 | in der Prüfspalte, `Entwurf grün`; Bedienung im Kommentar des Tickets | nein, läuft |
| 122 | in der Prüfspalte, `Entwurf grün`; eine Frage offen, siehe unten | erst mit dem Dienst (126) |
| 121 | in der Prüfspalte, `Entwurf grün`; Rezept zum Einrichten: `docs/howto/app-dienst.md` (macht 126) | nein, läuft |
| 200 | in der Prüfspalte, `Entwurf grün` | nein, läuft |
| 95, 96, 97 | in der Prüfspalte, `Entwurf grün` | nein, läuft |

## Fragen an den Nutzer

Keine offen. 231 und 232 sind mit A 1 beantwortet, 228 ist zurückgestellt.

## An die Projektleitung

- **219, bitte an den Nutzer:** Sobald die Fassung läuft und die Handyseite neu geladen ist: Einstellungen, „Tastatur messen, 10 Minuten“ einschalten, dann im Chat das Eingabefeld drei- bis viermal öffnen und schließen. Am besten einmal gleich nach dem Neuladen und, wenn es geht, einmal mit „Bewegung reduzieren“. Dann bitte hier Bescheid geben, ich lese die Zahlen im Protokoll.
- **143, Berichte:** Ein Bericht kann jetzt auch Übersichten tragen, also Tabellen mit Titel, zusätzlich zu Befunden und Prüfungen. Für einen Fortschrittsbericht und die Feedback-Übersicht (240) reicht das: Zahlen je Stand oben, darunter Gruppen. Nennt ein Text ein Ticket (`remote-control/143`) oder einen Pull Request (`#372`), öffnet ein Tipp ihn am Handy.
