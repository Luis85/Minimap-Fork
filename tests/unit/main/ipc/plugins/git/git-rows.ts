/**
 * Je Operation `git.*` ihre Angabe für die Sperre des Datenordners (agenten-zugriff/65, git/08): wie jede fragt und woran
 * die Probe sieht, dass sie die abgelegte Datei nennt. Eine Operation mit mehreren Arten hat je Art eine Zeile.
 */
import { join } from 'node:path'
import { pathPlatform } from '@src/main/adapters/platform'
import type { PreviewFields } from '@src/main/ports/preview-fields'
import type { AbsolutePath, EntryPath } from '@src/shared/brands'
import { gitOfWorlds, HASH, STASH, type GitWorld } from '@tests/fakes/git-world'
import { sid } from '@tests/fakes/session-id'
import { DATA_NAME, SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from '@tests/files/data-folder-world'
import type { ProbeEntry } from '@tests/files/data-folder-probe'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { gateOfGit, READY } from '@tests/support/git-operations'
import { firstOf } from '@tests/support/stream-reader'

const GATE_CALLERS = ['minimap-agent', 'external'] as const
const FILE = `ablage/${SECRET_NAME}.txt`

/** Der Worktree der Probe, in der Umgebung; darin liegt dieselbe Datei an jedem Ort, an dem Git sie nennen kann. */
const TREE = 'wt'

export interface Row {
  /** Die Eingabe; `path` ist die abgelegte Datei, wie Git sie nennt, `tree` der Worktree. */
  input(path: string, tree: string): object
  world?: (path: string, environment: AbsolutePath) => Partial<GitWorld>
  /** Nur diese Lagen; ohne Namen einer Datei in der Antwort zählt nur, dass die Umgebung selbst zu ist. */
  situations?: ProbeEntry['situations']
  /** Die Antwort nennt keinen Namen; dass sie gelang, sagt dieser Wert. */
  found?: (value: Record<string, unknown>) => boolean
  /** Die abgelegte Datei, wenn die Operation nur eine Endung nimmt. */
  file?: string
  /** Was im Profil zur Prüfung steht; `path` wie bei der Eingabe. */
  accepted?: (path: string) => string
  /** `SECRET_TEXT` steht hier in einer Commit-Nachricht oder einem Namen, nicht im Inhalt einer Datei. */
  noContent?: true
}

/** Das Kennzeichen der Welt für eine Antwort ohne Namen. */
const marked = (found: boolean) => (found ? SECRET_NAME : '')
const STAMP = 'a'.repeat(64)

/** Ein Feld, das die Datei `file` aus dem Worktree `path` der Eingabe zeigt (git/13). */
const showing = (asked: object): PreviewFields => ({
  field: () => ({
    ...{ included: true, begin: () => () => true, show: () => {}, showAgain: () => {} },
    shown: () => {
      const { path: root, file: entry } = asked as { path: AbsolutePath; file: EntryPath }
      return { root, entry, ticketCopy: false }
    }
  })
})

/** Eine Zeile als Probe: ein Repository, dessen eine Datei im Datenordner liegt. */
export const probeOf = (
  operation: string,
  { input, world: given, situations, found, file = FILE, accepted, noContent }: Row
): ProbeEntry => ({
  stored: { [file]: SECRET_TEXT },
  beside: {
    '.git/HEAD': 'ref: refs/heads/main\n',
    [`${TREE}/${FILE}`]: SECRET_TEXT,
    [`${TREE}/${DATA_NAME}/${FILE}`]: SECRET_TEXT
  },
  callers: GATE_CALLERS,
  ...(situations && { situations }),
  ...(noContent && { noContent }),
  async call(world: DataFolderWorld, kind) {
    const { environment } = world
    const path = world.entry(file)
    const title = SECRET_NAME
    const asked = input(path, join(environment, TREE))
    const cli = gitOfWorlds(() => ({
      ...{ path, text: SECRET_TEXT, worktree: join(environment, TREE) },
      ...given?.(path, environment)
    }))
    const gate = gateOfGit({
      ...{ cli, files: world.gitFiles, platform: pathPlatform },
      // Das Feld zeigt schon, was gefragt ist: Für jeden anderen als das Fenster muss es das.
      previewFields: showing(asked),
      reviews: {
        read: () => ({ accepted: [{ path: accepted?.(path) ?? path, source: 'open', stamp: STAMP }], position: null })
      },
      installation: async () => ({ ...READY, file: `/usr/${SECRET_NAME}/git` }),
      sessions: async () => [
        { id: sid('s1'), cwd: environment, lastActivity: 0, archived: false, location: 'app', status: 'running', title }
      ]
    })
    const caller = { ...(kind === 'external' ? codex : ownAgent), environment }
    const call = { operation, caller, input: asked }
    if (operation.includes('watch')) {
      const said = (await firstOf((signal) => gate.subscribe({ ...call, signal }))) as Record<string, unknown>
      return found && 'snapshot' in said ? marked(found(said['snapshot'] as Record<string, unknown>)) : said
    }
    const answer = await gate.answer(call)
    if (!found || !('value' in answer)) return answer
    return marked(found(answer.value as Record<string, unknown>))
  }
})

const nothing = () => ({})
/** Nennt keine Datei; zu ist sie nur, wenn die Umgebung selbst im Datenordner liegt. */
const ONLY_INSIDE = ['inside'] as const
const target = (more: object) => (path: string) => ({ target: { path, from: null, ...more } })
const query = (more: object) => (path: string) => ({ query: { path, ...more } })
/** Aus dem Datenordner an einen offenen Ort umbenannt; auch der alte Name zählt. */
const renamed = (path: string) => ({ path: 'offen.txt', from: path })
/** Der oberste Ordner der abgelegten Datei: Git nimmt auch ihn als Pfad. */
const folderOf = (path: string) => path.split('/')[0] ?? ''

/** Je Operation, wo sie mehrere Arten hat `<id>#<art>`. */
export const GIT_ROWS: Readonly<Record<string, Row>> = {
  'git.working-state': { input: nothing, world: () => ({ text: 'main' }) },
  'git.working-state#untracked': { input: nothing, world: () => ({ untracked: true, text: 'main' }) },
  'git.working-state#renamed': { input: nothing, world: (path) => ({ ...renamed(path), text: 'main' }) },
  'git.history': { input: nothing, situations: ONLY_INSIDE, noContent: true },
  'git.history#path': {
    input: (path) => ({
      scope: { ref: 'all', author: '', subject: '', path, since: '', until: '', firstParent: false }
    }),
    noContent: true
  },
  'git.show-commit': { input: () => ({ hash: HASH }), situations: ONLY_INSIDE, noContent: true },
  'git.show-commit#files': { input: () => ({ hash: HASH }), world: () => ({ text: 'Betreff' }) },
  'git.show-commit#renamed': {
    input: () => ({ hash: HASH }),
    world: (path) => ({ ...renamed(path), text: 'Betreff' })
  },
  'git.diff#commit': { input: target({ kind: 'commit', hash: HASH }) },
  'git.diff#staged': { input: target({ kind: 'staged' }) },
  'git.diff#unstaged': { input: target({ kind: 'unstaged' }) },
  'git.diff#untracked': { input: target({ kind: 'untracked' }), world: () => ({ untracked: true }) },
  'git.diff#stash': { input: target({ kind: 'stash', index: 0, hash: STASH.hash }) },
  'git.diff#renamed': {
    input: (path) => ({ target: { kind: 'staged', path: 'offen.txt', from: path } }),
    world: renamed
  },
  // Ohne den alten Namen in der Eingabe: Die Liste kennt ihn trotzdem.
  'git.diff#renamed-unsaid': {
    input: () => ({ target: { kind: 'staged', path: 'offen.txt', from: null } }),
    world: renamed
  },
  'git.compare': { input: () => ({ base: HASH, tip: HASH }) },
  'git.compare#path': { input: (path) => ({ base: HASH, tip: HASH, path }) },
  'git.compare#renamed': { input: () => ({ base: HASH, tip: HASH }), world: renamed },
  'git.inspect#tree': { input: () => ({ query: { kind: 'tree', hash: HASH } }) },
  'git.inspect#ignored': { input: () => ({ query: { kind: 'ignored' } }) },
  'git.inspect#file': { input: query({ kind: 'file', hash: HASH }) },
  'git.inspect#index': { input: query({ kind: 'index' }) },
  'git.inspect#working': { input: query({ kind: 'working' }) },
  'git.inspect#blame': { input: query({ kind: 'blame', hash: HASH }) },
  'git.inspect#blame-renamed': {
    input: () => ({ query: { kind: 'blame', hash: HASH, path: 'offen.txt' } }),
    world: renamed
  },
  'git.inspect#unmerged': { input: query({ kind: 'unmerged' }) },
  ...Object.fromEntries(
    [
      { kind: 'refs' },
      { kind: 'reflog' },
      { kind: 'tagObject', name: 'v1' },
      { kind: 'published', hash: HASH },
      { kind: 'mergeBase', base: HASH, tip: HASH }
    ].map((asked) => [
      `git.inspect#${asked.kind}`,
      { input: () => ({ query: asked }), situations: ONLY_INSIDE, noContent: true as const }
    ])
  ),
  'git.inspect#address': {
    input: () => ({ query: { kind: 'address', remote: 'origin' } }),
    situations: ONLY_INSIDE,
    noContent: true
  },
  'git.stashes': { input: nothing, situations: ONLY_INSIDE, noContent: true },
  'git.stash-files': { input: () => STASH },
  'git.stash-files#renamed': { input: () => ({ ...STASH, untracked: null }), world: renamed },
  'git.sync-info': {
    input: nothing,
    situations: ONLY_INSIDE,
    found: ({ remotes }) => Array.isArray(remotes)
  },
  'git.branches': {
    input: nothing,
    world: (path, environment) => ({ text: 'main', worktree: join(environment, path) })
  },
  'git.discard-preview': {
    input: (path) => ({ tracked: [], untracked: [path] }),
    world: () => ({ untracked: true }),
    // Durch einen Verweis verwirft Minimap nichts, auch nicht für den Besitzer.
    situations: ['above', 'inside'],
    found: ({ proof }) => typeof proof === 'string'
  },
  'git.sessions-in-folder': { input: nothing, situations: ONLY_INSIDE },
  'git.watch-requirement': { input: nothing, situations: ONLY_INSIDE }
}

/**
 * Fragen, die in der offenen Welt nichts finden, gegen den Datenordner aber ebenso dicht sein müssen: ein Ordner statt einer
 * Datei. Git beantwortete ihn mit allem, was darin liegt.
 */
export const FOLDER_INPUTS: Readonly<Record<string, Row>> = {
  'git.diff#commit': {
    input: (path) => ({ target: { kind: 'commit', hash: HASH, path: folderOf(path), from: null } })
  },
  'git.diff#staged': { input: (path) => ({ target: { kind: 'staged', path: folderOf(path), from: null } }) },
  'git.diff#from': { input: (path) => ({ target: { kind: 'staged', path: 'offen.txt', from: folderOf(path) } }) },
  'git.inspect#unmerged': { input: (path) => ({ query: { kind: 'unmerged', path: folderOf(path) } }) }
}
export const NAMES = [DATA_NAME, SECRET_NAME, SECRET_TEXT]
