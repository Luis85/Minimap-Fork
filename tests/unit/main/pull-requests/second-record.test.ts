/**
 * Neben einer beschädigten Akte legt Minimap für denselben Branch keinen zweiten Pull Request an (E298,
 * native-pull-requests/29): der Dienst mit Akten im Speicher, je Arbeitskopie eigene. Der gelesene Branch sperrt nur.
 */
import { describe, expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createPullRequests } from '@src/main/pull-requests'
import { branchIn } from '@src/main/pull-requests/second-record'
import { ensurePersonal } from '@src/main/pull-requests/personal'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { PersonalGit } from '@src/main/ports/personal-git'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import type { WorkContexts } from '@src/main/work-contexts'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type { PullRequest } from '@src/shared/pull-requests'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles, type MemoryFiles } from '@tests/fakes/memory-files'
import { githubOnly } from '@tests/fakes/pull-request-git'
import { github } from './unsavable.testutil'

const folder = '.minimap/pull-requests'
const file = `${folder}/pr-alt.md`
const [root, second, third] = [absolutePath('/main'), absolutePath('/zwei'), absolutePath('/drei')]
const [zwei, drei] = [`${second}`, `${third}`]
type Contents = Record<string, string | Uint8Array>

/** Ein Projekt mit den Akten aus `texts`, in weiteren Arbeitskopien mit denen aus `others`. */
function project(texts: Contents, others: [at: AbsolutePath, texts: Contents, branch?: string][] = []) {
  const copies = new Map<string, MemoryFiles>([[root, memoryFiles(texts)]])
  const branches = new Map([[root, 'main']])
  for (const [at, contents, branch] of others) {
    copies.set(at, memoryFiles(contents))
    branches.set(at, branch ?? `b-${at.slice(1)}`)
  }
  const at = <K extends 'list' | 'readText' | 'readBytes' | 'makeFolder' | 'writeText' | 'stat'>(method: K) =>
    ((env: AbsolutePath, ...rest: unknown[]) =>
      (copies.get(env)![method] as (...args: unknown[]) => unknown)(env, ...rest)) as EnvironmentFiles[K]
  const files: EnvironmentFiles = {
    ...memoryFiles({}),
    ...{ list: at('list'), readText: at('readText'), readBytes: at('readBytes') },
    ...{ makeFolder: at('makeFolder'), writeText: at('writeText'), stat: at('stat') }
  }
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: [...branches]
      .map(([at, branch]) => `worktree ${at}\nHEAD ${'a'.repeat(40)}\nbranch refs/heads/${branch}\n\n`)
      .join('')
  })
  git.nativeFolders.list = async () => ({
    value: [...branches.keys()].map((path) => ({ path, key: path, busy: false }))
  })
  const createWorktree = vi.fn<typeof git.worktrees.create>(async (_env, request) => {
    const path = absolutePath(`/neu-${branches.size}`)
    branches.set(path, ('pullRequestBranch' in request && request.pullRequestBranch) || '')
    copies.set(path, memoryFiles({}))
    return { path, branch: '', base: '' }
  })
  git.worktrees.create = createWorktree
  const assign = vi.fn(async () => ({ value: true }))
  const workContexts = {
    projectId: async () => ({ value: 'project' }),
    as: () => ({
      read: async () => ({ value: { state: 'active' } }),
      create: async () => ({ value: { id: 'work' } }),
      revision: async () => ({ value: { operationId: 'ursprung' } })
    }),
    assign,
    assignments: async () => ({
      value: [...branches.keys()].map((path) => ({ contextId: 'work', status: 'present', path }))
    })
  } as unknown as WorkContexts
  const { appData } = memoryAppData()
  const refused = async () => ({ reason: 'unavailable' as const })
  const sync = vi.fn<PullRequestGit['sync']>(refused)
  const parts = {
    ...{ git, files, workContexts, prProfile: jsonPullRequests(appData), workflows: jsonWorkflows(appData) },
    ports: { pullRequestGit: { ...githubOnly, inspect: refused, run: refused, sync } }
  }
  const service = createPullRequests(parts)
  const create = (branch: string, more: { reuse?: boolean; title?: string } = {}) =>
    service.create(root, {
      ...{ title: 'Neu', description: '', tickets: [], contextId: 'work', base: 'main', branch },
      ...more
    })
  /** Alle Dateien aller Arbeitskopien, zum Vergleich vorher und nachher. */
  const stored = () => JSON.stringify([...copies].map(([path, one]) => [path, [...one.contents()].map(String)]))
  return { ...{ parts, service, create, stored }, ...{ sync, assign, createWorktree } }
}

