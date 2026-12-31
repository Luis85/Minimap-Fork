---
stage: verify
---

# 77: Der Monitor der Workflow-Läufe lebt mit der Umgebung, nicht mit einem Fenster

**What to build:** Der Monitor der Läufe einer Umgebung entsteht mit ihr und tickt, solange sie offen ist; heute entsteht er beim ersten Aufruf aus einem Fenster und tickt nur, solange ein Fenster die Umgebung zeigt (`src/main/ipc/routes/workflow-runs.ts`).

**Type:** task

**Blocked by:** agenten-zugriff/54

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 107, 143

**Anforderungen:** A1, A2, A4, A25

Erhebung: [Board und Workflows](../../architecture/research/einordnung/a-board-workflows.md), „Tiefe Bindung an ein Fenster“ (1). Dieses Ticket löst Entstehen, Takt und Ende; die `WindowConnection` in `start`, `control`, `repeat`, `catchUp` und `testService` löst 78. #333 ändert dieselben Dateien unter `src/main/workflows/` und bindet unbeaufsichtigte Schritte an ein Fenster; darum baut dieses Ticket erst auf dem Stand nach dem Merge.

**Wartet auf:** Pull Request #333 (Autopiloten) in `main` (E143)

## Abnahmekriterien

- [x] Der Monitor entsteht über den Auflöser aus agenten-zugriff/54 beim Öffnen der Umgebung und endet mit ihr. In einer Umgebung ohne Fenster liest er das Laufjournal, stellt unterbrochene Läufe wieder her und liefert die Liste der Läufe.
  - Prüfung: critical · Test im Zusammenbau: Umgebung ohne Fenster öffnen, Läufe lesen, Umgebung schließen; kein Monitor und kein Zeitgeber bleibt · manual
  - Beleg: test · `tests/unit/main/app/workflow-runs.test.ts` (Zusammenbau mit `minimap serve` und mit Fenster), `tests/unit/main/workflow/runs/environment-runs.test.ts` „stellt beim Öffnen unterbrochene Läufe wieder her …“, `tests/unit/main/environment/environment-services.test.ts` „mit dem Öffnen“ bestanden · e7cbb000
- [x] Der Takt von 5 Sekunden und das Wecken der Auslöser durch Ereignisse laufen, solange die Umgebung offen ist, auch ohne Fenster. Die Prüfung `owns` fragt, ob die Umgebung offen ist, nicht ob ein Fenster sie zeigt.
  - Prüfung: critical · Test mit gestellter Zeit: Ein Auslöser legt ohne Fenster einen Lauf an; nach dem Schließen der Umgebung tickt nichts · manual
  - Beleg: test · `tests/unit/main/workflow/runs/environment-runs.test.ts` „ein Zeitplan legt Läufe an, bis die Umgebung schließt“ (gestellte Zeit, danach 0 Zeitgeber) und „ein Ereignis weckt den Auslöser, solange die Umgebung offen ist“ bestanden · 99dd93a3
- [x] Schließt das letzte Fenster und der Kern hält die Umgebung weiter (`minimap serve`), läuft ein Lauf weiter. Endet die Umgebung, hält er an seinem letzten dauerhaften Prüfpunkt wie heute.
  - Prüfung: critical · Test beider Fälle gegen das Laufjournal · manual
  - Beleg: test · `tests/unit/main/workflow/runs/environment-runs.test.ts` „hält der Kern die Umgebung weiter …“ und „endet die Umgebung, hält er am letzten Prüfpunkt …“ bestanden · e7cbb000
- [x] Die Prüfläufe im Hintergrund (`createBackgroundChecks`) beobachten das Board je Umgebung und starten ohne die Verbindung eines Fensters.
  - Prüfung: standard · Test: Prüflauf startet in einer Umgebung ohne Fenster · manual
  - Beleg: test · `tests/unit/main/workflow/runs/environment-runs.test.ts` „ein Ticket kommt ohne Fenster in die Prüfspalte …“ und `tests/unit/main/workflow/background-checks.test.ts` bestanden · e7cbb000
