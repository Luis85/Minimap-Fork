# 85: Sechs Importe des App-Rahmens aus #369 wieder herausnehmen

**What to build:** Der App-Rahmen kommt ohne die sechs Importe in Bereiche aus, die mit dem Merge von #369 auf die Ausgangslisten kamen.

**Type:** task

**Blocked by:** 17

**Status:** needs-triage

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md)

## Anlass

#369 entstand ohne die Regel „Der Rahmen importiert keinen Bereich“ (17). Beim Merge in #384 (`088718e7d7`) trafen beide zum ersten Mal zusammen. Die Ausgangslisten sollen nur kürzer werden; für den Merge hat die Projektleitung von Remote Control die sechs Zeilen zugelassen.

| Liste | Import |
| --- | --- |
| `git-bar.txt` | `composables/use-project-kit.ts` → `shared/git/diff-lines.ts` |
| `ohne-bereich.txt` | `components/extensions/ExtensionTrustQuestion.vue` → `stores/window-reload.ts` |
| `ohne-bereich.txt` | `composables/use-extension-list.ts` → `stores/window-reload.ts` |
| `ohne-bereich.txt` | `stores/extension-trust.ts` → `stores/window-reload.ts` |
| `ohne-bereich.txt` | `composables/use-environment-followers.ts` → `stores/shown-files.ts` |
| `ohne-bereich.txt` | `components/setup/SetupProjectKitDiff.vue` → `components/mcp-server/McpProjectDiff.vue` |

Beim selben Merge zugeordnet, bitte mit prüfen: `composables/use-project-kit.ts` und `stores/project-kit.ts` als Rahmen, `shared/project-kit/` und `shared/agent-api/define-operation.ts` als neutral.

## Abnahmekriterien

- [ ] Die sechs Zeilen stehen auf keiner Ausgangsliste mehr, und keine andere ist dafür dazugekommen.
  - Prüfung: standard · Diff der Listen zeigt nur Streichungen, `npm run quality:static` ist grün · test
- [ ] Für `stores/window-reload.ts` und `stores/shown-files.ts` steht fest, ob sie zum Rahmen gehören, einen Bereich haben oder über die schmale API gehen.
  - Prüfung: review · Begründung je Datei im Kommentar · manual
- [ ] „Fenster neu laden“ fragt weiter nach ungespeicherten Zeichnungen, und die Aufnahme für einen Agenten kennt weiter alle gezeigten Dateien.
  - Prüfung: critical · vorhandene Unit-Tests unverändert grün · test

## Comments

- 27.12.2026, angelegt von der Umsetzung von Remote Control auf Wunsch der Projektleitung.
