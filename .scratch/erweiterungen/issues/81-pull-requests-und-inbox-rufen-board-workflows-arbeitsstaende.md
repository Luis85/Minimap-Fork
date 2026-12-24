# 81: pull-requests und inbox rufen Board, Workflows, Arbeitsstände und Autopilot über den Katalog

**What to build:** `pull-requests` liest Board, Konfiguration und Workflow-Läufe, bindet Arbeitsstände und meldet dem Autopiloten Änderungen über Operationen und ein Ereignis; `inbox` liest Läufe des Autopiloten und Prüfnotizen und führt die Bücher der Entscheidungen und Rückfragen über Operationen. Drei Dokumente, die auch der Kern liest, bleiben dabei Ports des Kerns (E165).

**Type:** task

**Blocked by:** agenten-zugriff/48, workflow-board/71, workflow-board/72, workflow-board/73, always-on-agents/32, always-on-agents/33, native-agent-sessions/104, native-agent-sessions/105, 40, agenten-zugriff/42, workflow-board/88, workflow-board/79, workflow-board/82, workflow-board/81, native-agent-sessions/108, always-on-agents/35, git/14, git/19

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 143, 161, 162, 165, 183, 192

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (10 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `pull-requests`: `workflows`, `workContexts`, `board`, `boardConfig`, `autopilot`, `prProfile`; `inbox`: `autopilot`, `reviewProfile`, `autopilotDecisions`, `autopilotQuestions`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). erweiterungen/40 entscheidet vorher, ob der Port `autopilotQuestions` bleibt. Die Felder aus Lücke L9 der Einordnung (`projectId`) trägt `workContexts.read`. Pull Request #333 fügt `pull-requests` das Glied `machine` und drei Beiträge an den Kern hinzu (`pullRequestFacts`, `pullRequestClaims`, `autopilotTemplates`); sie haben in der Tabelle noch kein Ziel.

**Wartet auf:** Pull Request #333 in `main` (E143)

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Jede Methode, die eine Erweiterung bisher über eines der Glieder aus dem Hinweis rief, ist eine Operation im Katalog (Bereiche Board, Workflows, Arbeitsstände und Autopilot) und steht unter `calls` in den Daten der Erweiterung (E162, E183). Ein Handler ruft das Tor mit dem Aufrufer seiner Anfrage; nur Arbeit ohne Aufrufer (Takt, Start, Beobachter) läuft als `plugin` (E161). Welche Operation welchen Eintrag ersetzt und welches Ticket sie baut, steht in Abschnitt 9 der Einordnung; eine Operation, die dort nicht steht, legt dieses Ticket nicht an, sie steht als Frage unter `## Comments`.
  - Prüfung: critical · Test je Operation mit dem Aufrufer der Anfrage (Fenster und `minimap-agent`) und mit einem Takt als `plugin`; Test: Eine Operation außerhalb von `calls` wird abgewiesen · manual
- [ ] Der Autopilot erfährt eine Änderung an einem Pull Request über das Ereignis `pull-requests.changed`, das er abonniert; `pull-requests` hält `core.autopilot` nicht.
  - Prüfung: standard · Test: Pull Request ändern, der Autopilot wertet neu aus · manual
- [ ] `inbox` liest die Prüfnotizen der Tickets über `workflow.reviewNotes` und führt die Verknüpfung mit einem Chat über `workflow.reviewLinks` und `workflow.linkReview`, die dieses Ticket anlegt (Lücke L7 der Einordnung); der Port `reviewProfile` bleibt beim Kern (E165).
  - Prüfung: standard · Test je Operation · manual
- [ ] `inbox` führt die Bücher der Entscheidungen und Rückfragen der Autopilot-Läufe über die Operationen `autopilots.decisions.*` und `autopilots.questions.*` des Bereichs Autopilot; die Ports `autopilotDecisions` und `autopilotQuestions` bleiben beim Kern (E165).
  - Prüfung: critical · Test je Operation; Typecheck ohne die zwei Glieder · manual
- [ ] Die Handler der Operationen `pullRequests.*` liegen beim Port `prProfile` im Kern (E165, Frage 4 der Einordnung); der Haupt-Teil von `pull-requests` hält das Dokument nicht.
  - Prüfung: critical · Typecheck; bestehende Tests der Pull Requests laufen · manual
- [ ] Die 10 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `pull-requests`, `inbox`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
