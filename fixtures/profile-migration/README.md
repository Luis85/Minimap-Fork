# Beispielprofile für den Umzug

Drei erfundene Nutzerdatenordner (`userData`) älterer Fassungen für die Umzugsprobe (release/09, `tests/unit/main/app/profile-migration.platform.test.ts`). Kein Inhalt stammt aus einem echten Profil.

| Ordner | Stand | Wie entstanden |
| --- | --- | --- |
| `beta-9` | Tag `v0.1.0-beta.9` | Geschrieben mit dem Code dieses Tags |
| `main-90a4` | Commit `90a470280c`, vor dem Umbau | `beta-9`, vom Zusammenbau dieses Stands umgezogen, dann mit dessen Code ergänzt |
| `main-efcb` | Commit `efcb07e068`, unmittelbar vor remote-control/375 | `main-90a4`, durch den Zusammenbau dieses Stands gelaufen, dann die Chats mit dessen Code ergänzt |

Je Ausgangsform:

- `profil/`: die Dateien, wie sie auf der Platte lagen.
- `gelesen.json`: was die Fassung selbst aus ihnen las, je Bestand und Eintrag. Damit vergleicht der Test, nicht mit einer Annahme.

Jeder Bestand hat, wo es je Eintrag geht, mindestens zwei Einträge. Ungewöhnlich ist überall derselbe Ordner „Projekt Übersicht“ (Leerzeichen und Umlaut). Felder, die keine Fassung kennt, stehen in `settings.json`, `workflow.json`, `setting-values.json`, im Register der Sessions und im Index der Whiteboards. In `native-sessions.json` steht keines: Das Schema dort ist streng, und keine Fassung schriebe so etwas.

## Platzhalter

Ordner heißen auf jedem System anders. `{{ordner:…}}` ist der volle Pfad, `{{schluessel:…}}` der Pfad als Schlüssel (unter Windows klein und mit `/`), `{{pruefwert:…}}` sein SHA-256, `{{kurzwert:…}}` der Anfang des SHA-256 des Schlüssels. In Dateinamen steht dafür `pruefwert-a`, `kurzwert-b` und so weiter (`a` ist „Projekt Übersicht“, `b` ist „werkzeug“). `*.sqlite.json` ist eine Datenbank als JSON. Sitzungsvorlagen (`*.md`) haben eigene `{{…}}`; darin ersetzt der Test nichts.

## Herkunft

Pfade ab `src/main/` des jeweiligen Stands. „Schreiber“ heißt: Die Datei entstand durch seinen Aufruf. „Schema“ heißt: Der Inhalt ist nach dem Schema gebaut, über `createAppData` geschrieben und vom Leser derselben Fassung angenommen.

### `beta-9`

| Datei | Herkunft |
| --- | --- |
| `settings.json` | Schema `src/shared/settings.ts` (`readSettings`) |
| `environments.json`, `recent-items.json` | Schema `environment/recent-environments.ts`; Schreiber `environment/recent-items.ts` |
| `native-sessions.json`, `native-automations.json` | Schreiber `sessions/native-store.ts`, `sessions/automation-store.ts` |
| `started-from.json`, `new-session.json` | Schreiber `sessions/started-from.ts`, `sessions/new-session-choices.ts` |
| `automatic-sessions.json`, `direct-aliases.json` | Schema `sessions/automatic-sessions.ts`, `app/direct-aliases.ts` |
| `provider-settings.json`, `provider-policy.json` | Schema `providers/preferences.ts`, `providers/policy.ts` |
| `markdown-drafts.json` | Schreiber `explorer/markdown-drafts.ts` |
| `markdown-history/`, `review-completions.json` | Schema `explorer/markdown-history.ts`, `explorer/review-notes.ts` |
| `window-state.json`, `layouts.json`, `browser-tabs.json` | Schema `windows/window-state-store.ts`, `windows/layout-store.ts`, `src/shared/browser.ts` |
| `workspace-library.json`, `workflow.json` | Schreiber `windows/workspace-library.ts`, `workflow/config-store.ts` |
| `worktrees.json`, `worktree-setup.json` | Schema `git/worktree-memory.ts`, `git/setup-approval.ts` |
| `autopilot.json`, `autopilot-runs.json` | Schreiber `autopilot/autopilot-store.ts`, `autopilot/runs-store.ts` |
| `workflow-runs.json`, `workflow-policy.json` | Schreiber `workflows/runs/`, `workflows/policy/ledger.ts` |
| `workflow-triggers.json`, `workflow-workspaces.json` | Schema `workflows/triggers/storage.ts`, `workflows/git/workspaces.ts` |
| `studio.json`, `studio-handoffs.json`, `studio-tool.json` | Schreiber `studio/assignments.ts`, `studio/handoff-journal.ts`; Schema `studio/tool.ts` |
| `inbox-*.json`, `inbox-roots/` | Schema `agent-inbox/` und `src/shared/agent-inbox/`, `adapters/app-data/inbox-host.ts` |
| `agent-inbox/*.jsonl` | Schreiber `agent-inbox/delivery-journal.ts` |
| `templates/`, `setup-templates/` | Ordner aus `src/shared/workflow/templates.ts` und `src/shared/setup/templates.ts` |

