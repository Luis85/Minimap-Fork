/**
 * Einzelne Fragen an das Repository (git/06, git/08): Text einer Datei in einem Stand, Namenslisten und Angaben ohne
 * Datei. Revisionsinhalte bleiben Daten; die Arbeitskopie liest ausschließlich der begrenzte Dateizugriff. Was für den
 * Aufrufer zu ist, fehlt in Listen; an einer Datei dort endet die Frage mit `outside-scope`, an einer mit Zugangsdaten
 * mit `credential-file`.
 */
import { MAX_PATCH_BYTES } from '../../shared/git/diff-lines'
import type { Inspection } from '../../shared/git/explore'
import { unquoted } from '../../shared/git/quoted-path'
import { entryInside, isRelativeInside } from '../../shared/path-containment'
import { pathRulesFor } from '../platform'
import { remoteAddress } from './administration'
import { credentialFile, credentialRefusal } from './covered-files'
import { readingFiles } from './git-folders'
import { inCheckout, outside, reasonOf, viewOf, type Answer, type GitBarSources } from './git-bar-sources'
import type { RepositoryView } from '../ports/repository-view'

type InspectionText = { text: string; truncated: boolean; entry?: string }

function limitedText(text: string, separator: string): InspectionText {
  if (text.length <= MAX_PATCH_BYTES) return { text, truncated: false }
  const end = text.lastIndexOf(separator, MAX_PATCH_BYTES - 1)
  return { text: text.slice(0, end < 0 ? 0 : end + 1), truncated: true }
}

/**
 * Eine Datei der Arbeitskopie; nichts, wenn sie fehlt, zu groß oder kein Text ist. Für jeden außer dem Besitzer auch
 * nichts, wenn der Pfad über einen Verweis oder einen kurzen Namen (`GIT~1`) in einen Git-Ordner oder hinaus führt: Der
 * Datei-Port fragt danach am geöffneten Ordner, nicht vorher.
 */
export async function workingText(top: string, file: string, sources: GitBarSources) {
  if (!isRelativeInside(file) || file.endsWith('/')) return undefined
  const { whole, closed } = viewOf(sources)
  const read = (whole && sources.readInside) || readingFiles(sources.files, closed).readTextInside
  return read?.(top, file, MAX_PATCH_BYTES)
}

/** Aus `ls-files --unmerged` nur diese Datei: Einen Ordner beantwortete Git mit allem, was darin liegt. */
function onlyFile(text: string, path: string): string {
  return text
    .split('\n')
    .filter((line) => unquoted(line.slice(line.indexOf('\t') + 1)) === path)
    .map((line) => `${line}\n`)
    .join('')
}

/** Die Namen aus `git blame --porcelain`; Zeilen der Datei beginnen dort mit einem Tab. */
function namesIn(porcelain: string): string[] {
  const label = 'filename '
  const rows = porcelain.split('\n').filter((line) => line.startsWith(label))
  return [...new Set(rows.map((line) => unquoted(line.slice(label.length))))]
}

/**
 * Warum dieser Aufrufer die Herkunft der Zeilen nicht bekommt; `undefined`, wenn doch. `git blame` schreibt nach einer
 * Umbenennung den früheren Namen vor den Autor. Aus der Ausgabe für Menschen lässt er sich nicht sicher lesen, denn
 * Name und Autor dürfen beide Klammern enthalten.
 */
async function blameRefusal(top: string, query: Extract<Inspection, { kind: 'blame' }>, sources: GitBarSources) {
  const view = viewOf(sources)
  if (view.whole) return undefined
  const run = await sources.cli.blameNames(top, query.hash, query.path)
  if ('reason' in run || run.exitCode !== 0) return { ok: false, reason: reasonOf(run) } as const
  const names = namesIn(run.stdout).map((path) => ({ path }))
  if (names.length === 0 || (await view.open(names)).length !== names.length) return outside
  // Die Zeilen können noch aus der Zeit stammen, in der die Datei anders hieß.
  return (await view.credentials(names)).length > 0 ? credentialFile : undefined
}

/** Anmeldedaten in einer Adresse: `git pull <adresse>` steht so im Reflog. */
const CREDENTIALS = /([a-z][a-z0-9+.-]*:\/\/)[^/\s]*@/gi

/** Die Ausgabe, wie der Aufrufer sie sehen darf. */
async function seenOutput(query: Inspection, stdout: string, view: RepositoryView): Promise<string> {
  if (view.whole) return stdout
  if (query.kind === 'reflog') return stdout.replace(CREDENTIALS, '$1')
  if (query.kind === 'unmerged') return onlyFile(stdout, query.path)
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
  const refusal = query.kind === 'blame' ? await blameRefusal(top, query, sources) : undefined
  if (refusal) return refusal
  const run = await inspectionRun(sources.cli, top, query)
  if ('reason' in run || run.exitCode !== 0) return { ok: false, reason: reasonOf(run) }
  const paths = query.kind === 'tree' || query.kind === 'ignored'
  if (!paths && run.stdout.includes('\0')) return unknown
  // Erst kürzen, dann prüfen: Ein Baum nennt Zehntausende Namen, und jeder kostet einen Blick auf die Festplatte.
  const { text, truncated } = limitedText(run.stdout, paths ? '\0' : '\n')
  return { ok: true, text: await seenOutput(query, text, viewOf(sources)), truncated }
}

/** Diese Fragen geben den Inhalt ihrer Datei heraus; `unmerged` nennt nur Kennungen. */
const CONTENT: readonly Inspection['kind'][] = ['file', 'index', 'working', 'blame']

async function pathRefusal(query: Inspection, view: RepositoryView) {
  if (!('path' in query)) return undefined
  if (await view.shut(query.path)) return outside
  return CONTENT.includes(query.kind) ? credentialRefusal({ path: query.path }, [], view.credentials) : undefined
}

export function readInspection(
  environment: string,
  query: Inspection,
  sources: GitBarSources
): Promise<Answer<InspectionText>> {
  return inCheckout<InspectionText>(environment, sources, async (top) => {
    const refusal = await pathRefusal(query, viewOf(sources))
    if (refusal) return refusal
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
