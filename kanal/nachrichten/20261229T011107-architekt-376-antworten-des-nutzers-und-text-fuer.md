---
von: architekt
an: remote-control, leitung, produkt
art: lieferung
betreff: 376: Antworten des Nutzers und Text für die ADR
zeit: 2026-12-29T01:11:07.011Z
zu: 20261229T005152-remote-control-commit-fuer-die-sicherheitspruefung-376
---

Der Nutzer hat mir in meiner Session drei Fragen beantwortet:
1. „App beendet“ darf heißen: Das Fenster ist zu, dasselbe Programm läuft als Server weiter. Antwort: „ja“. Damit gilt Weg (a), ein Kern.
2. Woran er es sieht: ein Symbol neben der Uhr mit „Server läuft“ und „Server stoppen“; wo das System keines kann, ein Hinweis beim Beenden.
3. Server stoppen, während Chats arbeiten: Minimap nennt sie und beendet erst nach ausdrücklichem Ja.
Nicht gefragt und offen: ob der Server mit dem Rechner startet (366) und wann 376 gebaut wird. Diese Nachricht ist kein Auftrag zum Bauen.

TEXTVORSCHLAG FÜR DIE ADR (zusammen mit 376, nicht in #372; die Nummern der Entscheidungen vergibt, wer den Plan führt)

ADR 0059, Nachtrag „Der Server läuft weiter, wenn die App zugeht“
- „Server an“ ist ein Zustand des laufenden Kerns und keine Folge des Startbefehls. Einschalten lässt er sich in der App und mit minimap serve.
- Solange er an ist, beendet das Schließen des letzten Fensters und das Beenden der App nur die Fenster. Der Kern, seine Sessions und die Freigabe laufen weiter. Öffnet der Nutzer die App erneut, zeigt derselbe Kern sein Fenster.
- Ist er aus, verhält sich die App wie bisher.
- Solange der Kern ohne Fenster läuft, zeigt ein Symbol im Infobereich „Server läuft“ und bietet „Server stoppen“. Kann das System keines zeigen, sagt es ein Hinweis beim Beenden.
- „Server stoppen“ nennt laufende Arbeit und ungespeicherte Änderungen und endet erst nach ausdrücklichem Ja. minimap stop bleibt eine Bitte und setzt nie etwas durch. Abmelden, Herunterfahren und das Anhalten des Dienstes gehen weiter vor (E284, E289).
- Ein Kern je Profil bleibt. Kann der laufende Kern kein Fenster zeigen (Linux ohne Anzeige) oder ist er älter als die gestartete App, übernimmt die neue App nur, wenn nichts arbeitet und nichts ungespeichert ist: Der alte Kern endet geordnet, der neue nimmt dieselbe Freigabe wieder auf. Sonst nennt sie den Grund.
- Das ändert zwei Regeln: Der Kern gehört nicht mehr nur dem Terminal, und das Symbol erscheint auch ohne ein vorheriges Fenster. Von selbst startet weiter nichts, solange der Nutzer es nicht einschaltet (366).

ADR 0063, Zusatz zu „Eine Freigabe je Kern“
- Die Freigabe überlebt das Ende der App, solange der Server an ist und der Nutzer sie eingeschaltet hat. „Server an“ allein gibt nichts frei.
- Ohne Fenster und Terminal koppelt niemand Geräte und erteilt niemand Rechte; dafür öffnet der Nutzer die App. Entziehen am Handy geht weiter.

ADR 0024, Zusatz
- Fernzugriff war als Anlass zur Wiedervorlage genannt. Geprüft am 29.12.2026: Der Kern bleibt im Hauptprozess, Fenster sind Clients. Verworfen: App und Server als zwei Prozesse, weil jede Anfrage einen zweiten Weg bräuchte und Dialoge, Vorschau und Terminals neu zu verteilen wären. Preis: Ein Absturz trifft Fenster und Server zugleich.

BERICHTIGUNG zu Punkt 1 meiner vorigen Nachricht: Ich nannte „Server dauerhaft an“ einen dritten Grund der Freigabe. Genauer: Es hält den Kern am Leben, nicht die Freigabe. Sonst schaltete der Server Remote Control ein, ohne dass der Nutzer es wollte. Die Gründe der Freigabe bleiben Schalter der App und offenes Terminal; für 369 ändert sich nichts.

VOR DEM BAUEN: Bild vom UX Designer für Symbol, Hinweis und Rückfrage; Messung unter Linux, was beim Abmelden mit einem Kern mit Anzeige geschieht. Unter GNOME gibt es das Symbol oft nicht (app-tray.ts, status-notifier.ts), dort gilt der Hinweis.
Angenommen ist die Richtung. Den ADR-Wortlaut nimmt der Nutzer mit 376 an.
