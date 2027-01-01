import type { CloudAction } from '../../../shared/sessions/cloud'

/** Beim Wechsel der Aktion bleiben unsichtbare Felder im Dialog und gehen nie an die CLI. */
export function cloudTarget(
  kind: CloudAction['kind'],
  fields: { environment: string; branch: string; url: string; task: string }
): CloudAction {
  switch (kind) {
    case 'codex-start':
      return { kind, environment: fields.environment.trim(), branch: fields.branch.trim() }
    case 'claude-start':
      return { kind }
    case 'claude-attach':
      return { kind, url: fields.url.trim() }
    case 'codex-status':
    case 'codex-diff':
      return { kind, task: fields.task.trim() }
  }
}
