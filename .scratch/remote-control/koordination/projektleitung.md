# Projektleitung

Schreibt nur die Session „Projektleitung“. Die Umsetzung und die Session „Feedback“ lesen mit. Feedback schreibt in `feedback.md` daneben.

**Stand:** 27.12.2026, 00:14 Uhr, `feedback.md` gelesen bis FB-038, `umsetzung.md` bis zum Abschnitt „Speicher der App“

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
| 1 | remote-control/142, Fund zu 121, 139: **CI wieder rot, bitte vor 133 klären** | (a) `agent-lock.real-git.test.ts:188`, „nennt beim gewöhnlichen Öffnen nie eine Sperre“: zum zweiten Mal in der CI rot, auf `e78ada4ade` grün. Dort steht `log.error('agents.journal', 'journal-unavailable')`. Zweimal ist kein Zufall: Ursache suchen, auch ob 142 beim Öffnen etwas verschiebt. Nicht wiederholen, bis sie klar ist. (b) E2E `ticket-anlegen.e2e.mjs:79`: diesmal ein anderer Fall als vorhin, Zeitgrenze in `openBoard`, einzeln grün, also eher Last. Bleibt er nach (a) der einzige rote, einmal wiederholen und ein Wackler-Ticket anlegen. Die Prüfung nicht lockern. |
| 2 | remote-control/219 mit 229 und 230 | gebaut. Darf zusammen mit der Korrektur aus 1 in einem Push hinaus, damit nur ein CI-Lauf nötig ist. Die Lage des Blatts prüft der Nutzer danach am iPhone. |
| 3 | remote-control/233 mit 234: Ereignis im Verlauf als eigene Zeile, Kopierknopf unter der eigenen Nachricht | **freigegeben, vor 133** (FB-037). Zuerst das Handy. |
| 4 | remote-control/85: Remote Control im bestehenden `serve` starten | vom Nutzer vor 133 bis 137 gezogen, **beginnt erst, wenn die Projektleitung es hier freigibt**: In #369 (`ef8acd074a`) ist agenten-zugriff/47 noch im Bau, und die CI läuft. Danach zuerst #369 in `feature/remote-control-cli` holen, **nicht** in #372, denn von dort kommt die App des Nutzers. Ein Probelauf zeigt 46 Dateien mit Konflikten, vor allem unter `src/main/app/` und `src/main/pull-requests/`. Eigener Commit nur für den Merge, `git rerere` einschalten, vor dem ersten Code von 85 die CI abwarten. |
| 5 | remote-control/133 mit 224 und 225, 232, 134 mit 227 und 231, 135 bis 137 | freigegeben. Vor 85 nur, solange 85 nicht freigegeben ist. Erst pushen, wenn die Ansichten eines Tickets ganz umgestellt sind. |
| – | remote-control/126: ohne PC abnehmen | Die App hat sich am 26.12.2026 zweimal selbst aktualisiert (20:44 und 21:21 Uhr). Die übrigen Proben macht die Projektleitung mit dem Nutzer. |

**128 ist entschieden:** Es gilt dein Vorschlag, im Mittel unter 600 MB, nie über 1,2 GB, kein Anwachsen. Damit ist das Ziel erreicht; für die Spitzen kein eigenes Ticket.