const record = (lines: string, version = 'schema_version: 3') =>
  `---\n${version}\nid: pr-alt\ntitle: Alt\n${lines}\n---\n\n# Alt\n\nText.\n`
const conflict = (one: string, other: string) => `<<<<<<< HEAD\n${one}\n=======\n${other}\n>>>>>>> main`
const latin1 = (text: string) => Uint8Array.from(Buffer.from(text, 'latin1'))

/** Beschädigte Akten, deren Branch `zweig` sich trotzdem lesen lässt, wie im Skript (E295), und ihr Grund. */
const readable: [name: string, text: string | Uint8Array, kind: string][] = [
  ['doppelter Schlüssel', record('branch: zweig\neigen: 1\neigen: 2'), 'duplicate-key'],
  ['doppelter Branch mit demselben Wert', record('branch: zweig\nbranch: "zweig"'), 'duplicate-key'],
  ['offene Klammer', record('eigen: {a: 1\nbranch: zweig'), 'syntax'],
  ['einzelne Klammer', record("}\n'branch' : 'zweig' # so"), 'syntax'],
  ['Konfliktmarken an anderer Stelle', record(`${conflict('stage: a', 'stage: b')}\nbranch: zweig`), 'syntax'],
  ['Konflikt mit demselben Branch', record(conflict('branch: zweig\nstage: a', 'branch: zweig\nstage: b')), 'syntax'],
  ['Kopf ohne Ende', record('branch: zweig').replace('\n---\n\n', '\n\n'), 'no-head'],
  ['CRLF und BOM', `\uFEFF${record('branch: zweig\n}').replaceAll('\n', '\r\n')}`, 'no-head'],
  ['kein UTF-8', latin1(record('branch: zweig\nort: Köln')), 'unreadable'],
  ['ohne Fassung', record('branch: zweig', 'eigen: 1'), 'not-valid'],
  ['Fassung 1', record('head: zweig\nbranch: anders\n}', 'schema_version: 1'), 'syntax'],
  ['Fassung 1 ohne Fehler', record('head: zweig\nbranch: anders', 'schema_version: 1'), 'not-valid'],
  ['eine zu große Zahl', record('branch: zweig\neigen: 12345678901234567890'), 'not-kept'],
  ['unbekannte Stufe', record('branch: zweig\nstage: geplant'), 'not-valid'],
  ['fremde ID', record('branch: zweig').replace('id: pr-alt', 'id: pr-neu'), 'other-id'],
  ['neuere Fassung', record('branch: zweig', 'schema_version: 5'), 'newer-version'],
  ['zu großer Kopf', record(`branch: zweig\n# ${'x'.repeat(70_000)}`), 'too-large'],
  ['zu große Datei', record('branch: zweig') + 'x'.repeat(1024 * 1024), 'too-large'],
  ['schon gemergt', record('branch: zweig\nlocal_merged_at: "2026-01-01"\n}'), 'syntax']
]

