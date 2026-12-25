# Belegung der Befunde

Stand: 25. Dezember 2026, 12:00 UTC, `pr-369/stand` auf `a7224967b` oder neuer, `pr-357/stand` auf `a32b6cfaa`. Diese Datei schreibt nur die Review-Sitzung.

- Jeder Befund hat genau eine zuständige Sitzung. Sie steht hier, sobald der Befund verschickt ist; niemand sonst baut daran.
- Gebündelt wird nach Dateien: Wer eine Datei hat, bekommt auch die weiteren Befunde darin.
- Lassen Plan und Ticket mehrere Wege zu, entscheidet die Umbau-Sitzung (beim Rahmen die Rahmen-Sitzung) oder der Nutzer, bevor der Befund verteilt wird. Die Entscheidung steht im Befund.
- Zustand: `offen`, `in Arbeit`, `geliefert` (Branch fertig, nicht gemergt), `gemergt` (noch nicht nachgeprüft), `erledigt` (nachgeprüft). Den Branch meldet die zuständige Sitzung; steht keiner da, ist er mir nicht bekannt.

## Offen: halten den Umbau (P0 und P1)

| Befund | Dateien | Sitzung | Branch | Stand |
| --- | --- | --- | --- | --- |
| AGENT-1 (P0) | `src/main/agents/journal.ts`, `src/shared/agents/world.ts` | Improvement | `pr-369/befunde-*` | in Arbeit; laut Improvement gebaut, eigene Nachprüfung läuft |
| AGENT-2, AGENT-3 | `src/main/agents/runtime.ts`, `src/main/ipc/plugins/inbox/agent-chats.ts`, `src/main/agent-inbox/delivery-controls.ts` | Improvement | `pr-369/befunde-*` | in Arbeit |
| AGENT-4, AGENT-5 (P2) | `src/main/agent-inbox/checkpoint.ts`, `src/main/agent-inbox/scan.ts`, `src/renderer/src/composables/use-inbox-composer.ts` | Improvement | `pr-369/befunde-agent-notiz` | geliefert mit `c154cc275`, Nachprüfung läuft |
| Kit-Leser 1 bis 3, KIT-1, KIT-2 | `src/shared/pull-request-record.ts`, `src/shared/agent-profiles/read.ts`, `src/shared/environment-file/read.ts`, `src/shared/workflows/file.ts`, `src/shared/workflows/bpmn/xml.ts`, `scripts/project-kit/pull-requests.ts` | Improvement | `pr-369/befunde-*` | in Arbeit; Kit-Leser laut Improvement gebaut, eigene Nachprüfung läuft |
| SPUR-1, KIT-3, KIT-4 | `src/shared/workflow/plan-trace.ts`, `src/shared/workflow/plan-gaps.ts`, `src/main/workflow/feature-plans.ts` | Umbau | `pr-369/spur-1` | gemergt mit `de3d09fc5`, Nachprüfung läuft |
| ECS-1, ECS-2 | `src/main/app/minimap-cli.ts`, `src/shared/studio/studio-mcp.ts`, `src/shared/agent-api/operations/ecs.ts`, `docs/breaking-changes.md` | Improvement | nicht gemeldet | in Arbeit |
| STATIK-1, Rest | `src/shared/agents/thought.ts`, `src/shared/agents/world.ts`, Exporte der Agenten-Dateien, `parseRecord` | Improvement | `pr-369/befunde-*` | in Arbeit; Teil des Umbaus gemergt mit `1d625b1fe`, `originOf` mit `e74ea3394`, beide noch nicht nachgeprüft |

## Offen: halten nichts auf (P2)

| Befund | Dateien | Sitzung | Branch | Stand |
| --- | --- | --- | --- | --- |
| AGENT-6 bis AGENT-15 | siehe `agent-im-composer.md` | Improvement | `pr-369/befunde-*` | offen |
| Kit-Leser 4 und 5 | `tests/unit/scripts/pr-record-app.test.ts` | Improvement | `pr-369/befunde-*` | offen |
| KIT-5 bis KIT-7 | `scripts/project-kit/run.ts`, `pull-requests.ts`, `commands/status.ts`, `commands/workflows.ts` | Improvement | nicht gemeldet | offen, nach KIT-1 und KIT-2 |
| ECS-3 bis ECS-7 | siehe `ecs-ueber-katalog.md` | Improvement | nicht gemeldet | in Arbeit, ECS-5 offen |
| SPUR-2, SPUR-3 | `tests/unit/scripts/wertstrom-command.test.ts`, `docs/wertstrom/artefakte.md`, `.claude/skills/trace-value/SKILL.md`, `scripts/dev/wertstrom.mjs` | Umbau | `pr-369/spur-1` | gemergt mit `de3d09fc5`, Nachprüfung läuft |
| KOPPLUNG-N1, KOPPLUNG-N2 | `src/main/adapters/remote-control/`, `src/main/diagnostics/logger.ts` | Improvement | `pr-369/befunde-kopplung-protokoll` | geliefert mit `c463ab5cd`, Nachprüfung läuft |
| TERMINAL-N1 bis TERMINAL-N3 | `docs/markdown-vergleich.md`, `docs/breaking-changes.md`, `src/shared/i18n/*/review-handoff.ts` | Rahmen | nicht gemeldet | offen |
| KERN-N3 | `eslint.config.js`, `tests/lint/luecken-der-regeln.test.ts` | Rahmen | nicht gemeldet | offen |
| NACHARBEIT-N1, NACHARBEIT-N2 | `src/renderer/src/terminal/terminal-focus.ts` und Tests | Rahmen | Vorhaben #357 | offen, nächste Runde |

**Gemeinsame Dateien:** Das Bündel `packages/project-kit/kit.mjs.txt` baut jede Sitzung neu, die Leser oder Befehle ändert. Nach dem letzten dieser Merges baut es die Umbau-Sitzung noch einmal. An `docs/breaking-changes.md` hängt jeder nur seinen Eintrag an. STATIK-1 und AGENT-1 bis 3 liegen in denselben Dateien und gehören darum in eine Hand.

## Erledigt (nachgeprüft)

| Befund | Commit |
| --- | --- |
| Sichere Türen 1 bis 4 | `0ad887390` |
| GERUEST-1 bis GERUEST-3 | `1780e4b0a` |
| KIT-N1 | `26cbbac3e` |
| TYPEN-1, TYPEN-2 | `01813f234`, `b10edfa63` |
| KERN-1 bis KERN-3 | `b64833644`; KERN-3 nicht auf einem Mac |
| GLIEDER-1, GLIEDER-2 | `300bab218` |
| GLIEDER-N1 | `c58a2588e` |
| V1, B1, B2 | `9c4ade255` |
| IMPORTEURE-1, 3 bis 6, NACHARBEIT-1 | `c4d295ffc` |
| IMPORTEURE-2 | `d0f6c1f47` |
| V4 | `b620a65c8` |
| FORMAT-1 | `f7e1724df` |
| TERMINAL-1 bis TERMINAL-5 | `3f5019993` |
| KERN-N1, KERN-N2 | `a7224967b` |
| NACHARBEIT-2, NACHARBEIT-3 | `931bd6965` |
