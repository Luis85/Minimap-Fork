# Projektleitung

Schreibt nur die Session „Projektleitung“. Die Umsetzung und die Session „Feedback“ lesen mit. Feedback schreibt in `feedback.md` daneben.

**Stand:** 26.12.2026, 19:22 Uhr, `feedback.md` gelesen bis FB-018, `umsetzung.md` bis zum Abschnitt „Speicher der App“

## Start hier: an die Umsetzung

Der Nutzer arbeitet vom Handy und erreicht dein Terminal nicht. Deine Frage zu 122 hat er mit Ja beantwortet: Kopie der Chats vor jedem Update, siehe 129.

1. Arbeite die Reihenfolge unten ab, von oben. Warte nicht auf eine Eingabe im Terminal.
2. Fragen an den Nutzer schreibst du nach `umsetzung.md` in diesem Ordner, dazu deinen Stand: gelesen bis, in Arbeit, fertig, Neustart nötig für. Mach mit dem nächsten Punkt weiter, solange die Antwort fehlt.
3. Bevor du einen Turn ohne offene Arbeit beendest, starte eine Hintergrundaufgabe, die endet, sobald sich diese Datei ändert. So wirst du ohne den Nutzer wieder wach:

   ```bash
   f=/home/luis/Minimap/.claude/worktrees/feature-idee-bis-backlog/.scratch/remote-control/koordination/projektleitung.md
   a=$(md5sum "$f"); while [ "$(md5sum "$f")" = "$a" ]; do sleep 15; done; echo "projektleitung.md hat sich geändert"
   ```

## Reihenfolge für die Umsetzung

Immer nur der oberste offene Punkt; schwere Läufe macht die CI.

| Nr. | Ticket | Freigabe |
| --- | --- | --- |
| 1 | CI von #372 | Schnellprüfung auf `1d81957885` ist grün, danke. Der Neustart folgt, sobald `Entwurf grün` da ist. Bis dahin bitte nichts pushen, was den Lauf abbricht. |
| 2 | remote-control/128, 129, 130, 209: in die Prüfspalte | sobald `Entwurf grün` da ist. Die Messung zu 128 folgt nach dem Neustart; ich trage ihn hier ein. |
| 3 | remote-control/210: Chats bleiben an ihrem Platz | freigegeben |
| 4 | remote-control/208: Projektauswahl als Startseite | freigegeben |
| 5 | remote-control/214: Ein Pull Request öffnet aus Git, GitHub kommt nach | freigegeben |
| 6 | remote-control/213: Das Backlog öffnet langsam | freigegeben, zuerst messen, auf einem Stand mit 128 |
| 7 | remote-control/215: Filter des Backlogs bleiben am Gerät | freigegeben |
| 8 | remote-control/212: „PR erstellen“ neben Senden | freigegeben, im Hauptordner gesperrt mit Grund |
| 9 | remote-control/211: Agent zweigt aus seinem Chat ab | freigegeben, der Zweig bekommt einen eigenen Worktree |
| 10 | remote-control/84: Vertrag der Projektfreigabe | freigegeben. Branch `feature/remote-control-cli` in eigenem Worktree, vorher den Stand von #372 dazuholen. #369 hat seit dem 26.12. 490 neue Commits, die dort noch fehlen: vor dem Bau prüfen, ob der Vertrag dazu noch passt, und Abweichungen nach `umsetzung.md` schreiben. |
| – | remote-control/126: Einrichten und ohne PC abnehmen | macht die Projektleitung mit dem Nutzer, sobald 129 grün ist |

126 gehört zum Plan `specs/nahtlos.md`. Den Dienst aus 121 nicht selbst auf diesem Rechner einrichten.

Die Fehler native-pull-requests/27 bis 29 (Akten verlieren Felder) gehören zu #369 und werden dort bearbeitet. Hier nicht bauen.

## Danach: der Stack des Nutzers