it('erkennt die persönliche Wiederholung an der ersten Revision statt allein am Namen', async () => {
  const branch = 'workspaces/ann'
  const { parts, service, stored, create } = project({}, [[second, {}, branch]])
  expect(await create(branch, { title: branch, reuse: true })).toHaveProperty('value')
  const before = stored()
  const original = parts.workContexts.as({ kind: 'user' })
  const revision = vi.spyOn(original, 'revision')
  parts.workContexts.as = () => original
  const permit = (id: string) => service.withPersonal(root, 'project', (make) => make.permits(branch, id))
  expect(await permit('fremd')).toEqual({ reason: 'conflict' })
  expect(await permit('ursprung')).toEqual({ value: true })
  expect(revision).toHaveBeenNthCalledWith(1, root, 'work', 1)
  expect(revision).toHaveBeenNthCalledWith(2, root, 'work', 1)
  expect(stored()).toBe(before)
})

it.each(['vor der Prüfung', 'beim Checkout'])('schreibt bei Projektwechsel %s nichts', async (when) => {
  const { parts, service, stored, assign } = project({}, [[second, {}, 'workspaces/ann']])
  const before = stored()
  let moved = false
  let checkout = false
  parts.workContexts.projectId = async () => ({ value: moved ? 'fremd' : 'project' })
  const prPersonalGit: PersonalGit = {
    username: async () => 'ann',
    checkout: async (_root, _username, permitted) => {
      moved = when === 'vor der Prüfung'
      const veto = await permitted?.()
      if (veto && 'reason' in veto) return veto
      checkout = true
      moved = true
      return { value: second }
    },
    advance: async () => ({ value: 'current' }),
    once: (_key, work) => work()
  }
  const answer = await ensurePersonal({ ...parts, ports: { ...parts.ports, prPersonalGit } }, root, service)
  expect(answer).toEqual({ reason: 'stale' })
  expect(checkout).toBe(when === 'beim Checkout')
  expect(assign).not.toHaveBeenCalled()
  expect(stored()).toBe(before)
})

it.each(['einrichten', 'abbrechen'])(
  'reserviert beim persönlichen Anlegen das Projekt bis zum Ende (%s)',
  async (step) => {
    const branch = 'workspaces/ann'
    const { parts, service, create, stored } = project({}, [[second, {}, branch]])
    const before = stored()
    const released = vi.fn()
    const claimed = vi.fn<typeof parts.git.nativeFolders.claimWriter>(async () => ({ value: { dispose: released } }))
    parts.git.nativeFolders.claimWriter = claimed
    let other: unknown
    const prPersonalGit: PersonalGit = {
      username: async () => 'ann',
      checkout: async (_root, _username, permitted) => {
        const veto = await permitted?.()
        if (veto && 'reason' in veto) return veto
        other = await create(branch, { reuse: true })
        return step === 'abbrechen' ? { reason: 'unavailable' } : { value: second }
      },
      advance: async () => ({ value: 'current' }),
      once: (_key, work) => work()
    }
    const answer = await ensurePersonal({ ...parts, ports: { ...parts.ports, prPersonalGit } }, root, service)
    expect(other).toEqual({ reason: 'busy' })
    if (step === 'abbrechen') {
      expect(claimed).not.toHaveBeenCalled()
      expect(answer).toEqual({ reason: 'unavailable' })
      expect(stored()).toBe(before)
      expect(await create(branch, { reuse: true })).toHaveProperty('value')
    } else {
      expect(answer).toMatchObject({ value: { pr: { branch, title: branch, worktree: second } } })
      expect(claimed).toHaveBeenNthCalledWith(1, root, second, { kind: 'git' })
      expect(released).toHaveBeenCalledTimes(2)
      expect(await create(branch, { reuse: true })).toEqual({ reason: 'conflict' })
    }
  }
)

