---
stage: verify
---

# 78: Start und Steuerung der Workflow-Läufe nehmen Umgebung und Aufrufer, kein Fenster

**What to build:** Der Monitor reicht keine `WindowConnection` des Aufrufers mehr bis in `start`, `control`, `repeat`, `catchUp` und `testService`; ein Auftrag, der ein Fenster braucht, bekommt eines der Umgebung oder hält an.

**Type:** task

**Blocked by:** 77

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 76, 107, 117, 143

**Anforderungen:** A1, A2, A4, A25

Erhebung: [Board und Workflows](../../architecture/research/einordnung/a-board-workflows.md), „Tiefe Bindung an ein Fenster“ (1), zweiter Teil. Den Haltegrund nennt das Ticket nach dem Stand von #333 (dort `window`); für Operationen nennt A1 `no-window`. Dass der Kern die PTY einer Terminal-Session selbst hält, ist ein eigenes Ticket in Schritt 5 (E117).

**Wartet auf:** Pull Request #333 (Autopiloten) in `main` (E143)

## Abnahmekriterien

- [x] `start`, `control`, `repeat`, `catchUp` und `testService` des Monitors nehmen Umgebung und Aufrufer statt einer `WindowConnection`. Keine Funktion seiner Schnittstelle nimmt ein Fenster.
  - Prüfung: standard · Typtest: Die Schnittstelle von `createRunMonitor` nennt `WindowConnection` nicht · manual
  - Beleg: test · Typtest in `tests/unit/main/workflow/runs/run-windows.test.ts` „keine Funktion des Monitors und seines Dienstes nimmt ein Fenster“, geprüft von `npm run typecheck` · 8dfd857c
- [x] Ein Executor, dessen Auftrag ein Fenster braucht (ein Prompt in eine Terminal-Session), bekommt ein Fenster der Umgebung, wenn eines offen ist, gleich welcher Aufrufer den Lauf startete.
  - Prüfung: standard · Test: Start über einen Aufrufer ohne Fenster, ein Fenster der Umgebung ist offen, der Auftrag läuft · manual
  - Beleg: test · `tests/unit/main/workflow/runs/run-windows.test.ts` „nimmt eines der Umgebung, auch wenn ein Aufrufer ohne Fenster den Lauf startete …“ bestanden · 8dfd857c
- [x] Ohne Fenster hält ein solcher Auftrag mit einem geschlossenen Grund an. Der Lauf wird nicht als gescheitert oder unklar gebucht, und nichts startet von selbst (A25).
  - Prüfung: critical · Test gegen das Laufjournal: Haltegrund ohne Fenster; mit Fenster lässt sich der Auftrag wiederholen · manual
  - Beleg: test · `tests/unit/main/workflow/runs/run-windows.test.ts` „hält ohne Fenster mit „window“ an …“ bestanden · 8dfd857c
- [x] Schließt das Fenster, das einen Auftrag führt, mitten im Auftrag, endet der Auftrag wie heute als unklar und nie als erledigt.
  - Prüfung: critical · Test: Fenster schließt im Auftrag · manual
  - Beleg: test · `tests/unit/main/workflow/runs/run-windows.test.ts` „schließt es mitten im Auftrag, ist er unklar, nie erledigt …“ bestanden · 8dfd857c
- [x] Aufträge, die kein Fenster brauchen (Dienstschritte, externe Aufrufe, Git-Schritte), laufen ohne Fenster zu Ende.
  - Prüfung: standard · Test im Zusammenbau ohne Fenster je Art von Executor · manual
  - Beleg: test · `tests/unit/main/app/workflow-runs.steps.test.ts` „Befehl, externer Aufruf und Git-Schritt laufen mit den Ausführern der App ohne Fenster zu Ende“ bestanden · 8dfd857c
- [x] Die Routen `workflowRuns.*` rufen den Monitor mit der Umgebung des Fensters und dem Aufrufer `owner`; im Fenster ändert sich nichts.
  - Prüfung: standard · Bestehende Tests der Läufe laufen; die betroffenen E2E-Journeys · manual
  - Beleg: test · tests/unit/main/workflow, tests/unit/main/workflows und tests/unit/main/app/workflow-*, dazu die E2E-Journeys 07 und 14 (Stufe `fake`, Linux, Deutsch) · af32fc57

## Comments

- 2026-12-26 (Umsetzung): Umgebung und Aufrufer nennt `services.use('workflowRuns', { caller, environment }, …)`; der Monitor selbst gehört zu einer Umgebung. Der Aufrufer ändert heute nichts, darum reicht ihn der Dienst nicht als unbenutztes Argument weiter. Was ein Agent darf und sieht, entscheiden 88 bis 91 in `for(caller)`.
- 2026-12-26: Ein Ausführer sagt mit `needsWindow`, ob ein Auftrag ein Fenster braucht. Heute ist das jeder Prompt, auch an eine native Session: Zustellung, Rückfrage und Anzeige hängen dort an der Seite.
- 2026-12-26: Ein Lauf ohne Klick mit dem Grund `window` geht wie bisher von selbst weiter, sobald ein Fenster da ist (workflows/74). Einen von Hand oder von einem Aufrufer gestarteten wiederholt nur ein Mensch (A25). Angehaltene Sessions weckt der Monitor ebenfalls nur mit Fenster.
- 2026-12-26: Der Test „wartet nach stop in beiden Fenstern …“ in `actors.test.ts` verlor die zwei Seiten, weil keine Funktion mehr eine nimmt; geprüft wird dasselbe.
- 2026-12-26: E2E wie in 77 vermerkt, auf demselben Stand; auch hier bleibt das letzte Kriterium bis zur CI offen.
- 2026-12-26, E2E auf af32fc57 unter Linux, Stufe `fake`: Journeys 01, 07 und 14, 49 von 49. Zwei Fälle mit schreibgeschütztem Ticket scheitern als root, weil root den Schreibschutz umgeht; ohne dieses Sonderrecht (`setpriv --bounding-set=-dac_override,-dac_read_search`) bestehen sie. Windows, macOS und die Stufe `real` sind nicht gelaufen.