### `main-90a4`, zusätzlich

| Datei | Herkunft |
| --- | --- |
| `session-register.json` | Umzug `adapters/app-data/session-links.ts`, dann Schreiber `sessions/session-register.ts` |
| `setting-values.json`, `folder-settings.json`, `settings-before-*.json` | Umzug `settings/moves.ts`, ergänzt nach `src/shared/setting-definitions/core.ts` |
| `secrets.json` | Schema `adapters/app-data/secret-store.ts`; „verschlüsselt“ ist der Text umgedreht |
| `accounts.json`, `cli-calls.json`, `prompts.json`, `prices.json` | Schema `src/shared/accounts/register.ts`, `src/shared/cli-calls/`, `src/shared/prompts/prompt-file.ts`, `src/shared/costs/price-file.ts` |
| `native-sessions.json`, `native-owner-options.json` | Schreiber `adapters/app-data/native-history.ts` |
| `agent-sessions.json`, `cost-book-*.json`, `machine-label.json` | Schreiber `adapters/app-data/automatic-sessions.ts`, `adapters/app-data/cost-profile.ts` |
| `layouts.json`, `right-sidebar.json` | Schreiber `adapters/app-data/window-profile.ts`, `right-sidebar-store.ts` |
| `autopilot-decisions.json`, `autopilot-questions.json`, `autopilot-run-counts.json` | Schreiber `adapters/app-data/decision-store.ts`, `question-store.ts`, `run-counts.ts` |
| `workflow-runs.json`, `workflow-triggers.json`, `workflow-policy.json`, `workflow-proposals.json` | Schema `ports/workflow-profile.ts` |
| `interactions.json`, `interaction-settings.json` | Schreiber `adapters/app-data/interaction-store.ts`, `interaction-profile.ts` |
| `workflow-assignments.json`, `workflow-review-notes.json`, `review-*.json`, `point-evidence.json`, `independent-reviews.json` | Schreiber `adapters/app-data/review-profile.ts`; `review-chat-links.json` nach Schema `ports/review-profile.ts` |
| `extension-*.json`, `extension-data/` | Schreiber `adapters/app-data/extension-profile.ts` |
| `whiteboards-personal.json`, `whiteboard-views.json`, `whiteboards/` | Schema `ipc/plugins/canvas/library/index-file.ts`, `views.ts` |
| `session-server-files.json`, `interaction-sessions.json` | Schema wie in `adapters/app-data/folder-rules.ts` (`key`, `cwd`) |
| `agent-api/` | Schreiber `adapters/app-data/device-file.ts`, `client-token-file.ts`, `adapters/grant-journal/` |
| `work-contexts.sqlite.json` | Schreiber `adapters/sqlite/work-contexts.ts`, danach als JSON abgelegt |
| `mcp-endpoint/token`, `minimap-agents/journal-key`, `inbox-stop-*.json` | Form aus `app/mcp-endpoint-parts.ts` und `app/host-parts.ts`; Schreiber `adapters/app-data/inbox-profile.ts` |

### `main-efcb`, zusätzlich

Alle Chats stehen noch zusammen in `native-sessions.json`. Geschrieben hat sie `adapters/app-data/native-history.ts` dieses Stands, samt `native-owner-options.json` und `native-allowed-by.json`: einer mit „Alles erlauben“ von einem Gerät, eine Idee, ein Zweig, dazu gemessene Belegung (`contextUsage` mit `current`).

- `native-sessions-tail.json` passt zur großen Datei: Darin stehen eine neue Runde mit Entwurf, ein neuer Titel und ein ganzer Chat, die es sonst nirgends gibt. Sein `base` ist der Prüfwert, den die ältere Fassung schrieb; unter Windows rechnet `layOut` ihn neu, weil die Ordner darin anders heißen.
- `ende-passt-nicht/` hat statt dessen ein Ende, auf das schon eine vollständige Sicherung folgte, und in `gelesen.json`, welche Chats die Fassung damit las.