describe('neben einer beschädigten Akte mit lesbarem Branch', () => {
  it.each(readable)('entsteht für ihn kein zweiter Pull Request: %s', async (_, text, kind) => {
    const { create, stored, createWorktree, assign } = project({ [file]: text })
    const before = stored()
    for (const more of [{}, { title: 'Alt' }, { reuse: true }]) {
      const reply = await create('zweig', more)
      expect(reply).toEqual({ reason: 'damaged', damage: expect.objectContaining({ kind, file }) })
      expect(v.parse(pullRequests.create.output, reply)).toEqual(reply)
    }
    expect(stored()).toBe(before)
    expect(createWorktree).not.toHaveBeenCalled()
    expect(assign).not.toHaveBeenCalled()
  })

  it.each(readable)('entsteht für einen anderen einer: %s', async (_, text) => {
    const { create } = project({ [file]: text })
    expect(await create('ganz-anders')).toMatchObject({ value: { branch: 'ganz-anders' } })
  })

  it('auch nicht aus einer vorhandenen Arbeitskopie dieses Branchs', async () => {
    const texts = { [file]: record('branch: zweig\n}') }
    const { create } = project(texts, [[second, {}, 'zweig']])
    expect(await create('zweig', { reuse: true })).toMatchObject({ reason: 'damaged', damage: { file } })
  })

  it('auch nicht als persönlicher Pull Request', async () => {
    const { parts, service, stored } = project({ [file]: record('branch: workspaces/ann\n}') }, [
      [second, {}, 'workspaces/ann']
    ])
    const prPersonalGit = {
      username: async () => 'ann',
      checkout: async () => ({ value: second }),
      advance: async () => ({ value: 'current' as const }),
      once: <T>(_key: string, work: () => Promise<T>) => work()
    }
    const before = stored()
    const reply = await ensurePersonal({ ...parts, ports: { ...parts.ports, prPersonalGit } }, root, service)
    expect(reply).toMatchObject({ reason: 'damaged', damage: { kind: 'syntax', file } })
    expect(v.parse(pullRequests.personal.output, reply)).toEqual(reply)
    expect(stored()).toBe(before)
  })

  it('auch wenn ihr Branch umbrochen ist, die Liste ihn aber zeigt', async () => {
    const { create } = project({ [file]: record('branch: zweig\nneu') })
    for (const title of ['Neu', 'Alt'])
      expect(await create('zweig', { title })).toMatchObject({ reason: 'damaged', damage: { kind: 'syntax', file } })
  })

  it('geht es nach der Reparatur ohne Neustart', async () => {
    const { create, parts } = project({ [file]: record('branch: zweig\nlocal_merged_at: "2026-01-01"\n}') })
    expect(await create('zweig')).toMatchObject({ reason: 'damaged' })
    const read = await parts.files.readText(root, file as never)
    const text = record('branch: zweig\nlocal_merged_at: "2026-01-01"')
    await parts.files.writeText(root, file as never, text, { version: 'version' in read ? read.version : '' })
    expect(await create('zweig')).toMatchObject({ value: { branch: 'zweig' } })
  })

  it('bleibt der Eintrag ohne Branch, und nichts hängt an ihm', async () => {
    const { service, create } = project({ [file]: record('branch: zweig\n}').replace('id: pr-alt\n', '') })
    const list = async () => JSON.stringify(await service.list(root))
    const before = await list()
    expect(JSON.parse(before)).toMatchObject({
      value: { invalid: 1, items: [{ id: 'pr-alt', branch: null, worktree: null, platform: null }] }
    })
    expect(await create('zweig')).toMatchObject({ reason: 'damaged' })
    expect(await list()).toBe(before)
    expect(await service.place(root, 'pr-alt')).toEqual({ reason: 'damaged' })
  })
})

/** Beschädigte Akten, die ihren Branch nicht eindeutig nennen. */
const unclear: [name: string, text: string][] = [
  ['zwei Werte in Konfliktmarken', record(conflict('branch: neu', 'branch: "zweig"')).replace('id: pr-alt\n', '')],
  ['ein Konflikt um das Ende des Kopfs', `---\nid: a\n${conflict('branch: zweig\n---', 'branch: neu\n---')}\n\n# T\n`],
  ['kein Text', record('branch: [zweig, neu]\n}')],
  ['unter einem offenen Anführungszeichen', record('stage: "offen\nbranch: zweig')],
  ['ein Name, der in der Datei abbricht', '---\nschema_version: 3\nid: pr-alt\nbranch: zweig'],
  ['keiner', record('branch: null\n}')],
  ['nur im Text darunter', record('}').replace('Text.', 'Von `zweig` nach neu.')],
  ['ganz ohne Kopf', 'branch von zweig\nneu\n'],
  ['leer', '']
]

