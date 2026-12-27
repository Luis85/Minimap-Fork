/**
 * Aus welcher Umgebung der Mensch einem Agenten schrieb (agents-actors-and-personas/71, E250): Ein Worktree
 * teilt sich die Chats mit seinem Hauptordner, der Agent handelt aber in der Umgebung des Fensters, in dem die Nachricht
 * entstand. Der Koordinator hält sie fest, bevor die Nachricht im Chat steht. Den Ordner nennt das Fenster im
 * Hauptprozess, nicht die Oberfläche.
 *
 * Eigenes Journal im Profil (`inbox-environment`), nicht die Datei der Nachricht: Die lesen andere Programme und Rechner,
 * ein Pfad dieses Rechners gehört nicht hinein. Und nicht der Abgleich (`checkpoint.ts`): Eine ältere Fassung hielte ihn
 * mit einem neuen Feld für beschädigt.
 */
import * as v from 'valibot'
import { inboxIdSchema } from '../../shared/agent-inbox/model'
import { INBOX_OWNER } from '../../shared/agent-inbox/questions'
import { SHIPPED_AGENT_ADDRESS, SHIPPED_AGENT_ID } from '../../shared/agent-profiles/shipped-agent'
import { absolutePathSchema, type AbsolutePath } from '../../shared/brands'
import { parsedJson } from '../../shared/workflow/repo-config'
import type { JournalRefusal, OpenInboxJournal } from '../ports/inbox-journal'
import { ownsProfile, scanProfiles } from './scan'
import type { PublicationRequest } from './publication'

const origin = v.picklist(['shipped', 'project'])
type Origin = v.InferOutput<typeof origin>
const entrySchema = v.object({
  version: v.literal(1),
  messageId: inboxIdSchema,
  environment: absolutePathSchema,
  assistantOrigin: v.optional(origin)
})

/** Post für die Laufzeit bleibt an den Ordner des Fensters gebunden, auch solange das Profil ruht. */
async function destination(
  files: Parameters<typeof scanProfiles>[0],
  root: AbsolutePath,
  { actor, to }: Pick<PublicationRequest, 'actor' | 'to'>
) {
  if (actor !== INBOX_OWNER) return false
  const { scan } = await scanProfiles(files, root, to)
  if (to.includes(SHIPPED_AGENT_ADDRESS)) {
    if (!scan.result.complete) return 'unavailable'
    return ownsProfile(scan.result, SHIPPED_AGENT_ID) ? 'project' : 'shipped'
  }
  if (!scan.result.complete) return true
  return to.some((address) => {
    const id = address.slice(6)
    return (
      address.startsWith('agent:') &&
      ownsProfile(scan.result, id) &&
      !scan.result.profiles.some((profile) => profile.id === id && profile.provider === 'mailbox')
    )
  })
}

export function messageEnvironments(open: OpenInboxJournal) {
  return {
    async remember(
      files: Parameters<typeof scanProfiles>[0],
      root: AbsolutePath,
      messageId: string,
      environment: AbsolutePath,
      command: PublicationRequest
    ): Promise<boolean> {
      const target = await destination(files, root, command)
      if (!target) return true
      if (target === 'unavailable') return false
      const assistantOrigin = target === true ? undefined : target
      const journal = await open(root)
      if ('reason' in journal) return false
      try {
        return 'ok' in (await journal.append(JSON.stringify({ version: 1, messageId, environment, assistantOrigin })))
      } finally {
        await journal.close()
      }
    },
    /** Je Nachricht ihre Umgebung. Eine Nachricht aus einer älteren Fassung oder von außen hat keine. */
    async read(
      root: AbsolutePath
    ): Promise<
      { value: ReadonlyMap<string, AbsolutePath>; assistantOrigins: ReadonlyMap<string, Origin> } | JournalRefusal
    > {
      const journal = await open(root)
      if ('reason' in journal) return journal
      const assistantOrigins = new Map<string, Origin>()
      const found = new Map<string, AbsolutePath>()
      for (const line of journal.lines) {
        const entry = v.safeParse(entrySchema, parsedJson(line))
        if (!entry.success) continue
        const { messageId, environment, assistantOrigin } = entry.output
        found.set(messageId, environment)
        if (assistantOrigin) assistantOrigins.set(messageId, assistantOrigin)
      }
      await journal.close()
      return { value: found, assistantOrigins }
    }
  }
}
