---
stage: verify
---

# 88: Workflow-Läufe lesen: Läufe, Auslöser, Wirkungsplan und Belegbasis

**What to build:** Ein Aufrufer liest die Läufe einer Umgebung mit Prüfpunkten und Verbrauch, die Aktivierungen der Auslöser, den Wirkungsplan einer Fassung, die Belegbasis eines Laufs und womit ein Auftrag starten kann, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, 73, 77

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 143, 146, 107

**Anforderungen:** A2, A4, A5

Einträge (5): `workflowRuns.basis`, `workflowRuns.list`, `workflowRuns.agents`, `workflowRuns.preview`, `workflowRuns.triggers`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B9. Präfix der Operationen: `workflows.*` (E146). Abweichung von der Kette: Die vier Gruppen der Läufe hängen als eigener Zweig an 73, weil sie einen eigenen Vertrag und eigene Routen ändern (`workflow-runs.ts`) und auf #333 warten; in der Kette des Bereichs hielten sie sonst jede schreibende Gruppe des Boards auf. #333 ändert Ein- und Ausgaben dieser Einträge (`activate` mit `parallel`, `agents` mit `unattended`, neue `PAUSE_REASONS`); das zweite Kriterium führt die Tabelle nach.

**Wartet auf:** Pull Request #333 (Autopiloten) in `main` (E143)

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · tests/unit/main/app/workflow-run-parity.test.ts, serve-core.workflow-runs.test.ts und tests/unit/main/ipc/routes/workflow-runs.test.ts · 93eaca32
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Kommentar „vor dem Bau“ und Nachtrag B9 der Tabelle · cee42c08
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · tests/unit/main/app/serve-core.workflow-runs.test.ts: zwei Ordner, kein Fenster; workflow-runs-fastlane.test.ts: Stapel eines Skripts ohne den anderen Ordner · 93eaca32
- [x] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
  - Beleg: test · tests/unit/main/app/workflow-run-parity.test.ts (Stufen), data-folder/entries.platform.test.ts (Agent und Client) und workflow-rights.test.ts (Wert des Geheimnisses in keiner Antwort) · 93eaca32
- [x] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
  - Beleg: test · tests/unit/main/app/workflow-run-parity.test.ts „als Strom“ und tests/unit/main/workflow/runs/feeds.test.ts · 93eaca32
- [x] `workflowRuns.list` und `workflowRuns.triggers` werden Ströme mit Momentaufnahme; sie ersetzen für andere Gesichter die Revision aus `workflowRuns.changed`, nach der das Fenster neu liest. Die Liste enthält die Prüfläufe im Hintergrund.
  - Prüfung: standard · Test: Der Start eines Laufs erscheint im Strom ohne erneutes Lesen · manual
  - Beleg: test · tests/unit/main/app/workflow-run-parity.test.ts: der Start erscheint im Strom; feeds.test.ts: Prüfläufe im Hintergrund · 93eaca32
- [x] `workflowRuns.preview` nennt je aufgerufenem Workflow, ob seine Fassung auf diesem Gerät freigegeben ist (`granted`), und erteilt nichts.
  - Prüfung: standard · Test: Die Vorschau ändert das Register der Freigaben nicht · manual
  - Beleg: test · tests/unit/main/app/workflow-run-parity.test.ts: `granted` je Aufruf, Register unverändert · 93eaca32

## Comments

- 2026-12-25 (ABGLEICH-4): Pull Request #333 hat `workflow-runs.stack` gebracht (woran die Autopiloten dieses Rechners arbeiten und was wartet, über alle offenen Ordner, workflows/90) mit dem Ereignis `workflow-runs.stack-changed`. Kein Ticket und keine Zeile der Tabelle nennt den Eintrag. Er liest nur und gehört zu dieser Gruppe; das zweite Kriterium ordnet ihn vor dem Bau ein. Zu klären ist dabei: Die Antwort nennt alle offenen Ordner, das dritte Kriterium verlangt Daten nur dieses Ordners.
- 2026-12-25 (Entscheidung des Art-Directors): `workflow-runs.stack` geklärt. Für Agenten filtert die Operation auf den Ordner des Aufrufers, wie das dritte Kriterium es verlangt; das Fenster behält die ganze Sicht. Dazu ein Test: Ein Agent mit Freigabe für Ordner A sieht nichts aus Ordner B.
- 2026-12-26 (vor dem Bau, je Eintrag am Dienst `workflowRuns` bestätigt): Einordnung „lesend“ und Stufe `see` stimmen für alle fünf Einträge; keiner schreibt Dateien, startet oder erteilt etwas.
  - `workflowRuns.basis` wird `workflows.run-basis`, Ergebnis. Der Wert ist ein Objekt mit `basis`, das `null` sein kann.
  - `workflowRuns.list` wird der Strom `workflows.watch-runs`, `workflowRuns.triggers` der Strom `workflows.watch-triggers`. Lässt sich ein Teil nicht lesen, sagt es `problem` im Stand; der Strom bleibt offen.
  - `workflowRuns.agents` wird `workflows.startable-agents`, Ergebnis.
  - `workflowRuns.preview` wird `workflows.effect-plan`, Ergebnis. Der Dienst liest dafür nur und ändert das Register der Freigaben nicht.
  - Zusätzlich `workflow-runs.stack` mit `workflow-runs.stack-changed` (#333): lesend, `see`, der Strom `workflows.watch-stack`. Nur der Besitzer sieht alle offenen Ordner, jeder andere Aufrufer nur seinen; dann fehlen auch `lane` und angehaltene Tickets anderer Ordner.
- 2026-12-26 (gebaut, Abweichungen und Grenzen):
  - Das Fenster liest Läufe und Auslöser weiter nach der Revision `workflowRuns.changed` neu, wie das sechste Kriterium es beschreibt; seine Einträge `list` und `triggers` nehmen dafür den Stand derselben Ströme. Dem Stapel folgt es selbst: `workflow-runs.stack` und `workflow-runs.stack-changed` entfallen.
  - Ein abgelehnter Wirkungsplan nennt den aufgerufenen Workflow (`workflow`) nicht mehr, an dem es liegt. Die Oberfläche zeigte ihn nie.
  - Ohne `run` schickt `workflows.watch-runs` alle Läufe mit ihrem ganzen Journal; passt das nicht, endet der Strom für einen Agenten mit `reply-too-large`.
  - Zwei Regeltests waren seit 77 rot, weil Takt und Frage nach dem Datenordner umgezogen sind (`tests/lint/zeitgeber.test.ts`, `tests/lint/wege-in-den-auftrag.test.ts`). Sie nennen jetzt die neuen Dateien, die Regeln sind dieselben.
  - Nicht geprüft: E2E und das echte Fenster.

### 26. Dezember 2026: Unabhängige Prüfung, zwei Befunde behoben

- `workflows.watch-runs` meldete nicht, wenn ein Prüflauf im Hintergrund seinen Stand wechselte, etwa von `pending` zu `denied`: Verglichen wurde dasselbe Objekt mit sich selbst. Test: `tests/unit/main/workflow/runs/feeds.test.ts`.
- Die Ströme der Läufe und Auslöser nannten jedem Aufrufer auch Fassungen und Tickets aus Minimaps Datenordner. Für alle außer dem Besitzer fehlen solche Zeilen jetzt. Test: ebenda und die Zeilen in `tests/files/data-folder-workflow-runs.ts`. Grenze: Einen Lauf ohne gespeicherten Wirkungsplan beurteilt nur der Ordner der Bibliothek, nicht seine Datei.