describe('neben einer beschädigten Akte, deren Branch sich nicht lesen lässt', () => {
  it.each(unclear)('geht das Anlegen von Hand wie bisher: %s', async (_, text) => {
    expect(await project({ [file]: text }).create('zweig')).toMatchObject({ value: { branch: 'zweig' } })
  })

  it('auch neben einer README, einem Ordner und einer Datei, die sich nicht öffnen lässt', async () => {
    const { create, parts } = project({ [`${folder}/README.md`]: '# Akten\n\nbranch: zweig\n', [file]: '' })
    parts.files.readText = async () => ({ reason: 'failed' })
    parts.files.readBytes = async () => ({ reason: 'failed' })
    expect(await create('zweig')).toMatchObject({ value: { branch: 'zweig' } })
  })
})

describe('neben einer beschädigten Akte, deren Branch Zeichen hat, die Git erlaubt', () => {
  const kinds = ['stage: geplant', '}', 'eigen: 12345678901234567890']
  it.each(['fix(csv)', 'a&b', '100%', 'a=b', 'feat!x', 'x$y'])(
    'entsteht kein zweiter Pull Request: %s',
    async (name) => {
      for (const value of [name, `"${name}"`, `'${name}'`])
        for (const damage of kinds) {
          const { create, stored, createWorktree } = project({ [file]: record(`branch: ${value}\n${damage}`) })
          const before = stored()
          expect(await create(name), `${value} ${damage}`).toMatchObject({ reason: 'damaged', damage: { file } })
          expect(stored()).toBe(before)
          expect(createWorktree).not.toHaveBeenCalled()
          expect(await create('ganz-anders')).toMatchObject({ value: { branch: 'ganz-anders' } })
        }
    }
  )
})

describe('neben einem Kopf ohne Ende mit einem Kommentar', () => {
  it.each(['title: Alt\n# Stand', 'title: Alt\n\n# Stand', '# Stand\n\n# noch einer'])(
    'entsteht kein zweiter Pull Request: %j',
    async (lines) => {
      const text = `---\nschema_version: 3\nid: pr-alt\n${lines}\nbranch: feature/csv\nbase: main\n`
      const { create, stored } = project({ [file]: text })
      const before = stored()
      expect(await create('feature/csv')).toMatchObject({ reason: 'damaged', damage: { kind: 'no-head', file } })
      expect(stored()).toBe(before)
      expect(await create('anders')).toMatchObject({ value: { branch: 'anders' } })
    }
  )
})

describe('branchIn', () => {
  // Dieselben Fälle wie `identityIn` im Skript.
  it.each([
    ['branch: zweig,', undefined],
    ['{\nbranch: zweig}', undefined],
    ['branch: zweig, id: x', undefined],
    ['branch: 12', '12'],
    ['branch: 0012', '0012'],
    ['branch:', undefined],
    ['branch: "offen', undefined],
    ['branch: *a', undefined],
    ['branch: |\n  zweig\n  zwei', undefined],
    ['branch: zweig\n  base: main', undefined],
    ['eigen:\n  branch: zweig', undefined],
    ['# branch: zweig', undefined],
    ['branch: >-\n  feature/a.b', 'feature/a.b'],
    ['branch: !!str zweig', 'zweig'],
    ['branch:   zweig   ', 'zweig'],
    ['branch: "zweig,"', 'zweig,'],
    ['branch: -option', undefined],
    ['head: zweig', undefined]
  ])('liest aus %j den Branch %j', (lines, branch) => {
    expect(branchIn(record(`${lines}\n]`))).toBe(branch)
  })

  it('bleibt bei vielen Feldern und langen Zeilen schnell und nennt dann keinen', () => {
    const many = Array.from({ length: 100_000 }, (_, i) => `branch: b${i}`).join('\n')
    const started = performance.now()
    for (const text of [many, `branch:${' '.repeat(1_000_000)}x`, `branch: ${'['.repeat(1_000_000)}`])
      expect(branchIn(record(`${text}\n]`))).toBeUndefined()
    expect(performance.now() - started).toBeLessThan(5_000)
  })
})

