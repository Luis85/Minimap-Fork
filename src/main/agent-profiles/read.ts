/**
 * Öffnet ein Agentenprofil aus `.minimap/agents` (erweiterungen/08: zum Kern). Workflows prüfen damit, ob ein Agent
 * bekannt ist; die Inbox öffnet so ein Profil zum Bearbeiten (Kanal `inbox.open-profile`). Ohne Links: Ein verlinkter
 * Ordner oder eine verlinkte Datei gilt als außerhalb.
 */
import * as v from 'valibot'
import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import {
  agentProfileDir,
  agentProfileFile,
  profileMetadataDir,
  type ProfileOpenResult
} from '../../shared/agent-profiles/files'
import { profileIdSchema, type AgentProfile } from '../../shared/agent-profiles/model'
import { readProfile } from '../../shared/agent-profiles/read'
import { agentView } from '../ports/data-folder'
import type { EnvironmentFiles, Refused } from '../ports/environment-files'

type ProfileFiles = Pick<EnvironmentFiles, 'kind' | 'makeFolder' | 'readText' | 'dataFolder' | 'guarded'>
const limits = { maxBytes: 65_536 }

/** Prüft `.minimap` und `.minimap/agents`; mit `create` legt es fehlende Ordner an. */
export async function profileFolder(
  files: ProfileFiles,
  root: AbsolutePath,
  create: boolean
): Promise<Refused | undefined> {
  for (const entry of [profileMetadataDir, agentProfileDir]) {
    const refused = await ensureProfileFolder(files, root, entry, create)
    if (refused) return refused
  }
}

async function ensureProfileFolder(
  files: ProfileFiles,
  root: AbsolutePath,
  entry: EntryPath,
  create: boolean
): Promise<Refused | undefined> {
  const kind = await files.kind(root, entry, { follow: false })
  if (kind === 'folder') return
  if (typeof kind === 'string') return { reason: kind === 'link' ? 'outside' : 'not-a-file' }
  if (!create || kind.reason !== 'missing') return kind
  const made = await files.makeFolder(root, entry)
  if (typeof made !== 'string') return made
  if (made === 'exists' && (await files.kind(root, entry, { follow: false })) !== 'folder') return { reason: 'outside' }
}

/** Das Profil im Text, wenn es gültig ist und die ID `id` trägt. */
export function profileWithId(text: string, id: string): AgentProfile | undefined {
  const profile = readProfile(text)
  return 'reason' in profile || profile.id !== id ? undefined : profile
}

/** Der Ordner eines Journals allein belegt keine Adresse. Ein Ordnerprofil dagegen gehört dem Projekt,
 * auch wenn es fehlerhaft ist. Es darf nicht neben einer alten Rolle oder als mitgelieferter Agent laufen. */
async function hasFolderProfile(files: ProfileFiles, root: AbsolutePath, id: string) {
  const own = childEntry(agentProfileDir, id)
  if (!own) return false
  const kind = await files.kind(root, own, { follow: false })
  if (typeof kind !== 'string') return kind.reason !== 'missing'
  if (kind !== 'folder') return kind === 'link'
  const profile = await files.kind(root, childEntry(own, 'profile.md'), { follow: false })
  return typeof profile === 'string' || profile.reason !== 'missing'
}

/** Das Profil `id`; seine Rolle geht in Aufträge, darum liegt Minimaps Datenordner für jeden außerhalb (agenten-zugriff/65). */
export async function readAgentProfile(
  given: ProfileFiles,
  root: AbsolutePath,
  id: string
): Promise<ProfileOpenResult> {
  const files = agentView(given)
  const entry = v.is(profileIdSchema, id) ? agentProfileFile(id) : undefined
  if (!entry) return { reason: 'invalid-fields' }
  const folder = await profileFolder(files, root, false)
  if (folder) return folder
  if (await hasFolderProfile(files, root, id)) return { reason: 'invalid-fields' }
  const kind = await files.kind(root, entry, { follow: false })
  if (typeof kind !== 'string') return kind
  if (kind !== 'file') return { reason: kind === 'link' ? 'outside' : 'not-a-file' }

  const read = await files.readText(root, entry, limits)
  if ('reason' in read) return read
  const profile = profileWithId(read.text, id)
  return { ok: true, version: read.version, ...(profile ? { profile } : {}) }
}