- [x] Die Revisionen der Teile `runs` und `triggers` führt der Monitor je Umgebung; jedes Fenster der Umgebung bekommt `workflowRuns.changed` wie heute.
  - Prüfung: standard · Bestehende Tests der Route laufen; Test: Die Revision steigt ohne Fenster · manual
  - Beleg: test · `tests/unit/main/workflow/runs/environment-runs.test.ts` „zählt die Revision seiner Teile …“ und `tests/unit/main/ipc/routes/workflow-runs.test.ts` bestanden · e7cbb000
- [x] `reviewBusy` sperrt die Abnahme über den Monitor der Umgebung, ohne ein Fenster zu suchen.
  - Prüfung: standard · Test nach einem Neustart ohne Fenster · manual
  - Beleg: test · `tests/unit/main/ipc/routes/review-busy.test.ts` „gibt auch ohne Fenster frei …“ bestanden · e7cbb000
- [x] Im Fenster ändert sich nichts.
  - Prüfung: standard · Bestehende Tests der Läufe laufen; die betroffenen E2E-Journeys · manual
  - Beleg: test · tests/unit/main/workflow, tests/unit/main/workflows und tests/unit/main/app/workflow-*, dazu die E2E-Journeys 07 und 14 (Stufe `fake`, Linux, Deutsch) · af32fc57

## Comments

- 2026-12-26 (Umsetzung): Der Dienst heißt `workflowRuns` (Port `src/main/ports/workflow-runs.ts`), gebaut in `src/main/workflow/runs/`. Allgemeiner Weg für „mit dem Öffnen“: `fromOpening` an der Definition und `environmentOpened()` am Auflöser; was offen ist, sagt weiter nur `openEnvironments`.
- 2026-12-26: Geänderte Erwartungen in `workflow-runs.test.ts`: Ein Auftrag ohne Fensterbedarf hielt bisher mit `denied`, wenn die anfragende Seite zu war, obwohl ein zweites Fenster die Umgebung zeigte. Jetzt zählt die offene Umgebung (Kriterium 2 und 3); hält sie niemand mehr offen, bleibt `denied`.
- 2026-12-26: Schließt die Umgebung, während ein Auftrag läuft, arbeitet er zu Ende, und sein Monitor bleibt so lange im Speicher, ohne Takt. Öffnet sie vorher wieder, übernimmt derselbe Monitor; ein neuer hielte den Auftrag für unterbrochen. Dasselbe gilt für einen pausierten Lauf mit zurückgestellten Aufträgen.
- 2026-12-26, Grenze: Nach dem Schließen und Öffnen eines Fensters beginnt die Messung für `workflow-runs.basis` neu, bisher erst nach einem Neustart der App.
- 2026-12-26 (Nacharbeit nach 71, a10f0a6e): Das Board liest je offener Umgebung genau einer, das Fenster oder, solange keines liest, die Umgebung selbst (`followUnattended`). `runs/board-source.ts` ist entfallen, und `ticket.*` kommt auch ohne Fenster.
- 2026-12-26, E2E auf dem Stand 8dfd857c unter Linux (Stufe `fake`): `node tests/e2e/run.mjs` mit Job 14, `ticket-pruefen`, `tickets-ohne-klick-starten` und `abnahme-im-worktree`: 21 von 22 bestanden. `abnahme-im-worktree` scheitert hier: Er macht einen Ordner schreibgeschützt, und diese Umgebung läuft als root. In der CI zu prüfen. Die übrigen Journeys, die Stufe `real`, macOS und Windows liefen nicht. Darum bleibt das letzte Kriterium offen, bis die CI grün ist.
- 2026-12-26 (Nacharbeit nach der Gegenprüfung, 042c22df):
  - **RUNS-1, Quellen der Ereignisse:** `files.changed`, `ticket.*`, `session.*` und die Beiträge der Erweiterungen (`environmentOpened`) hängen an der offenen Umgebung, einmal, mit Fenster oder ohne (`whileOpen` am Auflöser). `git.*` des Hauptordners sah nur der Wächter eines Fensters; ohne eines sieht jetzt die Umgebung nach (`followEnvironment` in `src/main/git/checkout-watch.ts`), nie beide zugleich. Test im Zusammenbau: `tests/unit/main/app/serve-core.runs.test.ts` (Datei, Ticket und Branchwechsel wecken je einen Lauf). Das löst die Frage nach den Quellen ohne Fenster.
  - **Folge davon:** In einer Umgebung aus `minimap serve` melden jetzt auch Git, Worktrees und Pull Requests, und Pull Requests werden dafür abgefragt. Die Zustellung der Inbox und die Antworten der Minimap-Agenten brauchen weiter ein Fenster (`windowOpened`), siehe die Frage unten. `environment.opened` und `environment.closed` melden weiter nur Fenster.
  - **RUNS-2, was den Kern hält:** Aufträge unterwegs halten `minimap stop`, Strg+C und das Ende des Terminals mit `work-running`, auch wenn ihre Umgebung schon zu ist (`jobs()` in `src/main/workflow/runs/`, gefragt in `src/main/quit/held.ts`). Ein Lauf, der nur auf einen Menschen oder einen aufgerufenen Lauf wartet, hält nicht. Das Wort zum Grund nennt jetzt auch den Workflow.
  - **RUNS-3, offene Aufrufe:** Ein Aufruf, der noch wartet (Vorschau, Freigabe, Eingreifer, Anspruch), zählt wie ein Auftrag unterwegs: Öffnet die Umgebung wieder, bleibt es ein Monitor. Bleibt sie zu, beginnt er keinen Lauf (`changed`). Test: `tests/unit/main/workflow/runs/run-closing.test.ts`.
  - **RUNS-4, Fristen:** Mit der Umgebung enden die Fristen aufgerufener Läufe, und kein Aufruf wartet mehr im Speicher; öffnet sie wieder, kommt beides aus dem Journal und zählt ab dem Aufruf. Test: `tests/unit/main/workflows/monitor/calls.test.ts` „schließt die Umgebung, bleibt keine Frist zurück …“.
  - **Geänderte Tests:** `compose.test.ts` trägt das geöffnete Fenster jetzt wie die App ins Register ein, `event-sources.test.ts` und `contribution-parts.test.ts` folgen der neuen Aufteilung (Beiträge an der Umgebung, Tray am Fenster).
