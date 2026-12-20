/**
 * Was ein Ziel zeigt (workflows/31, S4, S5): der gemerkte Name, was auf der Platte liegt, was Minimap
 * schreiben würde, der Zustand, die Prüfung und der Stand, gegen den Schreiben rechnet. Liest nur.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../../shared/brands'
import type { Language } from '../../../shared/i18n'
import { lineDiff } from '../../../shared/util/line-diff'
import {
  checkSkill,
  SKILL_TARGETS,
  skillInstallState,
  workflowSkill,
  type SkillCheck,
  type SkillFile,
  type SkillFileChange,
  type SkillInstallState,
  type SkillRemovable,
  type SkillTarget,
  type SkillTargetStatus,
  type WorkflowSkill
} from '../../../shared/workflows/skill'
import type { EnvironmentFiles } from '../../ports/environment-files'
import { readSkillFolder, scanSkills, type DiskFile, type DiskRead, type ReadFiles } from './read'

/** Welche Fassung in welcher Sprache; die Sprache wählt der Dialog (S10). */
export interface SkillRequest {
  id: string
  version: string
  language: Language
}

export interface TargetView {
  target: SkillTarget
  folder: string
  derived: string
  read: DiskRead
  /** Was unter dem abgeleiteten Namen liegt, wenn er vom gemerkten abweicht. */
  renameRead: DiskRead | undefined
  skill: WorkflowSkill
  renamed: WorkflowSkill | undefined
  status: SkillInstallState
  check: SkillCheck
  token: string
  removeToken: string
}

/** Die Standards des Projekts, auf die ein Skill verweist, wenn es sie gibt (S8). */
const STANDARDS = ['AGENTS.md', 'GLOSSARY.md']

type Owners = Record<SkillTarget, Map<string, string | undefined>>

const ownedBy = (map: Map<string, string | undefined>, id: string) =>
  [...map].flatMap(([name, owner]) => (owner === id ? [name] : [])).sort()

/** Der Name, an den die ID gebunden ist (S5): ein Ordner mit ihrem Marker, im Ziel selbst zuerst, sonst abgeleitet. */
function remembered(owners: Owners, target: SkillTarget, id: string, derived: string): string {
  const pick = (names: string[]) => (names.includes(derived) ? derived : names[0])
  const other = SKILL_TARGETS.find((item) => item !== target) ?? target
  return pick(ownedBy(owners[target], id)) ?? pick(ownedBy(owners[other], id)) ?? derived
}

const snapshot = (read: DiskRead | undefined) =>
  read?.kind === 'folder' ? read.files.map((file) => [file.path, file.text]) : (read ?? null)

/** Was Schreiben an den Dateien änderte, je Datei mit Diff; gleiche Dateien fehlen. */
function changesOf(before: readonly DiskFile[], next: readonly SkillFile[]): SkillFileChange[] {
  const changes: SkillFileChange[] = []
  for (const file of next) {
    const old = before.find((item) => item.path === file.path)
    if (old?.text === file.text) continue
    changes.push({ path: file.path, change: old ? 'changed' : 'added', diff: lineDiff(old?.text ?? '', file.text) })
  }
  for (const old of before)
    if (!next.some((file) => file.path === old.path))
      changes.push({ path: old.path, change: 'removed', diff: lineDiff(old.text, '') })
  return changes
}

const diskFiles = (read: DiskRead | undefined) => (read?.kind === 'folder' ? read.files : [])

/** Der Stand fürs Entfernen: nur der Ordner, unabhängig von der Fassung. */
export const removeTokenOf = (
  files: Pick<EnvironmentFiles, 'hash'>,
  target: SkillTarget,
  folder: string,
  read: DiskRead
) => files.hash.sha256OfText(JSON.stringify(['remove', target, folder, snapshot(read)]))

interface Context {
  files: ReadFiles & Pick<EnvironmentFiles, 'hash'>
  environment: AbsolutePath
  request: SkillRequest
  definition: unknown
  owners: Owners
  standards: string[]
  derived: string
  lookup: { fileExists: (path: string) => boolean; skillExists: (name: string) => boolean }
}

function generate(context: Context, target: SkillTarget, name: string): WorkflowSkill | undefined {
  const skill = workflowSkill({
    definition: context.definition,
    language: context.request.language,
    target,
    name,
    standards: context.standards,
    calledSkill: (id) => ownedBy(context.owners.agents, id)[0] ?? ownedBy(context.owners.claude, id)[0]
  })
  return 'reason' in skill ? undefined : skill
}