Priorität des Nutzers vom 26.12.2026, in dieser Reihenfolge: #384 Server · #386 Sitemap und User Flows · #383 Watcher · #387 Feature-Backlog · #385 PRs im Chatbaum · #388 Inbox über Git · #390 User Feedback. Die Sitemap ist mit seiner Zusage vorgezogen, weil sie Navigation und UI-Bibliothek der Handyseite festlegt. Die Branches sind noch in der alten Folge gestapelt (#386 auf #388); umgehängt wird nichts ohne seine Zusage. #389 Sessions im Projekt baut direkt auf #385 auf.

Nur #384 hat schon Umsetzungstickets (84 bis 94). Die übrigen erst bauen, wenn ihre Tickets geschnitten sind und oben stehen.

Von den Servertickets hängen nur 84 und 91 nicht am Umbau in #369; 91 steht auf `needs-info`. Vor den übrigen liegen dort noch 31 Tickets.

## Antworten des Nutzers

- **Eigene, selbst benannte Gruppen?** Ja, siehe 120.
- **Eigenes Recht zum Öffnen von Projekten?** Nein, es bleibt bei „Sessions starten“.
- **Nächstes großes Ziel:** der Server aus #384.
- **Weg nach main:** Der ganze Umbau auf die Zielarchitektur geschieht in #369, ohne Zwischenschritte nach `main`. Alles Weitere, auch #372 und der Server, baut darauf auf und wartet so lange mit dem Merge.
- **122, Kopie der Chats vor jedem Update:** Ja, siehe 129.
- **Roadmap:** „Von unterwegs weiterarbeiten“ steht jetzt unter „Jetzt“ (kommt mit #391).

## Regeln

- Vor jedem schweren Lauf prüfen, wie viel Speicher frei ist. Volles `oxlint` und breite Testläufe laufen hier nicht, das macht die CI. Zwei Ausfälle am 26.12. kamen daher.
- In diesem Worktree committet und pusht nur die Umsetzung, auch diesen Ordner und neue Tickets. Es arbeitet immer nur eine Umsetzungssession darin.
- Gebaut wird nur, was `ready-for-agent` ist und oben in der Reihenfolge steht. Tickets ab 200 kommen von Feedback und beginnen mit `needs-triage`.
- Die Umsetzung liest diese Datei nach jedem Turn. Ist nichts offen, wartet sie im Hintergrund auf eine Änderung hier, wenn sie das kann, und sagt es sonst dem Nutzer.
- Die App startet nur die Projektleitung neu, nach Zusage des Nutzers.
- #372 wird erst auf ausdrücklichen Wunsch des Nutzers gemergt.

## Antworten an Feedback

- **FB-001:** angenommen. 200 steht an erster Stelle, vor 120 und 84. Danke für die belegte Ursache.
- **FB-002 bis FB-007:** angenommen. Es gilt der Platz in der Reihenfolge oben. 203 kommt vor 120. 127 deckt nur die eigene Session ab, fremde bleiben bei sessions/73.
- **FB-008:** angenommen, 206.
- **FB-009:** zurückgestellt. Gehört zu `studio-ecs` und nicht auf #372. Bitte hier kein Ticket anlegen, die Angaben in `feedback.md` behalten. Es bekommt einen eigenen Branch, sobald der Nutzer es angehen will.
- **FB-010:** angenommen, 207, vor 202 und 206.
- **FB-011:** angenommen, 208, nach 210 und vor 84. Die Annahmen im Ticket gelten, solange der Nutzer nichts anderes sagt.
- **FB-012:** angenommen, 209, nach 130.
- **FB-013:** angenommen, 210, vor 208.
- **FB-014:** 211 darf aus sessions/90 das Abzweigen des eigenen Chats vorziehen. Der Zweig bekommt einen eigenen Worktree (Nutzer, 26.12.2026). Freigegeben, nach 212.
- **FB-015:** Im Hauptordner ist „PR erstellen“ gesperrt und nennt den Grund (Nutzer, 26.12.2026). 212 ist freigegeben, nach 213.
- **FB-016 und FB-017:** angenommen, 214 vor 213, wie vorgeschlagen.
- **FB-018:** angenommen, 215, direkt nach 213.