- 2026-12-26, E2E auf dem Stand 15e959d6 unter Linux (Stufe `fake`; Job 14, Tickets im Backlog, Kern ohne Fenster): 21 von 23 bestanden. Die beiden übrigen (`ticket-anlegen`, `ticket-weiterschieben`) prüfen ein schreibgeschütztes Ticket, und diese Umgebung läuft als root. In der CI zu prüfen; das letzte Kriterium bleibt bis dahin offen.
- 2026-12-26, **Frage an den Nutzer:** Sollen unter `minimap serve` ohne Fenster auch die Minimap-Agenten offene Nachrichten beantworten und die Inbox genehmigte Hintergrundarbeit zustellen? Beides startet von selbst ein Modell und kostet, ohne dass jemand zusieht. Der Plan sagt dazu nichts, A25 verlangt „nichts geschieht von selbst“. Gebaut ist die **Empfehlung:** nein, beides beginnt wie bisher erst mit einem Fenster. Wer es will, bekommt später einen eigenen Schalter an `minimap serve`.
- 2026-12-26, **Entscheidung des Nutzers** (über die Leitung): wie empfohlen und gebaut, ohne Fenster nichts von selbst (E312).
- 2026-12-26 (unabhängige Prüfung der Nacharbeit, drei Befunde behoben):
  - **Anspruch ohne Fenster:** Weil Pull Requests jetzt auch ohne Fenster abgefragt werden, beanspruchte ein Autopilot einen auf GitHub, obwohl sein Agent dort nicht starten kann, und hielt damit andere Rechner ab. Jetzt wartet das Vorkommnis, ohne Anspruch und ohne Lauf, bis ein Fenster da ist. Workflows ohne Agentenschritt laufen weiter ohne. Test: `tests/unit/main/app/pull-request-autopilot/window.test.ts`.
  - **Fastlane:** Ein Lauf, dem nur das Fenster fehlt, zählte als arbeitend und hielt die Autopiloten aller anderen Umgebungen ohne Ende an. Ohne Fenster zählt er jetzt wie einer, der auf einen Menschen wartet. Test: ebenda.
  - **Board ohne Leser:** Schloss ein Fenster, bevor seine Seite dem Board folgte, las danach niemand mehr. Die Umgebung liest jetzt von Anfang an und ruht erst, wenn ein Fenster liest. Test: `tests/unit/main/workflow/watch.test.ts`.