async function targetView(context: Context, target: SkillTarget): Promise<TargetView | undefined> {
  const { files, environment, request, derived } = context
  const folder = remembered(context.owners, target, request.id, derived)
  const skill = generate(context, target, folder)
  const renamed = folder === derived ? undefined : generate(context, target, derived)
  if (!skill || (folder !== derived && !renamed)) return undefined
  const read = await readSkillFolder(files, environment, target, folder)
  const renameRead = renamed ? await readSkillFolder(files, environment, target, derived) : undefined
  const status = skillInstallState({
    workflowId: request.id,
    version: request.version,
    target,
    folder,
    derived,
    read,
    expected: skill.files
  })
  const check = checkSkill({ files: skill.files, target, folder, notes: skill.notes, lookup: context.lookup })
  const token = files.hash.sha256OfText(
    JSON.stringify([
      'write',
      target,
      folder,
      snapshot(read),
      derived,
      snapshot(renameRead),
      skill.files,
      renamed?.files ?? null
    ])
  )
  const removeToken = removeTokenOf(files, target, folder, read)
  return { target, folder, derived, read, renameRead, skill, renamed, status, check, token, removeToken }
}

async function existingFiles(files: ReadFiles, environment: AbsolutePath, paths: readonly string[]) {
  const found = new Set<string>()
  for (const path of new Set(paths)) {
    const entry = childEntry(ROOT_ENTRY, ...path.split('/'))
    if (entry && (await files.kind(environment, entry, { follow: false })) === 'file') found.add(path)
  }
  return found
}

/** Je Ziel, was es zeigt; `undefined`, wenn aus der Definition kein Skill entsteht. */
export async function targetViews(
  files: ReadFiles & Pick<EnvironmentFiles, 'hash'>,
  environment: AbsolutePath,
  request: SkillRequest,
  definition: unknown
): Promise<TargetView[] | undefined> {
  const owners: Owners = {
    claude: await scanSkills(files, environment, 'claude'),
    agents: await scanSkills(files, environment, 'agents')
  }
  const standards = [...(await existingFiles(files, environment, STANDARDS))]
  const base = workflowSkill({ definition, language: request.language, target: 'agents', standards })
  if ('reason' in base) return undefined
  const notePaths = base.notes.flatMap((note) => (note.kind === 'file' ? [note.path] : []))
  const present = await existingFiles(files, environment, notePaths)
  const lookup = {
    fileExists: (path: string) => present.has(path),
    skillExists: (name: string) => SKILL_TARGETS.some((target) => owners[target].has(name))
  }
  const context: Context = { files, environment, request, definition, owners, standards, derived: base.name, lookup }
  const views: TargetView[] = []
  for (const target of SKILL_TARGETS) {
    const view = await targetView(context, target)
    if (!view) return undefined
    views.push(view)
  }
  return views
}

/** Die eigenen Ordner einer Workflow-ID je Ziel, für das Entfernen ohne gültige Fassung. */
export async function removableFolders(
  files: ReadFiles & Pick<EnvironmentFiles, 'hash'>,
  environment: AbsolutePath,
  id: string
): Promise<SkillRemovable[]> {
  const removable: SkillRemovable[] = []
  for (const target of SKILL_TARGETS) {
    for (const folder of ownedBy(await scanSkills(files, environment, target), id)) {
      const read = await readSkillFolder(files, environment, target, folder)
      const removes = diskFiles(read).map((file) => file.path)
      removable.push({ target, folder, removeToken: removeTokenOf(files, target, folder, read), removes })
    }
  }
  return removable
}

/** Der Stand eines Ziels für den Dialog. */
export function targetStatus(view: TargetView): SkillTargetStatus {
  const owned = view.status.state !== 'foreign'
  return {
    target: view.target,
    folder: view.folder,
    status: view.status,
    token: view.token,
    removeToken: view.removeToken,
    changes: owned && view.status.state !== 'current' ? changesOf(diskFiles(view.read), view.skill.files) : [],
    removes: owned ? diskFiles(view.read).map((file) => file.path) : [],
    rename:
      owned && view.renamed && view.status.state !== 'missing'
        ? { folder: view.derived, changes: changesOf(diskFiles(view.read), view.renamed.files) }
        : null,
    errors: view.check.errors,
    hints: view.check.hints
  }
}
