import { taskEffect } from './effects'
import type { EngineCommand } from './engine'
import { gitAction } from './git'
import type { WorkflowDefinition, WorkflowNode } from './model'
import type { WorkflowRun } from './journal'
import { serviceAction } from './service'

/** Nur ausführende Schritte belegen ihre Kopie. Bestehende Sessions werden erst nach der Zielwahl geprüft. */
export function writesCheckout(definition: WorkflowDefinition, node: WorkflowNode, command: EngineCommand['kind']) {
  const action = serviceAction(node)
  if (action) return ['command', 'script', 'file', 'ticket'].includes(action.kind)
  const git = gitAction(node)
  if (git) return ['commit', 'merge', 'rebase'].includes(git.operation)
  if (node.kind !== 'prompt' || command !== 'execute') return false
  const effect = taskEffect(definition, node)
  return !('reason' in effect) && effect.target === 'new' && effect.level !== 'read-only'
}

/**
 * Skripte und Befehle eines bewusst gestarteten Laufs dürfen neben offenen Sessions laufen (Nachtrag zu ADR 0024): Wer
 * ihn startet, ob Mensch oder Agent, arbeitet meist selbst in diesem Ordner. Läufe aus Auslösern warten weiter.
 */
export function sharesCheckout({ unattended }: Pick<WorkflowRun, 'unattended'>, node: WorkflowNode) {
  const kind = serviceAction(node)?.kind
  return !unattended && (kind === 'command' || kind === 'script')
}