describe('mit mehreren Arbeitskopien', () => {
  const broken = record('branch: zweig\n}')
  const healthy = record('branch: zweig\nlocal_merged_at: "2026-01-01"')

  it('zählt auch eine Akte, die nur in einer anderen liegt, und nennt deren Ordner', async () => {
    const { create } = project({}, [
      [third, { [file]: broken }],
      [second, { [file]: broken }]
    ])
    expect(await create('zweig')).toEqual({
      reason: 'damaged',
      damage: expect.objectContaining({ kind: 'syntax', file, folder: drei })
    })
  })

  it('zählt jede beschädigte Kopie, auch wenn die im geöffneten Ordner keinen Branch nennt', async () => {
    const { create } = project({ [file]: '' }, [[second, { [file]: broken }]])
    expect(await create('zweig')).toMatchObject({ reason: 'damaged', damage: { folder: zwei } })
  })

  it('gilt die Akte in der Arbeitskopie ihres Branchs; ein alter beschädigter Stand daneben sperrt nichts', async () => {
    const { create } = project({ [file]: record('branch: alt\n}') }, [
      [second, { [file]: record('branch: alt') }, 'alt']
    ])
    expect(await create('alt')).toEqual({ reason: 'conflict' })
    const merged = project({ [file]: broken }, [[second, { [file]: healthy }, 'zweig']])
    expect(await merged.create('zweig', { reuse: true })).toMatchObject({ value: { branch: 'zweig' } })
  })

  it.each([
    ['ganz unlesbar', record('branch: zweig\nstage: geplant')],
    ['Kopf ohne Ende', record('branch: zweig').replace('\n---\n\n', '\n\n')],
    ['Syntax', broken]
  ])('sperrt eine beschädigte Kopie ihren Branch, wenn die geltende einen anderen nennt: %s', async (_, text) => {
    const { create, stored } = project({ [file]: record('branch: anders') }, [[second, { [file]: text }]])
    const before = stored()
    expect(await create('zweig')).toMatchObject({ reason: 'damaged', damage: { file, folder: zwei } })
    expect(await create('anders')).toEqual({ reason: 'conflict' })
    expect(stored()).toBe(before)
  })

  it.each(readable)('sperrt sie nichts, wenn die geltende denselben nennt und fertig ist: %s', async (_, text) => {
    const { service, create } = project({ [file]: healthy }, [[second, { [file]: text }]])
    expect(await service.list(root)).toMatchObject({ value: { invalid: 0, items: [{ branch: 'zweig' }] } })
    expect(await create('zweig')).toMatchObject({ value: { branch: 'zweig' } })
  })

  it('nennt die Anlage bei zwei Fassungen den Kopienkonflikt (native-pull-requests/33)', async () => {
    const { create, stored } = project({}, [
      [second, { [file]: record('branch: zweig') }],
      [third, { [file]: record('branch: zweig\nstage: design') }]
    ])
    const before = stored()
    expect(await create('zweig')).toEqual({ reason: 'copies' })
    expect(stored()).toBe(before)
  })
})

