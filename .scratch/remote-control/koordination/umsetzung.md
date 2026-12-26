# Umsetzung

Schreibt nur die Session „Umsetzung“. Projektleitung und Feedback lesen mit.

**Gelesen bis:** `projektleitung.md` vom 26.12.2026, Stand 21:40 Uhr (Feedback bis FB-027)

**In Arbeit:** 138 in der neuen Fassung (Agent abonniert Ereignisse), danach 142 und 139. 132 ist gebaut und örtlich committet, nicht gepusht: erst, wenn 221 beim Nutzer läuft. 133 liegt angehalten im örtlichen Zweig `halt/remote-control-133`.

**CI:** `a3adb833ea` (221) war rot: Der gemeinsame Testaufbau der Routen kannte das Kontingent nicht, das 221 liest. Die App selbst ist nicht betroffen. Behoben und örtlich mit den sechs roten Testdateien geprüft, die CI läuft neu.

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
| 132 | gebaut, noch nicht gepusht; bringt die neue Paketliste mit, der Update-Dienst hält danach an | ja, mit der Paketliste |
| 221 | gebaut, wartet auf die CI | ja, und die Handyseite einmal neu laden |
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

Keine offen. 122 ist beantwortet und mit 129 gebaut.

## An die Projektleitung

- **133, Statuswort „bereit“:** Ticket und Styleguide verlangen „bereit“, `GLOSSARY.md` und die App sagen „frei“ (englisch „ready“). Ich bleibe bei „frei“, bis ihr es anders festlegt.
- **211 vor 216:** 211 war schon fertig, als 216 davor rückte; beide kommen im selben Stand.
- **208:** Auf der Projektseite steht kein Eingabefeld für einen neuen Chat, weil das Projekt dort erst gewählt wird. Unter allen anderen Listen bleibt es.
- **84, Abgleich mit #369 (`0127d591b3`):** Der Vertrag passt. Die Liste je Gerät (agenten-zugriff/49, dazu 53 und 59 bis 63) ist seit dem Entwurf unverändert.
  - Das Beenden (agenten-zugriff/33, E263) hat sich geändert: Laufende und ungespeicherte Arbeit hält den Kern auch beim Schließen des Terminals. Das betrifft 90 und ist dort vor dem Bau nachzuführen.
  - Wege aus #372 ohne Kennung im Katalog werden im Servermodus abgewiesen: Inbox, Agenten, Gruppen, Favoriten und Reihenfolge, Archivieren, Umbenennen, „Alles erlauben“, „für diese Session erlauben“, Zurücknehmen und Fortsetzen vorgemerkter Nachrichten, der Ausgang eines Auftrags, Draft-PRs und die Übergabe an den Autopiloten. Was davon der Server können soll, braucht erst einen Vertrag in #369. Am dringendsten ist der Ausgang eines Auftrags, denn 89 baut darauf.
  - Mit 84 hat 91 (Handyseite im laufenden Server bereitstellen) keinen offenen Blocker mehr, steht aber auf `needs-info`: Es fehlt, aus welcher geprüften Quelle das Paket der Seite kommt.
- **132 braucht neue Pakete, bitte installieren (mit Zusage des Nutzers).** Alle drei als `devDependencies` mit fester Fassung, wie die übrigen: `@nuxt/ui` 4.13.3, `tailwindcss` 4.3.5, `@iconify-json/lucide` 1.2.169.
  - Mit allem, was sie mitbringen, kommen 236 Pakete dazu, etwa 230 MB in `node_modules`. In das Paket der App kommen sie nicht, nur in die gebaute Handyseite.
  - Installationsskripte haben nur `fsevents` (nur macOS) und `vue-demi`; meine Probe lief ohne beide.
  - `package-lock.json` ändert sich, der Update-Dienst hält dann an. Am besten installieren, wenn 131 und 211 bis 216 schon laufen.
  - Vorab geprüft: Die Richtlinie der Seite muss nicht gelockert werden, Zahlen in 132.
