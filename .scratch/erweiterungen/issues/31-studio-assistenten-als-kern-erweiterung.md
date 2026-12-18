---
stage: backlog
---
# 31: Assistenten des Studios als Kern-Erweiterung

**What to build:** Interviews, Personas, Ideen und Recherche-Pool werden eine abschaltbare Kern-Erweiterung, die das Design-Studio nutzt (`uses: ['design-studio']`). Ihre Routen kommen aus der Liste statt aus `routeAll`. Abgespalten aus dem Review der Erweiterungs-Architektur vom 18. Dezember 2026 (Befund 8).

**Type:** task

**Blocked by:** 30

**Status:** needs-triage

Plan: [spec.md](../spec.md) (Q2, Q11, Q17, Q22), [Architektur](../specs/architektur.md) §3, [30](30-design-studio-als-kern-erweiterung.md) (Entscheidung 3), `docs/howto/neue-kern-erweiterung.md`.

## Entscheidungen

Vorschläge aus dem Review vom 18. Dezember 2026, offen zur Abnahme durch den Nutzer; nichts davon ist schon entschieden. Befunde am Code tragen Pfad und Zeile.

1. Befund am Code: Die Assistenten sind kein eigener Bereich neben dem Studio, sondern Teil davon.
   - Haupt: `src/main/studio/interview-store.ts`, `interview-turn.ts`, `persona-*.ts`, `personas.ts`, `ideation.ts`, `research-pool.ts`.
   - Renderer: Reiter in `src/renderer/src/components/studio/` (`StudioInterview.vue`, `StudioPersonas.vue`, `StudioIdeas.vue`, `StudioResearch.vue`), Stores `interviews.ts`, `personas.ts`, `studio-ideas.ts`, `research-pool.ts`.
   - Routen in `src/main/ipc/routes/all.ts:360-363`: `routeInterviews`, `routeIdeation`, `routePersonas`, `routeResearchPool`. Die beiden ersten teilen `assistants` (Zeile 273: `assistantProvider`, Registry, Dateien, Dialog, Bereich, `lease`) mit `routeWorkflowAssistant` (Zeile 359).
   Darum wartet dieses Ticket, abweichend vom Schnitt des Reviews, auf 30; 19, 22 und 26 kommen über 30 mit. Die Reiter trägt es über den Behälter aus 30 (Entscheidung 5) bei.
2. Frage: Nimmt das Ticket den Workflow-Assistenten (`routeWorkflowAssistant`) mit?
   - (a) ja, als Teil dieser Erweiterung;
   - (b) nein, er bleibt im Kern;
   - (c) nein, er wird später eine eigene Kern-Erweiterung neben dem Workflow-Editor.
   Empfehlung: (c). Er lebt im Editor der Workflows (`src/renderer/src/components/workflows/assistant/WorkflowAssistant.vue`, Store `workflow-assistant.ts`), nicht im Studio. Mit dem Studio abgeschaltet hätte er sonst keinen Grund zu fehlen. Bis dahin (b). Der gemeinsame Teil `assistants` wird ein Dienst des Kerns, den beide nutzen.
3. Frage: Wie viele Erweiterungen sind es?
   - (a) eine: „Assistenten des Studios“ (`studio-assistants`);
   - (b) je Reiter eine (Interviews, Personas, Ideen, Recherche).
   Empfehlung: (a). Personas lesen Belege aus Interviews und Recherche (`PersonaSources.vue`, `persona-evidence.ts`); vier Erweiterungen hätten Abhängigkeiten im Kreis oder fast im Kreis.
4. Kanäle, Befehls-IDs und Einstellungsschlüssel bleiben (Regel „Namen“ im Howto).

## Abnahmekriterien

- [ ] `studio-assistants` steht in den drei Listen mit `uses: ['design-studio']`; `routeAll` ruft `routeInterviews`, `routeIdeation`, `routePersonas` und `routeResearchPool` nicht mehr. Prüfweg: Grep in `src/main/ipc/routes/all.ts` ohne Treffer.
- [ ] Ist das Studio aus, steht `studio-assistants` als „braucht Design-Studio“; ihre Reiter fehlen, ohne Neustart. Prüfweg: Unit-Test mit `switchedOrder`; Komponenten-Test des Studio-Panels ohne die Reiter.
- [ ] Der Workflow-Assistent folgt Entscheidung 2 und läuft mit abgeschalteten Assistenten wie vorher. Prüfweg: die bestehenden Tests des Workflow-Assistenten ohne geänderte Erwartung grün.
- [ ] Laufende Züge eines Interviews fragen vor dem Abschalten (`runningWorkOf`) und enden danach. Prüfweg: Unit-Test.
- [ ] Die Probe „Entfernen“ ([22](22-probe-entfernen-automatisiert.md)) ist für `studio-assistants` grün und lässt das Studio übersetzbar. Prüfweg: Befehl `npm run probe:remove -- studio-assistants`; CI-Job.
- [ ] `docs/howto/neue-kern-erweiterung.md` nennt die Erweiterung als Beispiel für `uses` auf eine andere Kern-Erweiterung. Prüfweg: Grep nach `studio-assistants` im Howto.

## Comments
