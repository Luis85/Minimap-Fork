/**
 * Was sich Azure DevOps je Ordner merkt, gegen die echten App-Daten und die Regel für verschwindende und umziehende
 * Ordner (ADR 0048): Eine Bestätigung gilt nur für den Ordner, in dem der Nutzer sie gab.
 */
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonExtensions } from '@src/main/adapters/app-data/extension-profile'
import { jsonFolderData } from '@src/main/adapters/app-data/folder-data'
import { createConfirmations, createFetchLog, createFolderRecords, createKeptAnswers } from '@src/main/azure-devops'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { pathPlatformFor } from '@src/shared/path-containment'

const nord = { organization: 'nordlicht', project: 'Nordlicht App' }
const confirmed = { connection: nord, projectName: nord.project }
const kept7 = [{ id: 7, revision: 2, change: 'update' as const }]
const FILE = 'extension-data/azure-devops/data.json'

let temp: string
beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-azure-records-')))
})
afterEach(() => rm(temp, { recursive: true, force: true, maxRetries: 3 }))

async function setUp() {
  const file = (...parts: string[]) => absolutePath(join(temp, 'userData', ...parts))
  await mkdir(file())
  const log = { error: vi.fn(), info: vi.fn(), warn: vi.fn() }
  const data = createAppData((name) => file(name))
  const extensions = jsonExtensions(data, log)
  const records = createFolderRecords({
    loadData: async () => extensions.loadData('azure-devops'),
    saveData: async (next) => extensions.saveData('azure-devops', { ...next })
  })
  const [box, kept, other] = ['box', 'behalten', 'andere'].map((name) => absolutePath(join(temp, name))) as [
    AbsolutePath,
    AbsolutePath,
    AbsolutePath
  ]
  const confirmations = createConfirmations(records)
  const fetches = createFetchLog(records)
  const answers = createKeptAnswers(records)
  for (const root of [box, other]) {
    await confirmations.set(root, confirmed)
    await fetches.save(root, { connection: nord, at: 1_000, incomplete: false })
    await answers.save(root, nord, kept7)
  }
  const folders = jsonFolderData(data, file, log, pathPlatformFor(process.platform))
  const stored = () => JSON.stringify(data.read(FILE))
  return { box, kept, other, confirmations, fetches, answers, folders, stored }
}

describe('Gemerktes je Ordner und die Regel für Ordner (ADR 0048)', () => {
  it('geht mit einem gelöschten Ordner; das der anderen bleibt', async () => {
    const { box, other, confirmations, fetches, answers, folders, stored } = await setUp()
    expect(await (await folders.plan([box]))()).toEqual({ failed: [] })
    expect(await confirmations.of(box)).toBeUndefined()
    expect(await fetches.last(box, nord)).toBeUndefined()
    expect(await answers.of(box, nord)).toEqual([])
    expect(await answers.of(other, nord)).toEqual(kept7)
    expect(stored()).not.toContain(JSON.stringify(box).slice(1, -1))
    expect(await confirmations.of(other)).toEqual(confirmed)
    expect(await fetches.last(other, nord)).toEqual({ at: 1_000, incomplete: false })
  })

  it('zieht der Ordner um, gilt die Bestätigung am neuen Ort nicht: Minimap fragt dort neu', async () => {
    const { box, kept, other, confirmations, answers, folders } = await setUp()
    expect(await (await folders.plan([box]))([kept])).toEqual({ failed: [] })
    expect(await confirmations.of(kept)).toBeUndefined()
    expect(await confirmations.of(box)).toBeUndefined()
    expect(await confirmations.of(other)).toEqual(confirmed)
    await confirmations.set(kept, confirmed)
    expect(await confirmations.of(kept)).toEqual(confirmed)
    expect(await answers.of(kept, nord)).toEqual([])
  })

  it('zählt nicht als Änderung einer Sandbox', async () => {
    const { box, folders } = await setUp()
    expect(await folders.unsaved([box])).toBe(0)
  })
})