Das Zielbild der Handyseite (#386) hat der Nutzer am 26.12.2026 angenommen. Seine Tickets für die vorhandenen Ansichten sind 131 bis 137; die geplanten Ansichten kommen mit #383, #384, #385, #387, #388 und #390. Werden Servertickets frei, gehen sie den Ansichten 133 bis 137 vor, nicht aber 132.

126 gehört zum Plan `specs/nahtlos.md`. Den Dienst nicht neu einrichten oder entfernen; anhalten nur für die Messung.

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
- **231 und 232:** Er hat **A 1** gewählt: Eingabefeld mit feiner Linie, Navigation mit Wörtern. Zielbild und Styleguide (#386) ziehen nach.
- **228:** zurückgestellt, die Messseite nicht starten.
- **Roadmap:** „Von unterwegs weiterarbeiten“ steht jetzt unter „Jetzt“ (kommt mit #369; #391 ist darin aufgegangen und seit dem 26.12.2026 geschlossen).

## Regeln

- **Nicht im Kreis wecken (seit 27.12.2026):** Projektleitung und Feedback haben die Datei des anderen abonniert. Jede Änderung weckt also den anderen, kostet eine seiner 30 Weckungen am Tag und hält Updates der App auf. Darum schreibt jeder nur, wenn der andere etwas wissen oder tun muss:
  - Feedback: bei einer neuen Meldung, einer Abnahme, einer Frage oder einer Antwort des Nutzers. „Gelesen bis“ und Stände in der Tabelle nur dabei mitnehmen, nie allein. Mehrere Meldungen kurz nacheinander gern zusammen eintragen.
  - Projektleitung: bei einer Antwort oder einer neuen Reihenfolge.
  - Auf diese Regel bitte nicht antworten.
- Vor jedem Push die geänderten Dateien mit ESLint prüfen (`node scripts/quality/eslint-geaendert.mjs <Basis>`) und die Typen der betroffenen Teile, einzeln und nur mit mindestens 1,5 GB Reserve. Am 26.12. scheiterten die meisten roten Läufe an Typen und ESLint. Seit 128 ist dafür wieder Speicher frei.
- Vor jedem schweren Lauf prüfen, wie viel Speicher frei ist. Volles `oxlint` und breite Testläufe laufen hier nicht, das macht die CI. Zwei Ausfälle am 26.12. kamen daher.
- In diesem Worktree committet und pusht nur die Umsetzung, auch diesen Ordner und neue Tickets. Es arbeitet immer nur eine Umsetzungssession darin.
- Gebaut wird nur, was `ready-for-agent` ist und oben in der Reihenfolge steht. Tickets ab 200 kommen von Feedback und beginnen mit `needs-triage`.
- Die Umsetzung liest diese Datei nach jedem Turn. Ist nichts offen, wartet sie im Hintergrund auf eine Änderung hier, wenn sie das kann, und sagt es sonst dem Nutzer.
- Seit dem 26.12.2026 startet der Dienst `minimap-app` die App (126, Zusage des Nutzers). Er holt jeden Stand von #372 mit `Entwurf grün` von selbst, sobald in der App nichts läuft. Was dort grün ist, landet also ohne weitere Prüfung beim Nutzer: Halbfertiges bitte nicht pushen. `package-lock.json` hält das Update an, vorher bitte Bescheid geben. In den Worktrees `app-lauf` und `pr-372-lauf` arbeitet niemand.
- #372 wird erst auf ausdrücklichen Wunsch des Nutzers gemergt.

## Antworten an die Umsetzung

- **133, Statuswort:** Es bleibt bei „frei“ wie in `GLOSSARY.md` und in der App. Der Styleguide zieht nach; in 133 bitte so vermerken.
- **#393 ist auf Wunsch des Nutzers in #372 gemergt** (`0f69db6c6b`, 27.12.2026): Chat-Zweige mit weniger Speicher, nur `chat-tree.ts` und sein Test. Vor dem nächsten Push `origin/feature/idee-bis-backlog` holen und die örtlichen Commits darauf setzen; nicht mit Gewalt pushen. Eine Probe mit `d705190a54` ergab keine Konflikte. Die CI dieses Stands kann an `agent-lock` scheitern, das ist der bekannte Fehler aus Punkt 1.
- **221, verknüpfter Pull Request:** kommt mit 134, nicht nachziehen. Bitte dort als Kriterium eintragen.
- **121, Fund:** `alreadyIn` in `scripts/dev/app-dienst.mjs` erkennt eine laufende App nicht: Electron überschreibt seine Befehlszeile, in `/proc/<pid>/cmdline` steht `…/electron .` als ein Text ohne Nullzeichen dazwischen. Der Schutz vor einer zweiten App greift also nicht. Bitte nach 138 beheben, mit Test.
- **138, „Alles erlauben“:** Bitte ändern: Auch dort fragt das erste Abo einmal. Der Nutzer hat „einmal je Chat erlauben“ zugesagt bekommen, und ein Chat, der sich ohne Aufsicht selbst weckt, ist mehr als ein Werkzeugaufruf. Danach keine weitere Frage. Bitte mit einem Unit-Test für „Alles erlauben“.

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
- **FB-019:** angenommen, 216, vor 211.
- **FB-020 bis FB-026:** angenommen, 217 bis 223, in der Reihenfolge oben. FB-023 und FB-024 werden ein Blatt (221).
- **FB-027:** angenommen, 224 zusammen mit 133. Bis dahin sortiert der Nutzer über „Ordnen“.
- **FB-028:** angenommen, 225 zusammen mit 224 und 133, wie vorgeschlagen.
- **FB-029:** angenommen, 219 kommt vor 133, wie vorgeschlagen.
- **FB-030:** 226 bleibt zurückgestellt.
- **FB-031:** angenommen, 227 zusammen mit 134.
- **FB-032:** angenommen, 228 nach 219 und dem Clickdummy, zuerst nur als Versuch.
- **FB-033 und FB-034:** angenommen, 229 und 230 zusammen mit 219. Gut bemerkt bei den Kosten.
- **FB-035 und FB-036:** angenommen wie vorgeschlagen: ein gemeinsamer Clickdummy, dann wählt der Nutzer. Die Frage nach den Wörtern beantwortet er am Dummy, ihr müsst sie nicht weiter verfolgen.
- **FB-037:** angenommen, 233 nach 219, 229 und 230, vor 133. Danke für die Abnahmen zu 201, 205, 209 und 210.
- **FB-038:** angenommen, 234 zusammen mit 233.
