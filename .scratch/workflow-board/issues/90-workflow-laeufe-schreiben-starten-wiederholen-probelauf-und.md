---
stage: verify
---

# 90: Workflow-Läufe schreiben: starten, wiederholen, Probelauf und Auslöser

**What to build:** Ein Aufrufer mit `control` startet einen Lauf eines veröffentlichten Workflows, wiederholt einen Prüflauf, führt einen Dienstschritt zur Probe aus, pausiert eine Aktivierung und entscheidet über verpasste Auslöser, ohne Fenster und ohne dabei Rechte zu erteilen.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, 89

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 116, 117, 123, 143, 146, 107

**Anforderungen:** A2, A4, A11

Einträge (5): `workflowRuns.start`, `workflowRuns.repeat`, `workflowRuns.testService`, `workflowRuns.deactivate`, `workflowRuns.catchUp`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B10. Präfix der Operationen: `workflows.*` (E146). Abweichung von der Erhebung: `workflowRuns.testService` steht dort als „nur Mensch“, weil es mit `keys` erteilt; nach E123 ist das Erteilen abgetrennt, und das Ausführen geht mit `control`. `workflowRuns.deactivate` mindert nur und entzieht keine Rechte. B10 ist geteilt: Das Steuern steht in 91.

**Wartet auf:** Pull Request #333 (Autopiloten) in `main` (E143)

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · tests/unit/main/app/workflow-starts.test.ts „Fenster und CLI bekommen dieselbe Antwort“ je Operation; tests/unit/main/app/serve-core.workflow-starts.test.ts (CLI ohne Fenster) · 1765dae7
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Kommentar „vor dem Bau“ und Nachtrag B10 „starten und steuern“ der Tabelle, ein eigener Commit vor dem Bau · 99dd3714
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · tests/unit/main/app/serve-core.workflow-starts.test.ts: zwei Ordner im selben Profil, kein Fenster; data-folder/entries.platform.test.ts · 1765dae7
- [x] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
  - Beleg: test · tests/unit/main/app/workflow-starts.test.ts: Stufen, Agent und Client, Profil nicht zu schreiben (auch mit Wurf), Aufrufer geht mitten im Start, gleichzeitige Aufrufe · 1765dae7
- [x] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
  - Beleg: test · tests/unit/main/app/workflow-starts.test.ts „der Start und das Ausschalten erscheinen in den Strömen“ · 1765dae7
- [x] Ohne erteilte Rechte (89) antworten `workflowRuns.start` und `workflowRuns.testService` mit dem festen Grund `denied`, wie `repeat` heute; keine Operation der Gruppe erteilt etwas.
  - Prüfung: critical · Test: Ein Start ohne Freigabe ändert Register und Laufjournal nicht · manual
  - Beleg: test · tests/unit/main/app/workflow-starts.test.ts „Ohne Erteilung“: Register und Laufjournal unverändert · 1765dae7
- [x] `workflowRuns.testService` behält `confirmed: true` als Pflichtfeld, weil der Schritt nach außen wirkt; `control` genügt (E116, E123).
  - Prüfung: critical · Test ohne `confirmed`: Das Schema weist ab, kein Aufruf nach außen · manual
  - Beleg: test · tests/unit/main/app/workflow-starts.test.ts „ein Probelauf ohne confirmed: true“ · 1765dae7
- [x] Ein Auftrag, der ein Fenster braucht, hält ohne Fenster mit dem Grund aus 78; der Start selbst gelingt.
  - Prüfung: standard · Test: Lauf mit einem Schritt in einer Terminal-Session, ohne Fenster gestartet · manual
  - Beleg: test · tests/unit/main/app/workflow-starts.test.ts „ein Schritt, der ein Fenster braucht“: der Start gelingt, der Lauf hält mit window · 1765dae7

## Comments

- 2026-12-26 (vor dem Bau, je Eintrag am Dienst `workflowRuns` bestätigt): schreibend mit `control` stimmt für alle fünf Einträge. Antwortform Ergebnis; den Lauf danach zeigt der Strom `workflows.watch-runs`, die Aktivierung `workflows.watch-triggers` (88).
  - `workflowRuns.start` wird `workflows.start`. Der Dienst liest vom Wirkungsplan nur Kennung, Fassung und Datei und rechnet ihn selbst neu; die Operation nimmt darum genau diese drei und `values`. Sie startet nur, was erteilt ist, sonst `denied`.
  - `workflowRuns.repeat` wird `workflows.repeat`. Läuft genau diese Prüfung schon, antwortet sie mit deren Lauf.
  - `workflowRuns.testService` wird `workflows.test-service`, schreibend statt „nur Mensch“ (E123): Die Rechte erteilt vorher `workflows.grant`, das die Kennung des Probelaufs nennt. `confirmed: true` bleibt Pflicht.
  - `workflowRuns.deactivate` wird `workflows.deactivate`: entfernt die Aktivierung samt dem, was wartet; die Rechte bleiben.
  - `workflowRuns.catchUp` wird `workflows.catch-up`: startet nur, was der Auslöser schon darf; fehlt ein Recht, setzt der Auslöser aus (`changed`).
  - Geschrieben wird das Laufjournal im Profil, je Prüfpunkt in einem Zug (`WorkflowProfile.change`), und die Aktivierungen in der Warteschlange der Auslöser (`triggers/queue.ts`). `board.state.serially` ist nicht betroffen: Keine der fünf schreibt Dateien des Boards.
- 2026-12-26 (gebaut, Abweichungen und Grenzen):
  - In einer Umgebung, die nicht offen ist, schriebe ein Start einen Lauf, der sofort mit `denied` hielte. Darum antworten `start`, `repeat`, `test-service` und `catch-up` dort `environment-not-open` und schreiben nichts; `deactivate` geht trotzdem. `minimap serve` öffnet die Umgebung des Aufrufers selbst.
  - `workflows.catch-up` hält die Entscheidung fest, bevor der Lauf beginnt. Lässt sich nur das Laufjournal nicht schreiben, ist die Antwort leer, und der Termin wartet als Vorkommnis; der nächste Takt versucht es wieder.
  - Ein Aufrufer, der mitten im Start geht, bricht ihn nicht ab: Der Lauf beginnt ganz.
  - Die Aktivierungen (`triggers/storage.ts`) fangen jetzt einen Wurf beim Schreiben ab, wie Laufjournal und Register es schon taten; die Antwort ist `unavailable`.
  - Einen Probelauf kann ein Agent nur starten, wenn ihm der Mensch die Kennung aus `workflows.grant` nennt. Kein Strom zeigt sie vor dem Lauf.
  - Ein Agent mit `control`, der in einem Lauf arbeitet, kann denselben Workflow wieder starten. Die Grenze gegen Schleifen (`loop`) gilt nur für Auslöser, nicht für `workflows.start`; das war für Starts am Fenster schon so.
  - `workflow-parity.test.ts` („jede lesende Operation der Workflows ist hier genannt“) war rot, weil 88 sechs lesende Operationen dazugab. Der Test lässt jetzt genau diese aus, denn `workflow-run-parity.test.ts` nennt sie auf dieselbe Weise; jede andere neue muss er weiter nennen.
  - Das Wort zu `invalid-definition` in der Tabelle der Gründe heißt jetzt „Workflow nicht ausführbar“, weil es nicht mehr nur Auslöser meint. Bisher gab ihn nur eine Operation, die allein der Mensch ruft.
  - Nicht geprüft: E2E und das echte Fenster.
- 2026-12-26, unabhängige Prüfung: kein Befund zu diesem Ticket; die zwei zum Steuern stehen in 91.
