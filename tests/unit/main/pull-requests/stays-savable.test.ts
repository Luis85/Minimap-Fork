/**
 * Was die App an einer Akte schreibt, liest und speichert sie danach wieder (native-pull-requests/27): kein NUL im Text,
 * mit dem die Datei als binär gälte, und keine Zuweisung, die Fassung 2 neben `owner` nicht gelten ließe.
 */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPullRequests } from '@src/main/pull-requests'
import { recordText } from '@src/main/pull-requests/files'
import { parseRecord } from '@src/shared/pull-request-record'
import type { PrAction } from '@src/shared/pull-requests'
import { repo } from './repo'
import { github, head, id, setup } from './unsavable.testutil'

const version = { repository: github.repository, number: 42, login: 'ann', head }

describe('ein NUL im Text', () => {
  const edit = { kind: 'edit', id, title: 'CSV', description: 'Export', tickets: [] } as const
  it.each([
    ['Titel', { ...edit, title: 'CS\0V' }],
    ['Beschreibung', { ...edit, description: 'Ex\0port' }],
    ['Ticket', { ...edit, tickets: ['a\0'] }]
  ] satisfies [string, PrAction][])('lehnt die App ab und behält die Akte: %s', async (_, action) => {
    const { text, now, change, shown } = await setup('eigen: bleibt')
    expect(await change(action)).toEqual({ reason: 'invalid' })
    expect(await now()).toBe(text)
    expect((await shown()).item.title).toBe('CSV')
  })

  describe('beim Anlegen', () => {
    let folder = ''
    beforeEach(async () => {
      folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-nul-')))
    })
    afterEach(() => rm(folder, { recursive: true, force: true }))
    it('lehnt die App ab, bevor eine Arbeitskopie entsteht', async () => {
      const { root, parts, contextId } = await repo(folder)
      let made = 0
      const { create } = parts.git.worktrees
      parts.git.worktrees.create = (...args) => (made++, create(...args))
      const service = createPullRequests(parts)
      const input = { contextId, title: 'CS\0V', description: '', base: 'main', branch: 'feature/csv', tickets: [] }
      expect(await service.create(root, input)).toEqual({ reason: 'invalid' })
      expect(made).toBe(0)
      expect(await service.list(root)).toMatchObject({ value: { items: [], invalid: 0 } })
    })
  })
})

describe('Fassung 2 mit einem anderen owner', () => {
  const unpair: PrAction = { kind: 'remote', id, request: { op: 'unpair', ...version } }
  it.each([[['Rae']], [['Kim', 'Rae']], [[]], [['Kim']]])(
    'bleibt nach dem Lösen von GitHub speicherbar, mit den Zuweisungen von dort: %j',
    async (assignees) => {
      const { text, write, change, shown, now } = await setup('owner: Kim', { platform: github, assignees })
      await write(text.replace('schema_version: 3', 'schema_version: 2'))
      expect(await change(unpair)).toHaveProperty('value')
      const { item } = await shown()
      expect(item).not.toHaveProperty('damage')
      expect(item).toMatchObject({ platform: null, assignees })
      expect(await change({ kind: 'stage', id, stage: 'design' })).toHaveProperty('value')
      expect(parseRecord((await now())!)?.meta).toMatchObject({ stage: 'design', owner: 'Kim' })
    }
  )
  it('hebt die Fassung nur, wenn sich die Zuweisungen sonst nicht läsen', () => {
    const source = `---\nschema_version: 2\nid: csv\ntitle: T\nowner: Kim\n---\nText\n`
    const read = parseRecord(source)!
    const saved = (assignees: string[]) => {
      const next = recordText({ ...read.item, assignees }, read)
      return 'text' in next ? parseRecord(next.text)?.meta : next
    }
    expect(saved(['Kim'])).toMatchObject({ schema_version: 2 })
    expect(saved(['Rae'])).toMatchObject({ schema_version: 3, owner: 'Kim', assignees: ['Rae'] })
  })
})
