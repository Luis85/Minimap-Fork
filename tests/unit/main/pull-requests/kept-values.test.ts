/**
 * Wer nur die Stufe ändert, ändert sonst nichts: Jeder andere Wert im Kopf der Akte bleibt, wie er gespeichert ist
 * (native-pull-requests/27 und 29), auch wo das Schema dafür eine Vorgabe kennt. Mit echten Dateien.
 */
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { persist, scan } from '@src/main/pull-requests/files'
import { absolutePath } from '@src/shared/brands'
import { githubOf } from '@src/shared/pr-platform'
import type { PullRequest } from '@src/shared/pull-requests'
import { fakeGit } from '@tests/fakes/git'

let folder = ''
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-werte-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

type Fields = Record<string, unknown>
/** Der Kopf samt letztem Umbruch, wie er in der Datei steht. */
const headIn = (text: string) => parse(/^---\n([\s\S]*?\n)---\n/.exec(text)![1]!) as Fields

/** Legt die Akte an, ändert sie wie die App und liefert den Kopf davor und danach. */
async function save(lines: string, change: (item: PullRequest) => Partial<PullRequest>, version = 3) {
  const root = absolutePath(folder)
  const path = join(folder, '.minimap', 'pull-requests', 'csv.md')
  const text = `---\nschema_version: ${version}\nid: csv\ntitle: Test\n${lines}\n---\nText\n`
  await mkdir(join(path, '..'), { recursive: true })
  await writeFile(path, text)
  const { records } = await scan(environmentFiles, root, fakeGit())
  const source = records.get('csv')!
  const result = await persist(environmentFiles, root, { ...source.item, ...change(source.item) }, source)
  expect(result).toHaveProperty('value')
  return { before: headIn(text), after: headIn(await readFile(path, 'utf8')) }
}
const stage = () => ({ stage: 'design' as const })

const github = (more: string) => `github:\n  number: 7\n  url: https://github.com/x/y/pull/7\n${more}`
const azure = (more: string) => `azure_devops:\n  repository: o/p/r\n  number: 12\n  draft: false\n${more}`

describe('Werte im Kopf beim Wechsel der Stufe', () => {
  it.each([
    ['mehrere Umbrüche', 'eigen: |+\n  a\n\n\n'],
    ['ein Umbruch', 'eigen: |\n  a'],
    ['nur Umbrüche', 'eigen: "\\n\\n"'],
    ['Leerraum', 'eigen: "a \\t"'],
    ['gefaltet mit Umbrüchen', 'eigen: >+\n  a\n  b\n\n'],
    ['Umbrüche in einem Abschnitt', 'eigen:\n  - tief: |+\n      a\n\n']
  ])('bleibt der letzte Wert Zeichen für Zeichen: %s', async (_, lines) => {
    const { before, after } = await save(lines, stage)
    expect(after['eigen']).toEqual(before['eigen'])
  })

  // Jedes Feld mit einer Vorgabe im Schema (`v.nullish`, `v.optional`, `v.fallback`) mit Werten, die sie nicht treffen.
  it.each([
    ['github.state mit unbekanntem Wort', github('  state: abandoned'), 3],
    ['github.state großgeschrieben', github('  state: MERGED'), 3],
    ['github.state closed neben merged_at', github('  state: closed\n  merged_at: 2026-01-02'), 3],
    ['github.state neben einem lokalen Merge', `${github('  state: open')}\nlocal_merged_at: 2026-01-02`, 3],
    ['github.head_sha null', github('  state: open\n  head_sha: null'), 3],
    ['github.head_repository null', github('  state: open\n  head_repository: null'), 3],
    ['github.head_repository eines Forks', github('  state: open\n  head_repository: fork/y'), 3],
    ['leere Texte in github', github('  state: ""\n  head_sha: ""\n  head_repository: ""\n  author: ""'), 3],
    ['github.url, die Minimap nicht kennt', 'github: {number: 7, url: "ftp://x", state: open}', 3],
    ['Zuweisungen oben und in github', `assignees: [Kim]\n${github('  state: open\n  assignees: [Kim, Rae]')}`, 3],
    ['leere Zuweisungen neben github', `assignees: []\n${github('  state: open')}`, 3],
    ['azure_devops.state closed neben merged_at', azure('  state: closed\n  head_sha: null\n  merged_at: ""'), 4],
    ['azure_devops.state closed mit Zeit', azure('  state: closed\n  head_sha: null\n  merged_at: 2026-01-02'), 4],
    ['azure_devops neben einem lokalen Merge', `${azure('  state: open\n  head_sha: null')}\nlocal_merged_at: x`, 4],
    ['Blocker, von denen einer doppelt steht', 'blocked_by: [{ref: a, reason: 1}, {ref: b}, {ref: a, kind: neu}]', 3],
    ['Blocker mit unbekannter Art', 'blocked_by: [{ref: a, kind: 7, reason: [x], since: false}]', 3],
    ['Anspruch mit unbekannten Werten', 'claim: {status: neu, since: 5, pending_assignees: kim}', 3],
    ['leerer Anspruch', 'claim:', 3],
    ['owner neben assignees', 'owner: Kim\nassignees: [Rae]', 3],
    ['owner null', 'owner: null', 2],
    ['Mitarbeitende doppelt', 'collaborators: [Kim, Kim, ""]', 3],
    ['leere Texte oben', 'branch: ""\nbase: ""\narbeitsstand: ""\nlocal_merged_at: ""', 3],
    ['null oben', 'branch: null\nbase: null\narbeitsstand: null\nlocal_merged_at: null\ncreated_at: null', 3]
  ])('bleiben, wie sie gespeichert sind: %s', async (_, lines, version) => {
    const { before, after } = await save(lines, stage, version)
    const { updated_at: _set, ...kept } = before
    expect(after).toMatchObject({ ...kept, stage: 'design' })
  })
})