it.each([
  ['Kopf ohne Ende', record('branch: zweig').replace('\n---\n\n', '\n\n'), 'no-head'],
  ['lesbar, aber nicht speicherbar', record('branch: zweig\nid: pr-alt'), 'duplicate-key']
])('auch nach dem Abgleich nennt die Ablehnung die beschädigte Akte: %s', async (_, text, kind) => {
  const { service, sync, create, stored } = project({ [file]: text })
  const refused = { reason: 'damaged', damage: expect.objectContaining({ kind, file }) }
  expect(await create('zweig')).toEqual(refused)
  const remote = { id: 'github-1', title: 'Neu', branch: 'zweig', base: 'main', platform: github }
  sync.mockResolvedValue({ value: { items: [{ ...template, ...remote }], login: 'ann' } })
  expect(await service.sync(root, new AbortController().signal)).toHaveProperty('value')
  const before = stored()
  for (const more of [{}, { reuse: true }]) expect(await create('zweig', more)).toEqual(refused)
  expect(stored()).toBe(before)
})

it('der Abgleich legt keine Akte an und gleicht neben einer beschädigten weiter ab', async () => {
  const { service, sync, stored } = project({ [file]: record('branch: zweig\n}').replace('id: pr-alt\n', '') })
  const remote = { id: 'github-1', title: 'Fern', branch: 'zweig', platform: github, local: false }
  const before = stored()
  sync.mockResolvedValue({ value: { items: [{ ...template, ...remote }], login: 'ann' } })
  const reply = await service.sync(root, new AbortController().signal)
  expect('value' in reply && reply.value.items.map(({ id, branch, damage }) => [id, branch, !!damage])).toEqual([
    ['github-1', 'zweig', false],
    ['pr-alt', null, true]
  ])
  expect(stored()).toBe(before)
})
const template: PullRequest = {
  ...{ id: '', title: '', description: '', stage: null, assignees: [], branch: null, base: null, worktree: null },
  ...{ contextId: null, platform: null, merged: false, closed: false, blockers: [], tickets: [], favorite: false },
  ...{ notes: [], approval: null, local: false }
}

it.each(['eins', 'zwei'])('sperrt bei zwei Fassungen auch die Anlage für %s', async (branch) => {
  const { service, create, stored, createWorktree, assign } = project({ [file]: record('branch: eins') }, [
    [second, { [file]: record('branch: zwei') }, 'zwei']
  ])
  const before = stored()
  expect(await service.list(root)).toMatchObject({ value: { invalid: 0, lockedBranches: ['eins', 'zwei'] } })
  expect.soft(await service.permits(root, branch)).toEqual({ reason: 'copies' })
  for (const reuse of [true, false]) {
    const reply = await create(branch, { reuse })
    expect.soft(v.parse(pullRequests.create.output, reply)).toEqual({ reason: 'copies' })
  }
  expect.soft(createWorktree).not.toHaveBeenCalled()
  expect.soft(assign).not.toHaveBeenCalled()
  expect(stored()).toBe(before)
  expect(await create('frei')).toMatchObject({ value: { branch: 'frei' } })
})

it('sperrt die Anlage, bis der maßgebliche Ordner wieder lesbar ist', async () => {
  const { parts, service, stored, create, createWorktree, assign } = project({ [file]: record('branch: fehlt') }, [
    [second, {}, 'fehlt']
  ])
  const before = stored()
  const visible = parts.git.nativeFolders.list
  parts.git.nativeFolders.list = async () => ({ value: [{ path: root, key: root, busy: false }] })
  expect(await service.list(root)).toMatchObject({ value: { invalid: 0, lockedBranches: ['fehlt'] } })
  expect.soft(await service.permits(root, 'fehlt')).toEqual({ reason: 'copies' })
  expect.soft(await create('fehlt')).toEqual({ reason: 'copies' })
  expect(createWorktree).not.toHaveBeenCalled()
  expect(assign).not.toHaveBeenCalled()
  expect(stored()).toBe(before)
  parts.git.nativeFolders.list = visible
  expect(await create('fehlt')).toEqual({ reason: 'conflict' })
  expect(stored()).toBe(before)
})
