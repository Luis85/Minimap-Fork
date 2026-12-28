/**
 * Das Board lesen und ihm folgen, gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/71): Jede Operation
 * antwortet mit den Daten des eigenen Ordners und berührt den anderen nicht. Das Fenster gibt dieselbe Antwort
 * (`board-streams.test.ts`).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, expect, it } from 'vitest'
import { started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

const TICKET = '.scratch/terminal/issues/04-grundlage.md'
/** Genug eines PNG, damit der Leser es als Bild erkennt; das letzte Byte sagt, aus welchem Ordner es ist. */
const png = (marker: number) => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, marker])
const plan = (title: string) => `# ${title}\n\n## Anforderungen\n\n- **A1** · muss · ${title}\n`
const template = (name: string) => `---\nname: ${name}\nentries: [ticket]\n---\n\nText\n`

function put(folder: string, path: string, content: string | Uint8Array): void {
  mkdirSync(join(folder, path, '..'), { recursive: true })
  writeFileSync(join(folder, path), content)
}

/** Zwei Projekte, die sich in jeder Antwort unterscheiden. */
function furnished(name: string, marker: number): string {
  const folder = project()
  put(folder, '.scratch/terminal/issues/20-eigen.md', `# 20: ${name}\n\n**Status:** ready-for-agent\n`)
  put(folder, '.scratch/terminal/issues/assets/20-eigen-1.png', png(marker))
  put(folder, '.scratch/terminal/specs/plan.md', plan(name))
  put(folder, '.minimap/templates/eigen.md', template(name))
  put(folder, '.minimap/templates/review.md', template(name))
  put(folder, `nur-${marker}.md`, name)
  return folder
}

let folders: [string, string]
beforeEach(() => {
  folders = [furnished('Eins', 1), furnished('Zwei', 2)]
})

it('jede Antwort kommt aus dem Ordner des Tokens, ohne ein Fenster', async () => {
  const { ask, image } = await serveFolders(folders)
  for (const [folder, name, marker] of [
    [folders[0], 'Eins', 1],
    [folders[1], 'Zwei', 2]
  ] as const) {
    const said = async (...args: string[]) => {
      const answer = await ask(folder, ['board', ...args])
      expect(answer, args.join(' ')).toMatchObject({ ok: true })
      return answer.result
    }
    expect(await said('check-root', '--root', '.scratch')).toEqual({ problem: null })
    expect(await said('check-root', '--root', `nur-${marker}.md`)).toEqual({ problem: 'not-folder' })
    expect(await said('check-files', JSON.stringify({ paths: ['nur-1.md', 'nur-2.md'] }))).toEqual({
      files: [1, 2].map((one) => ({ path: `nur-${one}.md`, exists: one === marker }))
    })
    expect(await said('feature-plans', '--feature', 'terminal')).toMatchObject({ plans: [{ title: name }] })
    expect(await said('review-history')).toEqual({ enabled: false, events: [] })
    const { entries } = await said('plan-templates', '--origin', 'repo')
    expect(entries).toContainEqual({ id: 'review', action: 'skip', reason: 'exists' })
    const picture = await image(folder, [
      ...['board', 'ticket-image', '--ticket', '.scratch/terminal/issues/20-eigen.md'],
      ...['--src', 'assets/20-eigen-1.png']
    ])
    expect(picture).toMatchObject({ exitCode: 0 })
    expect(Buffer.from(picture.stdout).equals(Buffer.from(png(marker)))).toBe(true)
  }
  expect(started.order).not.toContain('fenster.start')
})

it('ohne Ordner des Besitzers: Die lokalen Vorlagen sind für eine CLI zu', async () => {
  const { ask } = await serveFolders(folders)
  expect(await ask(folders[0], ['board', 'plan-templates', '--origin', 'local'])).toMatchObject({
    ok: false,
    reason: 'outside-scope'
  })
})

it('ein Bild, das fehlt oder keins ist, nennt den Grund', async () => {
  const { ask } = await serveFolders(folders)
  const reasonOf = async (src: string) =>
    (await ask(folders[0], ['board', 'ticket-image', '--ticket', TICKET, '--src', src, '--out', 'x.png'])).reason
  expect(await reasonOf('assets/fehlt.png')).toBe('missing')
  expect(await reasonOf('../../spec.md')).toBe('refused')
})

it('die Ströme beginnen mit dem Stand des eigenen Ordners und melden eine Änderung nach einem Schreiben', async () => {
  const { ask, follow } = await serveFolders(folders)
  const [here, there] = [follow(folders[0], ['board', 'watch']), follow(folders[1], ['board', 'watch'])]
  const titles = (line: { result: Record<string, unknown> }) =>
    ((line.result['snapshot'] as { tickets: { title: string }[] }).tickets ?? []).map(({ title }) => title)
  expect(titles(await here.next(1))).toContain('Eins')
  expect(titles(await there.next(1))).toContain('Zwei')
  const input = ['--feature', 'terminal', '--title', 'Frisch', '--type', 'task', '--description', 'x']
  expect(await ask(folders[0], ['board', 'create-ticket', ...input])).toMatchObject({ ok: true })
  expect((await here.next(2)).result['change']).toMatchObject({ tickets: { changed: [{ title: 'Frisch' }] } })
  expect(there.lines).toHaveLength(1)
  expect(await here.stop()).toMatchObject({ exitCode: 0 })
  await there.stop()

  const templates = follow(folders[0], ['board', 'watch-templates'])
  const { repo, local } = (await templates.next(1)).result['snapshot'] as { repo: { id: string }[]; local: unknown[] }
  expect(repo.map(({ id }) => id)).toEqual(['eigen', 'review'])
  expect(local).toEqual([])
  await templates.stop()

  const config = follow(folders[0], ['board', 'watch-config'])
  expect((await config.next(1)).result['snapshot']).toMatchObject({ source: 'local', config: { root: '.scratch' } })
  await config.stop()

  const map = follow(folders[0], ['board', 'watch-map', '--days', '30'])
  const { nodes } = (await map.next(1)).result['snapshot'] as { nodes: { title: string }[] }
  expect(nodes.map(({ title }) => title)).not.toContain('Zwei')
  expect(nodes.length).toBeGreaterThan(0)
  await map.stop()
}, 20_000)

it('ein Strom endet mit dem Kern', async () => {
  const { app, follow } = await serveFolders([folders[0]])
  const board = follow(folders[0], ['board', 'watch'])
  await board.next(1)
  app.dispose()
  await board.ended
  expect(board.lines.filter(({ result }) => result?.['snapshot'])).toHaveLength(1)
})