describe('Werte im Kopf, die jemand ändert', () => {
  it('erfindet für einen schon gemergten PR keine Zeit, trägt sie beim Merge aber ein', async () => {
    const block = azure('  state: merged\n  head_sha: null')
    expect((await save(block, stage, 4)).after['azure_devops']).not.toHaveProperty('merged_at')
    const merged = await save(azure('  state: open\n  head_sha: null'), () => ({ merged: true, closed: true }), 4)
    expect(merged.after['azure_devops']).toMatchObject({ state: 'merged', merged_at: expect.any(String) })
  })
  it('schreibt aus github nur, was sich geändert hat', async () => {
    const lines = github('  state: abandoned\n  head_sha: null\n  head_repository: null\n  labels: [a]')
    const { after } = await save(lines, (item) => ({ platform: { ...githubOf(item)!, labels: ['b'], draft: true } }))
    expect(after['github']).toMatchObject({ state: 'abandoned', head_sha: null, head_repository: null })
    expect(after['github']).toMatchObject({ labels: ['b'], draft: true })
    const merged = await save(lines, () => ({ merged: true, closed: true }))
    expect(merged.after['github']).toMatchObject({ state: 'merged', head_sha: null, labels: ['a'] })
  })
  it('nimmt die Zuweisungen oben weg, sobald andere auf GitHub gelten', async () => {
    const lines = `assignees: [Kim]\n${github('  state: open\n  assignees: [Kim]')}`
    const { after } = await save(lines, () => ({ assignees: ['Rae'] }))
    expect(after).not.toHaveProperty('assignees')
    expect(after['github']).toMatchObject({ assignees: ['Rae'] })
  })
  it('behält beim Lösen eines Blockers die übrigen', async () => {
    const lines = 'blocked_by: [{ref: a, reason: 1}, {ref: b, eigen: 1}, {ref: b, eigen: 2}]'
    const { after } = await save(lines, () => ({ blockers: ['b', 'b'] }))
    expect(after['blocked_by']).toEqual([
      { ref: 'b', eigen: 1 },
      { ref: 'b', eigen: 2 }
    ])
  })
})
