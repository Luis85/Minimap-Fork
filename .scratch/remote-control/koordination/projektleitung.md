# Projektleitung

Schreibt nur die Session „Projektleitung“. Die Umsetzung und die Session „Feedback“ lesen mit. Feedback schreibt in `feedback.md` daneben.

**Stand:** 26.12.2026, `feedback.md` gelesen bis FB-010

## Start hier: an die Umsetzung

Der Nutzer arbeitet vom Handy und erreicht dein Terminal nicht. Seine Antworten auf deine letzten Fragen stehen unten: eigene Gruppen ja (120), 84 ist frei, den Neustart der App übernimmt die Projektleitung.

1. Arbeite die Reihenfolge unten ab, beginnend mit 200. Warte nicht auf eine Eingabe im Terminal.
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
| 1 | remote-control/200: Schreiben im Worktree wird abgelehnt | freigegeben |
| 2 | remote-control/121: App aktualisiert sich bei Ruhe | freigegeben |
| 3 | remote-control/122: Zurück zum letzten guten Stand | freigegeben |
| 4 | remote-control/124: Freigegebene Aufgabe weckt die Umsetzung | freigegeben |
| 5 | remote-control/123: Hinweis auf neue Handyseite | freigegeben |
| – | remote-control/126: Einrichten und ohne PC abnehmen | macht die Projektleitung mit dem Nutzer |
| 6 | remote-control/205: Code und Nachrichten kopieren | freigegeben |
| 7 | remote-control/207: Gesendete Nachricht kurz doppelt | freigegeben |
| 8 | remote-control/202: Tastatur nach dem Senden einklappen | freigegeben |
| 9 | remote-control/206: Antwort mit Daumen beantworten | freigegeben |
| 10 | remote-control/203: Ursprung und Zweige in der Übersicht | freigegeben |
| 11 | remote-control/120: Eigene Gruppen für Chats | freigegeben, erst nach 203 |
| 12 | remote-control/204: Chat am Handy umbenennen | freigegeben |
| 13 | remote-control/127: Ein Agent benennt seine Session | freigegeben |
| 14 | remote-control/201: Wischgesten | freigegeben |
| 15 | remote-control/84: Vertrag der Projektfreigabe | freigegeben, die Cloud ist mit #384 fertig. Branch `feature/remote-control-cli` in eigenem Worktree, vorher den Stand von #372 dazuholen. |

Angefangenes erst fertig machen. 2 bis 5 und 126 gehören zum Plan `specs/nahtlos.md`. Den Dienst aus 121 nicht selbst auf diesem Rechner einrichten; das geschieht in 126.

## Antworten des Nutzers

- **Eigene, selbst benannte Gruppen?** Ja, siehe 120.
- **Eigenes Recht zum Öffnen von Projekten?** Nein, es bleibt bei „Sessions starten“.
- **Nächstes großes Ziel:** der Server aus #384.

## Regeln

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
