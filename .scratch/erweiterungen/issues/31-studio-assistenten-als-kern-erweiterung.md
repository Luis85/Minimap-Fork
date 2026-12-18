---
stage: backlog
---
# 31: Assistenten des Studios als Kern-Erweiterung

**What to build:** Interviews, Personas, Ideen und Recherche-Pool werden eine abschaltbare Kern-Erweiterung, die das Design-Studio nutzt (`uses: ['design-studio']`). Ihre Routen kommen aus der Liste statt aus `routeAll`. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 8).

**Type:** task

**Blocked by:** 30

**Status:** ready-for-agent

Plan: [spec.md](../spec.md) (Q2, Q11, Q17, Q22), [Architektur](../specs/architektur.md) §3, [30](30-design-studio-als-kern-erweiterung.md) (Entscheidung 3), `docs/howto/neue-kern-erweiterung.md`.

## Entscheidungen

Vom Nutzer am 2026-12-18 abgenommen. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code: Die Assistenten sind kein eigener Bereich neben dem Studio, sondern Teil davon.
   - Haupt: `src/main/studio/interview-store.ts`, `interview-turn.ts`, `persona-*.ts`, `personas.ts`, `ideation.ts`, `research-pool.ts`.
   - Renderer: Reiter in `src/renderer/src/components/studio/` (`StudioInterview.vue`, `StudioPersonas.vue`, `StudioIdeas.vue`, `StudioResearch.vue`), Stores `interviews.ts`, `personas.ts`, `studio-ideas.ts`, `research-pool.ts`.
   - Routen in `src/main/ipc/routes/all.ts:360-363`: `routeInterviews`, `routeIdeation`, `routePersonas`, `routeResearchPool`. Die beiden ersten teilen `assistants` (Zeile 273: `assistantProvider`, Registry, Dateien, Dialog, Bereich, `lease`) mit `routeWorkflowAssistant` (Zeile 359).
   Darum wartet dieses Ticket, abweichend vom Schnitt des Reviews, auf 30; 19, 22 und 26 kommen über 30 mit. Die Reiter trägt es über den Behälter aus 30 (Entscheidung 5) bei.
2. Nimmt das Ticket den Workflow-Assistenten (`routeWorkflowAssistant`) mit? **Entschieden (Nutzer, 2026-12-18):** nein: Er bleibt im Kern und gehört ausdrücklich nicht zum Umfang dieses Tickets. Er lebt im Editor der Workflows (`src/renderer/src/components/workflows/assistant/WorkflowAssistant.vue`, Store `workflow-assistant.ts`), nicht im Studio; mit dem Studio abgeschaltet hätte er sonst keinen Grund zu fehlen. Der gemeinsame Teil `assistants` wird ein Dienst des Kerns, den beide nutzen. Ob er später eine eigene Kern-Erweiterung neben dem Workflow-Editor wird (c), ist offen und hat kein Ticket. Verworfen: (a) als Teil dieser Erweiterung.
3. Wie viele Erweiterungen sind es? **Entschieden (Nutzer, 2026-12-18):** (a) eine: „Assistenten des Studios“ (`studio-assistants`). Personas lesen Belege aus Interviews und Recherche (`PersonaSources.vue`, `persona-evidence.ts`); vier Erweiterungen hätten Abhängigkeiten im Kreis oder fast im Kreis. Verworfen: (b) je Reiter eine.
4. Kanäle, Befehls-IDs und Einstellungsschlüssel bleiben (Regel „Namen“ im Howto).

## Abnahmekriterien

- [ ] `studio-assistants` steht in den drei Listen mit `uses: ['design-studio']`; `routeAll` ruft `routeInterviews`, `routeIdeation`, `routePersonas` und `routeResearchPool` nicht mehr. Prüfweg: Grep in `src/main/ipc/routes/all.ts` ohne Treffer.
- [ ] Ist das Studio aus, steht `studio-assistants` als „braucht Design-Studio“; ihre Reiter fehlen, ohne Neustart. Prüfweg: Unit-Test mit `switchedOrder`; Komponenten-Test des Studio-Panels ohne die Reiter.
- [ ] Der Workflow-Assistent bleibt im Kern (Entscheidung 2): `routeAll` ruft weiter `routeWorkflowAssistant`, und `assistants` ist ein Dienst des Kerns, den der Workflow-Assistent und `studio-assistants` nutzen. Mit abgeschalteten Assistenten oder abgeschaltetem Studio läuft er wie vorher. Prüfweg: Grep nach `routeWorkflowAssistant` in `src/main/ipc/routes/all.ts` mit Treffer; die bestehenden Tests des Workflow-Assistenten ohne geänderte Erwartung grün.
- [ ] Laufende Züge eines Interviews fragen vor dem Abschalten (`runningWorkOf`) und enden danach. Prüfweg: Unit-Test.
- [ ] Die Probe „Entfernen“ ([22](22-probe-entfernen-automatisiert.md)) ist für `studio-assistants` grün und lässt Studio und Workflow-Assistent übersetzbar. Prüfweg: Befehl `npm run probe:remove -- studio-assistants`; CI-Job.
- [ ] `docs/howto/neue-kern-erweiterung.md` nennt die Erweiterung als Beispiel für `uses` auf eine andere Kern-Erweiterung. Prüfweg: Grep nach `studio-assistants` im Howto.

## Comments
