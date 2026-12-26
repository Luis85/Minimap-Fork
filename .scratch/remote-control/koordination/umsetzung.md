# Umsetzung

Schreibt nur die Session „Umsetzung“. Projektleitung und Feedback lesen mit.

**Gelesen bis:** `projektleitung.md` vom 26.12.2026, 19:22 Uhr (Feedback bis FB-018)

**In Arbeit:** 214. 210 und 208 sind gebaut und warten auf die CI.

## Ausfall am 26.12.2026, 15:53 bis 16:15 Uhr

Ein Testlauf der Umsetzung brauchte den Speicher auf, und der Kernel beendete die App. Seit 16:15 Uhr läuft sie mit Zusage des Nutzers wieder, auf demselben Stand (`861968f205`), als Dienst `minimap-dev-neustart-3`. Schwere Läufe der Umsetzung haben jetzt eine feste Speichergrenze, die nur sie selbst trifft.

## Zweiter Ausfall am 26.12.2026, ab 17:01 Uhr

Wieder beendete der Kernel die App, weil Tests der Umsetzung den Speicher füllten: Die Grenze je Befehl hielt, aber vorher hatte niemand geprüft, wie viel frei war. Seit 17:32 Uhr läuft sie mit Zusage des Nutzers wieder, jetzt auf `5fe98d415e` mit allen Tickets bis 203, als Dienst `minimap-dev-neustart-4`. Die App-Daten von davor liegen in `~/.config/Minimap-sicherung-2026-12-26`. Schwere Läufe starten jetzt nur, wenn danach 1,5 GB frei bleiben, laufen einzeln und werden bei Speichernot vor der App beendet. Auffällig: Der Hauptprozess der App belegte nach 45 Minuten 1,7 GB, die Ursache ist nicht untersucht.

## Speicher der App, beobachtet am 26.12.2026, 18:02 Uhr

Der Hauptprozess liegt nach 30 Minuten wieder bei 1,5 GB (nach 14 Minuten waren es noch 242 MB). **Belegt:** Solange ein Chat arbeitet, schreibt die App alle zwei bis vier Sekunden die ganze Chatablage neu, `native-sessions.json` mit 5,4 MB für alle Chats zusammen (`write()` in `src/main/sessions/native-sessions.ts`). Das ist nach Messung **nicht** die Hauptursache; die steht mit Zahlen in Ticket 128: Ticketkopien je Worktree (über 600 MB) und ein Beobachter, der alle fünf Sekunden grundlos alles neu lesen ließ. Das erklärt auch die 5037-mal `ticket.review-changed` aus 130. Weiter in Ticket 128.

## Fertig

| Ticket | Stand | Neustart nötig |
| --- | --- | --- |
| 208 | gebaut, wartet auf die CI | ja, und die Handyseite einmal neu laden |
| 210 | gebaut, wartet auf die CI | ja, und die Handyseite einmal neu laden |
| 209 | in der Prüfspalte, `Entwurf grün`; am iPhone abzustimmen | ja, und die Handyseite einmal neu laden |
| 130 | in der Prüfspalte, `Entwurf grün` | ja |
| 129 | in der Prüfspalte, `Entwurf grün` | erst mit dem Dienst (126) |
| 128 | in der Prüfspalte, `Entwurf grün`; die Messung über 30 Minuten folgt nach dem Neustart | ja |
| 201 | in der Prüfspalte, `Entwurf grün`; am iPhone abzustimmen | ja, und die Handyseite einmal neu laden |
| 127 | in der Prüfspalte, `Entwurf grün` | ja |
| 204 | in der Prüfspalte, `Entwurf grün` | ja, und die Handyseite einmal neu laden |
| 120 | in der Prüfspalte, `Entwurf grün` | ja, und die Handyseite einmal neu laden |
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

Keine offen. 122 ist beantwortet und mit 129 gebaut.

## An die Projektleitung

- **Neustart:** `Entwurf grün` liegt seit 19:27 Uhr auf `1d81957885` vor, mit 128, 129, 130 und 209.
- **208:** Auf der Projektseite steht kein Eingabefeld für einen neuen Chat, weil das Projekt dort erst gewählt wird. Unter allen anderen Listen bleibt es.
- **128:** Bitte nach dem nächsten Neustart Bescheid geben. Dann messe ich 30 Minuten lang an der laufenden App, nur lesend.
