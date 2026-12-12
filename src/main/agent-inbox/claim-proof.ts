import type { InboxClaimRow, Offer } from './claim-ledger'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { InboxThreadWriter } from './thread-writer'
import type { OpenInboxJournal } from '../ports/inbox-journal'
import type { InboxRoot } from './inbox-root'
import { restorePublications, terminalPublication } from './publication'
import { childEntry, ROOT_ENTRY } from '../../shared/brands'
import { readMessage } from './markdown'

// Direkte Dateien können den Autor behaupten. Nur der lokale Publikationsbeleg
// verknüpft die unveränderten Ergebnisbytes mit dem konkreten Anspruch.
export function claimProof(files: EnvironmentFiles, writer: InboxThreadWriter, publications: OpenInboxJournal) {
  async function message(root: InboxRoot, source: Pick<Offer, 'threadId' | 'messageId' | 'fingerprint'>) {
    const { threadId, messageId, fingerprint } = source
    if (!(await writer.sourceMatches(root.root, threadId, messageId, fingerprint))) return
    const folder = childEntry(childEntry(childEntry(ROOT_ENTRY, '.minimap'), 'chats'), threadId)
    if (!folder) return
    const path = childEntry(folder, messageId + '.md')
    if (!path) return
    const read = await files.readText(root.root, path, { maxBytes: 65536 })
    if ('reason' in read || read.version !== fingerprint) return
    const parsed = readMessage(read.text)
    if ('reason' in parsed || parsed.schemaVersion !== 2 || parsed.id !== messageId || parsed.threadId !== threadId)
      return
    return parsed
  }
  async function source(root: InboxRoot, row: Offer & { resumeOf?: string | undefined }) {
    const item = await message(root, row)
    if (!item || !item.to.includes(row.recipient)) return false
    return row.resumeOf
      ? item.replyTo === row.resumeOf && item.kind === 'response' && !item.expectsResponse
      : item.expectsResponse
  }
  async function reply(root: InboxRoot, row: InboxClaimRow) {
    if (!row.claimId) return
    const log = await publications(root.root)
    if ('reason' in log) return
    try {
      const receipt = terminalPublication(log, files.hash.sha256OfText, root.id, row.claimId)
      if (!receipt || receipt.threadId !== row.threadId) return
      const reply = await message(root, receipt)
      if (reply?.from === row.recipient && reply.replyTo === row.messageId)
        return { ...reply, fingerprint: receipt.fingerprint }
    } finally {
      await log.close()
    }
  }
  async function order(root: InboxRoot, row: InboxClaimRow) {
    const item = await message(root, row)
    if (
      !item?.continuation ||
      item.continuation === 'none' ||
      !item.expectsResponse ||
      !['assignment', 'handoff'].includes(item.kind)
    )
      return
    const log = await publications(root.root)
    if ('reason' in log) return
    try {
      const ledger = restorePublications(log)
      if ('reason' in ledger) return
      for (const entry of ledger.records.values()) {
        if (
          entry.published &&
          entry.row.messageId === row.messageId &&
          entry.row.threadId === row.threadId &&
          entry.row.fingerprint === row.fingerprint
        )
          return item
      }
    } finally {
      await log.close()
    }
  }
  async function result(root: InboxRoot, row: InboxClaimRow) {
    return (await reply(root, row))?.id
  }
  return { source, result, reply, order, hash: files.hash.sha256OfText }
}
