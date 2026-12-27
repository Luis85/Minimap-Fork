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

/** Der abgelehnte Eintrag dient nur der Diagnose beim Scan. Die öffentliche Antwort nennt nur den Grund. */
type Location =
  | { entry: EntryPath; folder: boolean }
  | { reason: Refused['reason'] | 'duplicate-id' | 'invalid-fields'; rejected?: EntryPath }

/** Ein Journal allein belegt keine Adresse. Die Profilformen schließen einander dagegen aus (E48). */
export async function locateProfile(
  files: Pick<EnvironmentFiles, 'kind'>,
  root: AbsolutePath,
  id: string
): Promise<Location> {
  const flat = agentProfileFile(id)
  const own = childEntry(agentProfileDir, id)
  if (!flat || !own || !v.is(profileIdSchema, id)) return { reason: 'invalid-fields' }
  const old = await filePresent(files, root, flat)
  if (typeof old !== 'boolean') return { reason: old.reason, rejected: flat }
  const folder = await files.kind(root, own, { follow: false })
  if (folder === 'link') return { reason: 'outside', rejected: own }
  if (typeof folder !== 'string' && folder.reason !== 'missing') return { reason: folder.reason, rejected: own }
  if (folder === 'folder') {
    const entry = childEntry(own, 'profile.md')
    const present = await filePresent(files, root, entry)
    if (typeof present !== 'boolean') return { reason: present.reason, rejected: entry }
    if (present) return old ? { reason: 'duplicate-id' } : { entry, folder: true }
  }
  return old ? { entry: flat, folder: false } : { reason: 'missing' }
}

async function filePresent(
  files: Pick<EnvironmentFiles, 'kind'>,
  root: AbsolutePath,
  entry: EntryPath
): Promise<boolean | Refused> {
  const kind = await files.kind(root, entry, { follow: false })
  if (typeof kind !== 'string') return kind.reason === 'missing' ? false : kind
  return kind === 'file' ? true : { reason: kind === 'link' ? 'outside' : 'not-a-file' }
}

/** Das Profil `id`; seine Rolle geht in Aufträge, darum liegt Minimaps Datenordner für jeden außerhalb (agenten-zugriff/65). */
export async function readAgentProfile(
  given: ProfileFiles,
  root: AbsolutePath,
  id: string
): Promise<ProfileOpenResult> {
  const files = agentView(given)
  if (!v.is(profileIdSchema, id)) return { reason: 'invalid-fields' }
  const folder = await profileFolder(files, root, false)
  if (folder) return folder
  const location = await locateProfile(files, root, id)
  if ('reason' in location) return { reason: location.reason === 'duplicate-id' ? 'invalid-fields' : location.reason }
  const read = await files.readText(root, location.entry, limits)
  if ('reason' in read) return read
  const profile = profileWithId(read.text, id)
  if (location.folder)
    return { ok: true, version: read.version, folder: true, ...(profile?.schemaVersion === 2 ? { profile } : {}) }
  return { ok: true, version: read.version, ...(profile ? { profile } : {}) }
}
