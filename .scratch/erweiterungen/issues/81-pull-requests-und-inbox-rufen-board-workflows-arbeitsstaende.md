# 81: pull-requests und inbox rufen Board, Workflows, Arbeitsstände und Autopilot über den Katalog

**What to build:** `pull-requests` liest Board, Konfiguration und Workflow-Läufe, bindet Arbeitsstände und meldet dem Autopiloten Änderungen über Operationen; `inbox` liest Läufe des Autopiloten und Prüfnotizen über Operationen.

**Type:** task

**Blocked by:** agenten-zugriff/48, workflow-board/71, workflow-board/72, workflow-board/73, always-on-agents/32, always-on-agents/33, native-agent-sessions/104, native-agent-sessions/105, workflow-board/88, workflow-board/79, workflow-board/82, workflow-board/81, native-agent-sessions/108

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 143

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (7 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `pull-requests`: `workflows`, `workContexts`, `board`, `boardConfig`, `autopilot`; `inbox`: `autopilot`, `reviewProfile`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Für `autopilot.touch` nennt die Tabelle eine schreibende Operation des Autopiloten und als besseren Weg ein Ereignis `pull-requests.changed`, auf das er hört. Pull Request #333 fügt `pull-requests` das Glied `machine` und drei Beiträge an den Kern hinzu (`pullRequestFacts`, `pullRequestClaims`, `autopilotTemplates`); sie haben in der Tabelle noch kein Ziel.

**Wartet auf:** Pull Request #333 in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereiche Board, Workflows, Arbeitsstände und Autopilot); die Erweiterung ruft das Tor als Art `plugin`. Fehlt eine Operation, weil kein Eintrag des Fenstervertrags sie trägt, legt dieses Ticket sie an, mit der Stufe, die die Einordnung des Bereichs für gleichartige Einträge nennt.
  - Prüfung: critical · Test je Operation mit einem Aufrufer der Art `plugin`; neu angelegte Operationen stehen unter `## Comments` · manual
- [ ] Der Autopilot erfährt eine Änderung an einem Pull Request, ohne dass `pull-requests` `core.autopilot` hält.
  - Prüfung: standard · Test: Pull Request ändern, der Autopilot wertet neu aus · manual
- [ ] `inbox` liest die Prüfnotizen der Tickets und speichert die Verknüpfung mit einem Chat über Operationen des Bereichs Workflow; das Dokument `reviewProfile` liest nur Git.
  - Prüfung: standard · Test je Operation · manual
- [ ] Die 7 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `pull-requests`, `inbox`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
