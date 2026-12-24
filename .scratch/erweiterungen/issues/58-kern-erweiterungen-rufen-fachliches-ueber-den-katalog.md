# 58: Kern-Erweiterungen rufen Fachliches über den Katalog

**What to build:** Die Kern-Erweiterungen rufen Fachdienste (`sessions`, `board`, `git`, `worktrees`, `autopilot`, `workflows`, `providers`, `prompts`, `workContexts`) über Operationen des Katalogs statt über `core`.

**Type:** task

**Blocked by:** 56, agenten-zugriff/48, workflow-board/72, git/09, agent-inbox/63, design-studio/31, sessions/73, app-rahmen/122

**Status:** needs-info — wartet auf den Entwurf der Host-Dienste

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86

**Anforderungen:** A10

## Abnahmekriterien

- [ ] Je Kern-Erweiterung sind die fachlichen Einträge der Erlaubnisliste entfernt; die Erweiterung ruft das Tor als Art `plugin`.
  - Prüfung: standard · Test `tests/lint/core-glieder-erlaubt.ts` mit kürzerer Liste · manual
- [ ] Die Probe „Entfernen“ läuft für jede betroffene Erweiterung.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
