/**
 * Einzelne Fragen an das Repository (git/06, git/08): Text einer Datei in einem Stand, Namenslisten und Angaben ohne
 * Datei. Revisionsinhalte bleiben Daten; die Arbeitskopie liest ausschließlich der begrenzte Dateizugriff. Was für den
 * Aufrufer zu ist, fehlt in Listen; an einer Datei dort endet die Frage mit `outside-scope`.
 */
import { MAX_PATCH_BYTES } from '../../shared/git/diff-lines'
import type { Inspection } from '../../shared/git/explore'
import { entryInside, isRelativeInside } from '../../shared/path-containment'
import { pathRulesFor } from '../platform'
import { remoteAddress } from './administration'
import { inCheckout, outside, reasonOf, viewOf, type Answer, type GitBarSources } from './git-bar-sources'
import type { RepositoryView } from './repository-view'

type InspectionText = { text: string; truncated: boolean; entry?: string }

function limitedText(text: string, separator: string): InspectionText {
  if (text.length <= MAX_PATCH_BYTES) return { text, truncated: false }
  const end = text.lastIndexOf(separator, MAX_PATCH_BYTES - 1)
  return { text: text.slice(0, end < 0 ? 0 : end + 1), truncated: true }
}

/** Eine Datei der Arbeitskopie; nichts, wenn sie fehlt, zu groß oder kein Text ist. */
export async function workingText(top: string, file: string, sources: GitBarSources) {
  if (!isRelativeInside(file) || file.endsWith('/')) return undefined
  const read = sources.readInside ?? sources.files.readTextInside
  return read?.(top, file, MAX_PATCH_BYTES)
}

/** Zeichen, die `git` in einem Namen mit eigenem Kürzel schreibt. */
const ESCAPES: Readonly<Record<number, string>> = {
  ...{ 7: 'a', 8: 'b', 9: 't', 10: 'n', 11: 'v', 12: 'f', 13: 'r', 34: '"', 92: '\\\\' }
}

/** Der Name, wie `git` ihn ohne `-z` schreibt (`core.quotePath`). */
function quotedName(path: string): string {
  const said = [...Buffer.from(path)].map((byte) => {
    const short = ESCAPES[byte]
    if (short) return `\\${short}`
    return byte < 32 || byte > 126 ? `\\${byte.toString(8).padStart(3, '0')}` : String.fromCharCode(byte)
  })
  return `"${said.join('')}"`
}

/** Aus `ls-files --unmerged` nur diese Datei: Einen Ordner beantwortete Git mit allem, was darin liegt. */
function onlyFile(text: string, path: string): string {
  const names = [path, quotedName(path)]
  return text
    .split('\n')
    .filter((line) => names.includes(line.slice(line.indexOf('\t') + 1)))
    .map((line) => `${line}\n`)
    .join('')
}

const BLAME_HEAD = /^\^?[0-9a-f]+ (.*?) \d{4}-\d\d-\d\d +\d+\) /

/**
 * Die früheren Namen, die `git blame` nach einer Umbenennung vor den Autor schreibt. Name und Autor dürfen selbst „ (“
 * enthalten; darum zählt jede mögliche Trennstelle.
 */
function earlierNames(blame: string): string[] {
  const names = new Set<string>()
  for (const line of blame.split('\n')) {
    const head = BLAME_HEAD.exec(line)?.[1] ?? ''
    for (let at = head.indexOf(' ('); at >= 0; at = head.indexOf(' (', at + 1)) names.add(head.slice(0, at).trimEnd())
  }
  return [...names]
}

/** Anmeldedaten in einer Adresse: `git pull <adresse>` steht so im Reflog. */
const CREDENTIALS = /([a-z][a-z0-9+.-]*:\/\/)[^/\s]*@/gi

/** Die Ausgabe, wie der Aufrufer sie sehen darf; `undefined`, wenn sie eine Datei nennt, die für ihn zu ist. */
async function seenOutput(query: Inspection, stdout: string, view: RepositoryView): Promise<string | undefined> {
  if (view.whole) return stdout
  if (query.kind === 'reflog') return stdout.replace(CREDENTIALS, '$1')
  if (query.kind === 'unmerged') return onlyFile(stdout, query.path)
  if (query.kind === 'blame') {
    const names = earlierNames(stdout).map((path) => ({ path }))
    return (await view.open(names)).length === names.length ? stdout : undefined
  }
  if (query.kind !== 'tree' && query.kind !== 'ignored') return stdout
  const names = stdout.split('\0').filter((name) => name !== '')
  const open = await view.open(names.map((path) => ({ path })))
  return open.map(({ path }) => `${path}\0`).join('')
}

const unknown = { ok: false, reason: 'unknown' } as const

async function addressText(top: string, remote: string, { cli }: GitBarSources): Promise<Answer<InspectionText>> {
  const text = await remoteAddress(cli, top, remote)
  return text ? { ok: true, text, truncated: false } : unknown
}

/** Eine Datei der Arbeitskopie, mit ihrem Eintrag, wenn sie in der Umgebung liegt. */
async function workingAnswer(
  environment: string,
  top: string,
  path: string,
  sources: GitBarSources
): Promise<Answer<InspectionText>> {
  const text = await workingText(top, path, sources)
  if (text === undefined) return unknown
  const entry = entryInside(environment, pathRulesFor(sources.platform).join(top, path), sources.platform)
  return { ok: true, text, truncated: false, ...(entry && { entry }) }
}

/** Was `git` auf die Frage ausgibt, soweit der Aufrufer es sehen darf. */
async function outputAnswer(top: string, query: Inspection, sources: GitBarSources): Promise<Answer<InspectionText>> {
  const run = await inspectionRun(sources.cli, top, query)
  if ('reason' in run || run.exitCode !== 0) return { ok: false, reason: reasonOf(run) }
  const paths = query.kind === 'tree' || query.kind === 'ignored'
  if (!paths && run.stdout.includes('\0')) return unknown
  // Erst kürzen, dann prüfen: Ein Baum nennt Zehntausende Namen, und jeder kostet einen Blick auf die Festplatte.
  const { text, truncated } = limitedText(run.stdout, paths ? '\0' : '\n')
  const seen = await seenOutput(query, text, viewOf(sources))
  return seen === undefined ? outside : { ok: true, text: seen, truncated }
}

export function readInspection(
  environment: string,
  query: Inspection,
  sources: GitBarSources
): Promise<Answer<InspectionText>> {
  return inCheckout<InspectionText>(environment, sources, async (top) => {
    if ('path' in query && (await viewOf(sources).shut(query.path))) return outside
    if (query.kind === 'address') return addressText(top, query.remote, sources)
    if (query.kind === 'working') return workingAnswer(environment, top, query.path, sources)
    return outputAnswer(top, query, sources)
  })
}

function inspectionRun(cli: GitBarSources['cli'], top: string, query: Inspection) {
  if (query.kind === 'ignored') return cli.listIgnored(top)
  if (query.kind === 'published') return cli.publishedRefs(top, query.hash)
  return cli.inspectRepository(top, query)
}
