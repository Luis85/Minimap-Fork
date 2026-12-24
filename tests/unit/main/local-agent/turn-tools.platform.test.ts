/**
 * Schreiben ohne Rückfrage in einem Agenten-Turn (agent-inbox/61): bleibt im Ordner, auch hinter Verweisen, und ändert
 * nichts, was andere Werkzeuge steuert, gleich wie der Pfad geschrieben ist.
 */
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { folderWriteTools } from '@src/main/local-agent/write-tools'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { catalogueTexts } from '@src/shared/prompts/text-of'

const kind = process.platform === 'win32' ? 'junction' : 'dir'
let folder: AbsolutePath
let outside: string

beforeEach(async () => {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'minimap-schreiben-')))
  folder = absolutePath(join(base, 'projekt'))
  outside = join(base, 'außerhalb')
  await mkdir(join(folder, '.git'), { recursive: true })
  await mkdir(outside)
  await writeFile(join(folder, '.git', 'config'), 'alt')
  await writeFile(join(folder, 'plan.md'), 'alt')
  await symlink(outside, join(folder, 'raus'), kind)
  await symlink(join(folder, '.git'), join(folder, 'harmlos'), kind)
})
afterEach(() => rm(join(folder, '..'), { recursive: true, force: true }))

async function use(name: 'edit_file' | 'write_file', input: object, signal?: AbortSignal) {
  const tool = folderWriteTools(environmentFiles).find((item) => item.name === name)!
  const step = await tool.call(input, { folder, callId: 'c', text: catalogueTexts('en'), ...(signal && { signal }) })
  return step.kind === 'result' ? step.result : step
}

it('legt an und ändert ohne Rückfrage', async () => {
  expect(await use('write_file', { path: 'neu/a.md', content: 'neu' })).not.toHaveProperty('reason')
  expect(await use('edit_file', { path: 'plan.md', old: 'alt', new: 'neu' })).not.toHaveProperty('reason')
  expect(await readFile(join(folder, 'neu/a.md'), 'utf8')).toBe('neu')
  expect(await readFile(join(folder, 'plan.md'), 'utf8')).toBe('neu')
})

it.each(['../a.md', 'raus/a.md', 'raus/neu/a.md'])('schreibt nicht außerhalb: %s', async (path) => {
  expect(await use('write_file', { path, content: 'x' })).toMatchObject({ reason: 'outside' })
  expect(await readdir(outside)).toEqual([])
})

it.each([
  '.git/hooks/pre-commit',
  '.GIT/hooks/pre-commit',
  'GIT~1/hooks/pre-commit',
  'harmlos/pre-commit',
  'harmlos/hooks/pre-commit',
  'unter/.claude/settings.json',
  '.mcp.json',
  '.vscode/tasks.json'
])('schreibt nicht, was Werkzeuge steuert: %s', async (path) => {
  expect(await use('write_file', { path, content: 'x' })).toMatchObject({ reason: 'denied' })
  expect(await readdir(join(folder, '.git'))).toEqual(['config'])
})

it('schreibt nach einem Abbruch nicht mehr', async () => {
  const result = await use('write_file', { path: 'spät.md', content: 'x' }, AbortSignal.abort())
  expect(result).toMatchObject({ reason: 'aborted' })
  await expect(readFile(join(folder, 'spät.md'))).rejects.toThrow()
})
