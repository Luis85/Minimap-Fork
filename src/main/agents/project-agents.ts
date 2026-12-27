/** Projektagenten (E48, E154). Nur lesen: Keine Aktivierung, kein Journal und kein Zugriff auf Werkzeugcode. */
import * as v from 'valibot'
import { agentProfileDir, agentProfileFile, profileMetadataDir } from '../../shared/agent-profiles/files'
import { profileIdSchema } from '../../shared/agent-profiles/model'
import { profileIdOf, readProfileFile } from '../../shared/agent-profiles/read'
import { readBehavior, type ProjectAgent } from '../../shared/agents/model'
import { shippedAgent } from '../../shared/agents/shipped'
import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { MAX_AGENT_OVERVIEWS, type AgentOverview } from '../../shared/contract/minimap-agents'
import { compareText } from '../../shared/util/compare'
import { agentView } from '../ports/data-folder'
import type { EnvironmentFiles, FolderEntry } from '../ports/environment-files'

type Files = Pick<EnvironmentFiles, 'kind' | 'list' | 'readText' | 'dataFolder' | 'guarded'>
const direct = { follow: false }
const maxBytes = 65_536

/** Ein reiner Journalordner (insbesondere assistant) ist kein Projektprofil. */
async function hasProfile(files: Files, root: AbsolutePath, folder: EntryPath) {
  const kind = await files.kind(root, folder, direct)
  if (kind !== 'folder') return false
  const profile = await files.kind(root, childEntry(folder, 'profile.md'), direct)
  return typeof profile === 'string' || profile.reason !== 'missing'
}

async function text(files: Files, root: AbsolutePath, entry: EntryPath) {
  if ((await files.kind(root, entry, direct)) !== 'file') return
  const read = await files.readText(root, entry, { maxBytes })
  return 'text' in read ? read.text : undefined
}

async function behavior(files: Files, root: AbsolutePath, folder: EntryPath | undefined) {
  if (!folder) return readBehavior(shippedAgent.tree)
  const entry = childEntry(folder, 'tree.json')
  const kind = await files.kind(root, entry, direct)
  if (typeof kind !== 'string' && kind.reason === 'missing') return readBehavior(shippedAgent.tree)
  const parsed = v.safeParse(v.pipe(v.string(), v.parseJson()), await text(files, root, entry))
  return readBehavior(parsed.success ? parsed.output : undefined)
}

async function names(files: Files, root: AbsolutePath, folder: EntryPath, area: 'memory' | 'tools') {
  const entry = childEntry(folder, area)
  const kind = await files.kind(root, entry, direct)
  if (typeof kind !== 'string' && kind.reason === 'missing') return []
  if (kind !== 'folder') return
  const listed = await files.list(root, entry)
  if (!Array.isArray(listed)) return
  return listed
    .filter((item) => (area === 'memory' ? item.kind === 'file' && item.name.endsWith('.md') : item.kind === 'folder'))
    .map((item) => item.name)
    .sort(compareText)
}

async function readOne(files: Files, root: AbsolutePath, id: string, flat: boolean): Promise<ProjectAgent | undefined> {
  const own = childEntry(agentProfileDir, id)
  if (!own) return
  const folder = (await hasProfile(files, root, own)) ? own : undefined
  if (!flat && !folder) return
  if (flat && folder) return { id, name: id, project: 'duplicate', status: 'inactive' }
  const entry = folder ? childEntry(folder, 'profile.md') : agentProfileFile(id)
  const source = entry && (await text(files, root, entry))
  const profile = source && readProfileFile(id + '.md', source)
  if (!source || !profile || 'reason' in profile || (folder && profile.schemaVersion !== 2)) {
    return { id, name: id, project: 'profile-invalid', status: 'inactive' }
  }
  return definition(files, root, folder, id, profile.name, source)
}

async function definition(
  files: Files,
  root: AbsolutePath,
  folder: EntryPath | undefined,
  id: string,
  name: string,
  source: string
): Promise<ProjectAgent> {
  const tree = await behavior(files, root, folder)
  if ('reason' in tree) return { id, name, project: 'folder', status: 'behavior-invalid' }
  const tools = folder ? await names(files, root, folder, 'tools') : []
  const memory = folder ? await names(files, root, folder, 'memory') : []
  if (!tools || !memory) return { id, name, project: 'profile-invalid', status: 'inactive' }
  return {
    id,
    name,
    project: folder ? 'folder' : 'file',
    status: 'inactive',
    definition: { id, name, origin: 'project', tree, profile: source, tools, memory }
  }
}

function candidates(entries: FolderEntry[]) {
  const ids = new Map<string, boolean>()
  for (const { name, kind } of entries) {
    const id = profileIdOf(name)
    if (id) ids.set(id, true)
    else if (kind === 'folder' && v.is(profileIdSchema, name) && !ids.has(name)) ids.set(name, false)
  }
  return [...ids].sort(([a], [b]) => compareText(a, b))
}

export async function projectAgents(given: Files, root: AbsolutePath): Promise<ProjectAgent[]> {
  const files = agentView(given)
  for (const dir of [profileMetadataDir, agentProfileDir])
    if ((await files.kind(root, dir, direct)) !== 'folder') return []
  const entries = await files.list(root, agentProfileDir)
  if (!Array.isArray(entries)) return []
  const result: ProjectAgent[] = []
  for (const [id, flat] of candidates(entries)) {
    const row = await readOne(files, root, id, flat)
    if (row) result.push(row)
    if (result.length >= MAX_AGENT_OVERVIEWS) break
  }
  return result
}

/** Kein Profilinhalt gelangt ins Fenster. Projektagenten ohne Aktivierung haben keine laufende Instanz. */
export async function withProjectAgents(
  files: Files,
  root: AbsolutePath,
  active: AgentOverview[]
): Promise<AgentOverview[]> {
  const rows = [...active]
  const known = new Set(active.map((agent) => agent.id))
  for (const { id, name, status, project } of await projectAgents(files, root)) {
    if (rows.length >= MAX_AGENT_OVERVIEWS) break
    if (!known.has(id)) rows.push({ id, name, status, project, brain: false })
  }
  return rows
}
