# 107: Terminal-Sessions entstehen nur im Session-Dienst

**What to build:** Der Start einer Terminal-Session (Hintergrunddienst von Claude oder direkte PTY) läuft für Dialog, Übergabe, Autopilot, Workflow und Katalog über denselben Weg im Session-Dienst.

**Type:** task

**Blocked by:** 106

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 2 · Entscheidungen 72, 374, 381

**Anforderungen:** A8, A9, A24

`startNewSession` (`src/main/sessions/new-session.ts`) rufen fünf Stellen mit eigenen Abhängigkeiten: `ipc/routes/new-session.ts`, `ipc/routes/handoff-terminal.ts`, `autopilot/start-ticket.ts`, `app/workflow-interactive.ts` und `app/catalog-session-commands.ts`. Die direkte PTY hat seit 79 ihren Start im Kern. Der Eintrag im Register entsteht erst, wenn die Kennung bekannt ist (`background` nach dem Start).

`startNewSession` und `launchDirect` werden Helfer des Dienstes. Das Start-Terminal mit seinen Rückfragen und der Fortschritt bleiben beim Fenster (85).

## Abnahmekriterien

- [ ] Der Dienst hat einen Weg „Terminal anlegen“ für beide Arten des Starts; alle fünf Stellen und `shell.startAgent` rufen ihn. Ihre Einträge fallen aus der Liste in 103.
  - Prüfung: critical · Regeltest aus 103; Test je Aufrufer · manual
- [ ] Der Eintrag steht im Register, bevor der Prozess startet, und trägt dieselbe Kennung danach. Findet Minimap die Kennung des Anbieters nicht, steht die Session als „unklar“ da und verschwindet nicht.
  - Prüfung: critical · Test: Start ohne gefundene Kennung; Absturz zwischen Start und Kennung, danach ein Eintrag, kein zweiter Start · manual
- [ ] Taucht die Session danach in der Liste des Anbieters auf, ordnet der Dienst sie dem Eintrag zu und legt keinen zweiten an.
  - Prüfung: critical · Test mit Liste vor und nach der Zuordnung, auch mit zwei Starts im selben Ordner · manual
- [ ] Befehlszeile, Umgebungsvariablen und Art des Prozessbaums sind dieselben wie vorher; Minimap tippt nichts und begrenzt nichts (A8).
  - Prüfung: critical · Vergleich der Aufrufe vor und nach dem Umbau je Aufrufer · manual
- [ ] `beginStart` hält Anhängen in Umgebung und Worktree weiter auf; ein beendeter Start hält nicht für immer.
  - Prüfung: critical · Fälle in `fixtures/session-access/cases.json` laufen unverändert · manual
- [ ] Autopilot und Workflows starten wie vorher, auch wenn der Ordner belegt oder das Konto aus ist, mit denselben Gründen.
  - Prüfung: standard · Bestehende Tests unter `tests/unit/main/autopilot/` und der Workflows · manual

## Comments
