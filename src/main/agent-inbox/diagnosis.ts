import type { AbsolutePath } from '../../shared/brands'
import type { DiagnosisAction, DiagnosisResult, DiagnosisSummary } from '../../shared/agent-inbox/diagnosis'
import type { InboxJournal } from '../ports/inbox-journal'
import type { JournalKind } from '../ports/inbox-host'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { InboxCoordinator } from './coordinator'
import type { InboxAccess } from './access'
import type { InboxRoot } from './inbox-root'
import type { InboxDelivery } from './delivery-service'
import type { InboxSnapshot } from '../../shared/agent-inbox/model'
import type { DeliverySnapshot } from '../../shared/agent-inbox/delivery'
import { createInboxScanner, type InboxScan } from './scan'
import { DeliveryJournal } from './delivery-journal'
import { readClaims } from './claim-ledger'
import { restorePublications } from './publication'
import { previousCheckpoint } from './checkpoint'

interface Parts {
  coordinator: InboxCoordinator
  files: EnvironmentFiles
  delivery: Pick<InboxDelivery, 'read'>
  access: Pick<InboxAccess, 'review'>
  model: { current: (root: AbsolutePath) => InboxSnapshot | undefined }
  search: { rebuild: (snapshot: InboxSnapshot) => Promise<void> }
  live?: () => boolean
}

function valid(kind: JournalKind, root: InboxRoot, lines: string[]) {
  const file: InboxJournal = { lines, append: async () => ({ reason: 'unavailable' }), close: async () => undefined }
  switch (kind) {
    case 'delivery':
      return new DeliveryJournal(file, () => undefined).recover()
    case 'publication':
      return !('reason' in restorePublications(file))
    case 'claims':
      return !('reason' in readClaims(file, root))
    case 'checkpoint':
      return !('reason' in previousCheckpoint(file, root))
  }
}

async function journals(coordinator: InboxCoordinator, root: InboxRoot) {
  const records = { delivery: 0, publication: 0, claims: 0, checkpoint: 0 }
  let journal: DiagnosisSummary['journal'] = 'healthy'
  for (const kind of ['delivery', 'publication', 'claims', 'checkpoint'] as const) {
    const read = await coordinator.inspectJournal?.(kind, root.root)
    if (!read || 'reason' in read) {
      if (journal !== 'damaged') journal = read?.reason ?? 'unavailable'
      continue
    }
    records[kind] = read.value.length
    if (!valid(kind, root, read.value)) journal = 'damaged'
  }
  return { journal, records }
}

// Eine Positivliste schützt den Export auch bei neuen Feldern im Journal.
// Weder Rohdaten noch lokale Pfade, Namen, IDs oder Fehlertexte verlassen die Diagnose.
function counts(inventory: InboxScan, delivery: DeliverySnapshot) {
  const profiles = new Set(inventory.profiles.map((agent) => agent.id))
  const messages = new Map(inventory.threads.flatMap((t) => t.messages.map((m) => [m.id, t.id] as const)))
  const orphaned = delivery.deliveries.filter(
    (item) =>
      !['completed', 'canceled'].includes(item.status) &&
      (!profiles.has(item.recipient) || messages.get(item.messageId) !== item.threadId)
  )
  return {
    provider: delivery.authStatus,
    threads: inventory.threads.length,
    agents: profiles.size,
    messages: messages.size,
    invalid: inventory.diagnostics.length,
    orphaned: orphaned.length,
    failed: delivery.deliveries.filter((d) => d.status === 'failed').length,
    uncertain: delivery.deliveries.filter((d) => d.status === 'uncertain').length
  }
}
async function recover(
  parts: Parts,
  action: DiagnosisAction,
  root: InboxRoot,
  scan: InboxScan,
  healthy: boolean
): Promise<DiagnosisSummary['operation']> {
  if (action === 'export' || action === 'check') return action
  if (parts.live && !parts.live()) return 'blocked'
  if (action === 'rebuild') {
    const snapshot = parts.model.current(root.root)
    if (!snapshot) return 'blocked'
    await parts.search.rebuild(snapshot)
    return action
  }
  if (!healthy || !scan.complete) return 'blocked'
  // Nur der Abgleichpunkt wird aktualisiert. Keine Anmeldung am Zusteller und kein erneuter Start.
  const result = await parts.coordinator.scan(root.context, scan, root.checkout)
  return 'reason' in result ? 'blocked' : action
}

export async function diagnoseInbox(
  context: AbsolutePath,
  action: DiagnosisAction,
  parts: Parts
): Promise<DiagnosisResult> {
  const resolved = await parts.coordinator.resolve(context)
  if ('reason' in resolved) return { reason: 'unavailable' }
  const root = resolved.value
  const [scan, delivery, access, report] = await Promise.all([
    createInboxScanner(parts.files, root.root)(),
    parts.delivery.read(root.root),
    parts.access.review(context, parts.live ?? (() => true)),
    journals(parts.coordinator, root)
  ])
  if (!scan.complete || 'reason' in access) return { reason: 'unavailable' }
  const journal = report.journal === 'healthy' && !delivery.journalAvailable ? 'unavailable' : report.journal
  const operation = await recover(parts, action, root, scan, journal === 'healthy')
  if (parts.live && !parts.live()) return { reason: 'unavailable' }
  return {
    value: {
      operation,
      ...counts(scan, delivery),
      journal,
      records: report.records,
      connections: access.value.grants.filter((g) => g.state === 'approved').length,
      pending: access.value.grants.filter((g) => g.state === 'pending').length
    }
  }
}
