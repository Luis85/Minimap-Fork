import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import { gitFolder } from '../../shared/git/worktrees'
import type { Assignment } from '../../shared/work-contexts/assignments'
import type { PullRequest } from '../../shared/pull-requests'
import type { Git } from '../ports/git'
import type { WorkContexts } from '../work-contexts'
import { createPullRequests, type PrParts } from '../pull-requests'

type Parts = Omit<PrParts, 'git'> & { workContexts: WorkContexts }
type Files = Pick<Parts['files'], 'list' | 'readText'>

const directory = childEntry(ROOT_ENTRY, '.minimap', 'pull-requests')

export function branchNeeded(
  items: readonly Pick<PullRequest, 'branch' | 'base' | 'closed' | 'merged'>[],
  branch: string | null
) {
  return branch !== null && items.some((p) => !p.merged && !p.closed && (p.branch === branch || p.base === branch))
}

/** Die erste Zuordnung eines Stands ist seine Hauptkopie. Bei gleichem Zeitstempel beide behalten. */
export function mainCheckout(assignments: readonly Pick<Assignment, 'here' | 'contextId' | 'status' | 'created'>[]) {
  return assignments.some(
    (item) =>
      item.here &&
      item.status !== 'replaced' &&
      !assignments.some((other) => other.contextId === item.contextId && other.created < item.created)
  )
}

/** Eine am Hauptort fehlende oder abweichende PR-Datei darf beim Aufräumen nicht verloren gehen. */
export async function recordsAtRisk(
  files: Files,
  root: AbsolutePath,
  folder: AbsolutePath,
  /** Erfährt den Namen einer Datei, die in beiden Ordnern gelesen und verschieden ist oder am Hauptort fehlt. */
  differs: (name: string) => void = () => undefined
) {
  const listing = await files.list(folder, directory, { links: true })
  if ('reason' in listing) return listing.reason !== 'missing'
  async function sameContent(name: string) {
    const path = childEntry(directory, name)
    if (!path) return false
    const read = (from: AbsolutePath) => files.readText(from, path, { maxBytes: 1024 * 1024 })
    const [here, there] = await Promise.all([read(folder), read(root)])
    const same = 'text' in here && 'text' in there && here.text === there.text
    if (!same && 'text' in here && ('text' in there || there.reason === 'missing')) differs(name)
    return same
  }
  for (const entry of listing) {
    if (!entry.name.endsWith('.md')) continue
    if (entry.kind !== 'file' || entry.link || !(await sameContent(entry.name))) return true
  }
  return false
}

/** Je Datei eines Ordners mit Akten ihr Stempel, `undefined` ohne gesicherten; nichts, wenn er sich nicht lesen ließ. */
async function stampsIn(files: Files, folder: AbsolutePath) {
  const listing = await files.list(folder, directory, { links: true, stamps: true })
  if ('reason' in listing) return listing.reason === 'missing' ? new Map<string, string | undefined>() : undefined
  return new Map(listing.map(({ name, link, stamp }) => [name, link ? undefined : stamp]))
}

/**
 * `recordsAtRisk`, das sich je Ordner die Datei merkt, an der es lag (remote-control/538): Haben beide Fassungen noch
 * ihren Stempel, sind sie weiter verschieden. Gemerkt wird nur ein Ja; ein Nein stellt jede Frage neu fest.
 */
function rememberingRisk(files: Files) {
  const known = new Map<string, { name: string; here: string; there: string }>()
  const absent = 'absent'
  return async (root: AbsolutePath, folder: AbsolutePath): Promise<boolean> => {
    // Vor dem Lesen: Ändert sich danach etwas, passt der Stempel beim nächsten Mal nicht mehr.
    const [here, there] = await Promise.all([stampsIn(files, folder), stampsIn(files, root)])
    const stampsOf = (name: string) => ({
      here: here?.get(name),
      there: there && !there.has(name) ? absent : there?.get(name)
    })
    const key = `${root}\0${folder}`
    const last = known.get(key)
    if (last) {
      const now = stampsOf(last.name)
      if (now.here === last.here && now.there === last.there) return true
      known.delete(key)
    }
    return recordsAtRisk(files, root, folder, (name) => {
      const now = stampsOf(name)
      if (now.here && now.there) known.set(key, { name, here: now.here, there: now.there })
    })
  }
}
type AtRisk = ReturnType<typeof rememberingRisk>

async function protectedCheckout(parts: Parts, atRisk: AtRisk, root: AbsolutePath, path: string) {
  const { workContexts } = parts
  // Ein von Git gemeldeter Ordner ohne eigene Projektbindung ist noch kein Arbeitsstand.
  // Gibt es im Projekt gar keine Zuordnungen, bleibt nur die Sicherung der lokalen Records.
  const known = await workContexts.assignments(root)
  if (!('value' in known)) return true
  if (!known.value.length) return atRisk(root, gitFolder(path))
  const project = await workContexts.projectId(root)
  const linked = await workContexts.projectId(path)
  if (!('value' in project) || !('value' in linked) || project.value !== linked.value) return true
  const assignments = await workContexts.assignments(path)
  if (!('value' in assignments) || mainCheckout(assignments.value)) return true
  return atRisk(root, gitFolder(path))
}

/**
 * Nur für das von Git frisch geprüfte Ziel. Ein unbekanntes Projekt erlaubt keine Löschung.
 *
 * Der Takt der Workflow-Läufe fragt immer wieder nach denselben Worktrees (remote-control/538). Darum antwortet zuerst der
 * Dienst der letzten Frage, der nur liest, was sich änderte; das gilt aber nur, wenn er schützt. Frei gibt allein ein
 * neuer Dienst ohne Gedächtnis, der alles selbst liest.
 */
export function createRemovalProtection(parts: Parts, git: () => Git) {
  type Service = Pick<ReturnType<typeof createPullRequests>, 'list'>
  const atRisk = rememberingRisk(parts.files)
  /** Je Ordner der Dienst, der zuletzt alles las. */
  const latest = new Map<AbsolutePath, Service>()

  async function isProtected(service: Service, root: AbsolutePath, branch: string | null, path?: string) {
    const read = await service.list(root)
    if ('reason' in read || read.value.invalid || branchNeeded(read.value.items, branch)) return true
    return path ? protectedCheckout(parts, atRisk, root, path) : false
  }

  async function protect(environment: string, branch: string | null, path?: string): Promise<boolean> {
    try {
      const root = gitFolder(environment)
      const known = latest.get(root)
      if (known && (await isProtected(known, root, branch, path))) return true
      const service = createPullRequests({ ...parts, git: git() })
      latest.set(root, service)
      return await isProtected(service, root, branch, path)
    } catch {
      return true
    }
  }
  const { log } = parts
  return (environment: string, branch: string | null, path?: string): Promise<boolean> => {
    const work = () => protect(environment, branch, path)
    return log?.during ? log.during('worktrees.protect-removal', work) : work()
  }
}
