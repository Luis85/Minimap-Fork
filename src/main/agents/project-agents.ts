/** Projektagenten (E48, E154). Nur lesen: Keine Aktivierung, kein Journal und kein Zugriff auf Werkzeugcode. */
import * as v from 'valibot'
import { profileAgentId } from '../../shared/agent-api/caller-tokens'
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
import { requestedLevel, revisionOf } from './activation'
import type { AgentRuntimeParts } from './runtime-parts'

type Files = Pick<EnvironmentFiles, 'kind' | 'list' | 'readText' | 'dataFolder' | 'guarded'>
const direct = { follow: false }
const maxBytes = 65_536

async function profileState(files: Files, root: AbsolutePath, entry: EntryPath) {
  const kind = await files.kind(root, entry, direct)
  if (typeof kind !== 'string' && kind.reason === 'missing') return 'missing'
  return kind === 'file' ? 'present' : 'invalid'
}

/** Ein reiner Journalordner belegt keine Adresse. Verweise sperren wie beim Öffnen beide Formen. */
async function folderState(files: Files, root: AbsolutePath, folder: EntryPath) {
  const kind = await files.kind(root, folder, direct)
  if (kind === 'folder') return profileState(files, root, childEntry(folder, 'profile.md'))
  if (kind === 'link' || (typeof kind !== 'string' && kind.reason !== 'missing')) return 'invalid'
  return 'missing'
}

async function text(files: Files, root: AbsolutePath, entry: EntryPath) {
  if ((await files.kind(root, entry, direct)) !== 'file') return
  const read = await files.readText(root, entry, { maxBytes })
  return 'text' in read ? read.text : undefined
}

async function behavior(files: Files, root: AbsolutePath, folder: EntryPath | undefined) {
  if (!folder) return { tree: readBehavior(shippedAgent.tree) }
  const entry = childEntry(folder, 'tree.json')
  const kind = await files.kind(root, entry, direct)
  if (typeof kind !== 'string' && kind.reason === 'missing') return { tree: readBehavior(shippedAgent.tree) }
  const treeSource = await text(files, root, entry)
  const parsed = v.safeParse(v.pipe(v.string(), v.parseJson()), treeSource)
  return { tree: readBehavior(parsed.success ? parsed.output : undefined), treeSource }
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

async function readOne(files: Files, root: AbsolutePath, id: string): Promise<ProjectAgent | undefined> {
  const own = childEntry(agentProfileDir, id)
  const file = agentProfileFile(id)
  if (!own || !file) return
  const flat = await profileState(files, root, file)
  const nested = await folderState(files, root, own)
  if (flat === 'invalid' || nested === 'invalid')
    return { id, name: id, project: 'profile-invalid', status: 'inactive' }
  if (flat === 'missing' && nested === 'missing') return
  if (flat === 'present' && nested === 'present') return { id, name: id, project: 'duplicate', status: 'inactive' }
  const folder = nested === 'present' ? own : undefined
  const source = await text(files, root, folder ? childEntry(folder, 'profile.md') : file)
  const profile = source && readProfileFile(id + '.md', source)
  if (!source || !profile || 'reason' in profile || (folder && profile.schemaVersion !== 2)) {
    return { id, name: id, project: 'profile-invalid', status: 'inactive' }
  }
  // Externe Postfächer holen ihre Post selbst ab. Eine lokale Modellfreigabe gilt dafür nie.
  if (profile.provider === 'mailbox') return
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
  const { tree, treeSource } = await behavior(files, root, folder)
  if ('reason' in tree) return { id, name, project: 'folder', status: 'behavior-invalid' }
  const tools = folder ? await names(files, root, folder, 'tools') : []
  const memory = folder ? await names(files, root, folder, 'memory') : []
  if (!tools || !memory) return { id, name, project: 'profile-invalid', status: 'inactive' }
  return {
    id,
    name,
    project: folder ? 'folder' : 'file',
    status: 'inactive',
    definition: { id, name, origin: 'project', tree, treeSource, profile: source, tools, memory }
  }
}

function candidates(entries: FolderEntry[]) {
  const ids = new Set<string>()
  for (const { name, kind } of entries) {
    const id = profileIdOf(name)
    if (id) ids.add(id)
    else if ((kind === 'folder' || kind === 'link') && v.is(profileIdSchema, name)) ids.add(name)
  }
  return [...ids].sort(compareText)
}

async function projectFiles(given: Files, root: AbsolutePath) {
  const files = agentView(given)
  for (const dir of [profileMetadataDir, agentProfileDir])
    if ((await files.kind(root, dir, direct)) !== 'folder') return
  return files
}

/** Vor Anzeige und Freigabe denselben Stand frisch lesen. Keine Ersetzung defekter Profile durch den mitgelieferten Agenten. */
export async function readActivation(given: Files & Pick<EnvironmentFiles, 'hash'>, root: AbsolutePath, id: string) {
  if (!v.is(profileAgentId, id)) return
  const files = await projectFiles(given, root)
  if (!files) return
  const row = await readOne(files, root, id)
  if (!row || !('definition' in row)) return
  const { definition } = row
  return {
    definition,
    revision: revisionOf(given, definition),
    profile: definition.profile,
    requested: requestedLevel(definition.profile),
    tree: definition.treeSource ?? JSON.stringify(definition.tree),
    tools: definition.tools
  }
}

export async function projectAgents(given: Files, root: AbsolutePath): Promise<ProjectAgent[]> {
  const files = await projectFiles(given, root)
  if (!files) return []
  const entries = await files.list(root, agentProfileDir)
  if (!Array.isArray(entries)) return []
  const result: ProjectAgent[] = []
  for (const id of candidates(entries)) {
    const row = await readOne(files, root, id)
    if (row) result.push(row)
    if (result.length >= MAX_AGENT_OVERVIEWS) break
  }
  return result
}

/** Kein Profilinhalt gelangt ins Fenster. Projektagenten ohne Aktivierung haben keine laufende Instanz. */
export async function withProjectAgents(
  files: Files,
  root: AbsolutePath,
  active: AgentOverview[],
  statusOf?: AgentRuntimeParts['activationStatus']
): Promise<AgentOverview[]> {
  const rows = [...active]
  const known = new Set(active.map((agent) => agent.id))
  for (const row of await projectAgents(files, root)) {
    if (rows.length >= MAX_AGENT_OVERVIEWS) break
    const { id, name, status, project } = row
    if (known.has(id)) {
      const current = rows.find((item) => item.id === id)
      if (current) current.project = project
      continue
    }
    const activation = statusOf?.(root, id, 'definition' in row ? row.definition : undefined)
    rows.push({ id, name, status, project, brain: false, ...(activation && { activation }) })
  }
  return rows
}