- 2026-12-26, E2E auf af32fc57 unter Linux, Stufe `fake`: Journeys 01, 07 und 14, 49 von 49. Zwei Fälle mit schreibgeschütztem Ticket scheitern als root, weil root den Schreibschutz umgeht; ohne dieses Sonderrecht (`setpriv --bounding-set=-dac_override,-dac_read_search`) bestehen sie. Windows, macOS und die Stufe `real` sind nicht gelaufen.
- 2026-12-26, Prüfung der Leitung (`74d723a5`), schwerer Befund behoben: Jeder Start von `minimap serve` konnte Auslöser starten, obwohl sich nichts geändert hatte. Der Kern las das Board, bevor er die Worktrees kannte, und nahm die Fassung im Worktree danach als Änderung (`ticket.changed`, `ticket.moved`, `ticket.created`).
  - Ohne Fenster liest er das Board jetzt erst, wenn der erste Blick auf die Worktrees vorbei ist. Ein Fenster zeigt es weiter sofort; Ereignisse, Auslöser und Prüfläufe bekommen aber auch dort erst den Stand mit den Worktrees.
  - Tests: `tests/unit/main/app/trigger-restart.real-git.test.ts` (echtes Git, Neustart mit abweichendem Worktree: kein Lauf; danach eine echte Änderung: genau einer) und `tests/unit/main/workflow/watch.test.ts` („bevor die Worktrees bekannt sind“).
  - **Grenze:** Scheitert der erste Blick, etwa weil Git hängt, gilt der Hauptordner, wie bisher.
- 2026-12-26, Nachprüfung der Leitung (`e596589f`), Befund behoben: Scheiterte der erste Blick auf die Worktrees, startete ein Auslöser weiter ohne Änderung, sobald der nächste gelang. Wer vergleicht (Ereignisse, Auslöser, Prüfläufe), bekommt den ersten Stand jetzt erst, wenn die Worktrees bekannt sind. Das ersetzt die Grenze oben.
  - Test: `trigger-restart.real-git.test.ts` mit genau einem gescheiterten Aufruf nach dem Neustart (kein Lauf, danach eine echte Änderung: genau einer); `watch.test.ts` mit und ohne Fenster.
  - **Grenze:** Was sich ändert, bevor ein Blick gelingt, gehört zum Ausgangsstand und löst nichts aus. Der nächste kommt nach fünf Sekunden, scheitert `git worktree list` wieder, nach zehn und dann alle zwanzig. Scheitert Git dauerhaft, schweigen die Auslöser; das steht im Protokoll.
- 2026-12-26, unabhängige Prüfung, Befund behoben: Dasselbe geschah, wenn schon `git --version` oder `rev-parse HEAD` einmal nicht antwortete: Das galt als „keine Worktrees“. Zeitlimit und Abbruch heißen jetzt „unbekannt“, und der Beobachter fragt nach fünf Sekunden wieder. Fehlt Git, ist es zu alt oder der Ordner kein Repository, bleibt es bei der leeren Liste. Tests: `worktree-watch.test.ts`, `trigger-restart.real-git.test.ts`.
- 2026-12-26: Antwortet Git nicht, sagt der Reiter „Worktrees“ das jetzt als Satz; vorher blieb er leer.
- 2026-12-31, remote-control/504: E312 ist präzisiert (Nutzer, 31.12.). Inbox und Minimap-Agenten beginnen jetzt mit der Umgebung, nicht erst mit dem Fenster. Ohne Fenster startet aber nur, was der Nutzer gerade selbst schickt oder antippt; alles andere wartet. Die Reviews dieses Tickets bleiben am Fenster.
