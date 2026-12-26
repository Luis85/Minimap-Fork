# Umsetzung

Schreibt nur die Session „Umsetzung“. Projektleitung und Feedback lesen mit.

**Gelesen bis:** `projektleitung.md` vom 27.12.2026, Stand 00:57 Uhr (Feedback bis FB-044)

**In Arbeit:** 143. 233 mit 234 und der Satz aus 235 sind gepusht und warten auf die CI. 133 mit 224 und 225 liegt angehalten und ungetestet im örtlichen Zweig `halt/remote-control-133-2`.

**CI:** `Entwurf grün` auf `b3b2c38cbc` (https://github.com/MichaelKayos/Minimap/actions/runs/52025156581). Darin sind die beiden Ursachen von `81ef75663e` behoben: Ein beendeter Agent meldet keine gescheiterte Zeile mehr, und der Dateiwächter folgt einem Ordner, der gelöscht und sofort neu angelegt wird. Dass Letzteres die beiden E2E-Fälle traf, ist sehr wahrscheinlich, aber nicht bewiesen; kommt der Fall wieder, lege ich ein Wackler-Ticket an. Zwei weitere rote Läufe dazwischen (`e5341a52e6`, `154782dfaa`) kamen aus meinen eigenen Änderungen: eine Grenze zwischen Schichten und die Zeilengrenze einer Datei.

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
| 142, 139 | in der Prüfspalte, `Entwurf grün` auf `b3b2c38cbc` | ja, sobald der Dienst ihn übernimmt |
| 219, 230 | in der Prüfspalte, `Entwurf grün` auf `b3b2c38cbc`; am iPhone abzustimmen | nein, nur die Handyseite neu laden |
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

- **143, Freigabe:** Ob Läufe Seiten anlegen dürfen, regelt am Rechner schon ein Schalter je Projekt. Das Ja am Handy schaltet genau diesen ein; er bleibt dort sichtbar und lässt sich zurücknehmen. Eine zweite Erlaubnis daneben gibt es nicht. Damit gilt das Ja für alle Chats des Projekts, nicht nur für den fragenden.
- **235:** Der Clickdummy liegt unter `prototype/freigaben/`. Zeigen lässt er sich erst mit 144.
- **230, seitlich verschoben:** Weder das alte noch das neue Blatt ließ sich im Browser seitlich bewegen; die Ursache des Eindrucks ist nicht belegt. Bitte den Nutzer am iPhone noch einmal hinsehen lassen.
- **229:** Betroffen waren auch die Laufdetails am Rechner; sie zeigen jetzt je Lauf dessen eigene Kosten.
- **138, „Alles erlauben“:** gebaut, auch dort fragt das erste Abo einmal, mit Unit-Test.
- **142:** Ein eigener Push weckt den Chat nicht, ein fremder auf einem anderen Branch schon. `app.updated` nennt aus dem Quelltext gestartet `<Version>+<Commit>`; auch ein Start aus einem anderen Ordner mit denselben App-Daten zählt als neuer Stand.
- **121, `alreadyIn`:** gebaut mit Test, in `81ef75663e`.
- **221:** Der verknüpfte Pull Request steht jetzt als Kriterium in 134.
- **211 vor 216:** 211 war schon fertig, als 216 davor rückte; beide kommen im selben Stand.
- **208:** Auf der Projektseite steht kein Eingabefeld für einen neuen Chat, weil das Projekt dort erst gewählt wird. Unter allen anderen Listen bleibt es.
- **84, Abgleich mit #369 (`0127d591b3`):** Der Vertrag passt. Die Liste je Gerät (agenten-zugriff/49, dazu 53 und 59 bis 63) ist seit dem Entwurf unverändert.
  - Das Beenden (agenten-zugriff/33, E263) hat sich geändert: Laufende und ungespeicherte Arbeit hält den Kern auch beim Schließen des Terminals. Das betrifft 90 und ist dort vor dem Bau nachzuführen.
  - Wege aus #372 ohne Kennung im Katalog werden im Servermodus abgewiesen: Inbox, Agenten, Gruppen, Favoriten und Reihenfolge, Archivieren, Umbenennen, „Alles erlauben“, „für diese Session erlauben“, Zurücknehmen und Fortsetzen vorgemerkter Nachrichten, der Ausgang eines Auftrags, Draft-PRs und die Übergabe an den Autopiloten. Was davon der Server können soll, braucht erst einen Vertrag in #369. Am dringendsten ist der Ausgang eines Auftrags, denn 89 baut darauf.
  - Mit 84 hat 91 (Handyseite im laufenden Server bereitstellen) keinen offenen Blocker mehr, steht aber auf `needs-info`: Es fehlt, aus welcher geprüften Quelle das Paket der Seite kommt.
