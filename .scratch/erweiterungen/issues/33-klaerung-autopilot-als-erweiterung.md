---
stage: backlog
---
# 33: Klärung: Autopilot als Erweiterung?

**What to build:** Messen, wie eng der Autopilot an Sessions, Workflow und Worktrees hängt, und entscheiden lassen, ob er eine Kern-Erweiterung wird, welche Fähigkeiten oder Funktionen der API er dafür bräuchte und was dagegen spricht. Ergebnis ist eine Notiz, kein Umbau. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 8).

**Type:** research

**Blocked by:** 26

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q6, Q11, Q21, Q29), [26](26-faehigkeiten-statt-einzel-haken.md), Bereich `.scratch/always-on-agents/`, Vorbild für Form und Ablage: [Spike 02](02-spike-registries-aus-einer-liste.md) mit Ergebnis [research/spike-02.md](../research/spike-02.md).

## Entscheidungen

Vom Nutzer am 2026-12-18 abgenommen. Befunde am Code tragen Pfad und Zeile.

1. Typ `research` wie Spike 02. Den Typ `spike` kennt der Tracker nicht (`docs/agents/issue-tracker.md`, Abschnitt Ticket).
2. Ausgangslage am Code:
   - fallow-Zone `autopilot` darf `sessions` und `workflow` importieren (`.fallowrc.main.jsonc:124`).
   - Verdrahtung: `routeAutopilot` in `src/main/ipc/routes/all.ts:402`, `autopilotWiring` in `src/main/app/compose.ts:51, 273-274` (Aufruf in Zeile 274), Feld `autopilot` in `RouteDependencies` (`all.ts:199-200`).
   - Etwa 46 Dateien unter `src/` mit „autopilot“ im Pfad.
3. Der wichtigste Widerspruch vorab: Der Autopilot startet Sessions ohne Klick (always-on-agents/03). Die API v1 startet eine Session nur über den Ablauf „Neue Session“, in dem der Nutzer startet (Q21, `SessionsApi.start`, `src/shared/extension-api/api.ts:99-106`). Eine Kern-Erweiterung Autopilot bräuchte also eine Fähigkeit oder Funktion, die die API v1 bewusst nicht hat. Q11 nennt den Autopilot weder als optional noch als festen Kern.
4. Die Klärung wägt drei Antworten ab:
   - (a) Autopilot wird Kern-Erweiterung mit einer Fähigkeit des Kerns „Session ohne Klick starten“, die nur Kern-Erweiterungen bekommen (bricht Q1/Q8 an einer Stelle, bewusst);
   - (b) Autopilot wird Kern-Erweiterung, die Sessions über den Ablauf „Neue Session“ des Kerns startet, mit vorheriger Zustimmung je Ordner als Teil des Ablaufs;
   - (c) Autopilot bleibt fester Kern; Q11 nennt ihn dann ausdrücklich.
   **Entschieden (Nutzer, 2026-12-18):** Die Klärung prüft zuerst (b), weil es Q1 hält; fällt die Messung schlecht aus, empfiehlt sie (c). (a) wird nicht verfolgt. Welche Antwort gilt, entscheidet der Nutzer nach der Notiz.

## Abnahmekriterien

- [ ] Die Notiz `.scratch/erweiterungen/research/spike-33.md` zählt die Kopplung: Importe der Zone `autopilot` in andere Zonen und umgekehrt, Felder in `RouteDependencies` und `AppParts`, Stellen in `compose.ts`, Tests, die ihn kennen. Jede Zahl mit Befehl oder Grep, damit sie sich wiederholen lässt. Prüfweg: Review der Notiz; die Befehle darin laufen und liefern dieselben Zahlen.
- [ ] Die Notiz nennt je Abhängigkeit (Sessions, Workflow, Worktrees, Einstellungen, Ereignisse), ob sie über die API v1, eine Fähigkeit aus 26, `uses` auf eine Kern-Erweiterung oder gar nicht abbildbar ist. Prüfweg: Review der Notiz gegen `src/shared/extension-api/api.ts` und `src/shared/capabilities/`.
- [ ] Die Notiz empfiehlt nach Entscheidung 4 (b) oder (c), mit Begründung, und nennt die Folgetickets mit Schnitt, oder begründet (c) mit einem Vorschlag für den Wortlaut von Q11. Prüfweg: Review; Antwort des Nutzers unter `## Comments`.

## Comments
