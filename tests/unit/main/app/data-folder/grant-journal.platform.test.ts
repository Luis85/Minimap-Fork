/**
 * Das Journal der Erteilungen liegt in der Sperre des Datenordners (agenten-zugriff/45, 65): geschrieben an dem Ort, den
 * der Zusammenbau der App nennt, erreicht es kein anderer als der Besitzer, auch nicht seine gedrehten Dateien.
 */
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { fileGrantJournal } from '@src/main/adapters/grant-journal'
import { pathPlatform } from '@src/main/adapters/platform'
import { agentApiHostParts } from '@src/main/app/agent-api-host-parts'
import type { AppFiles } from '@src/main/host'
import { agentView } from '@src/main/ports/data-folder'
import type { GrantNote } from '@src/shared/agent-api/grant-journal'
import { absolutePath, entryPath } from '@src/shared/brands'
import { dataFolderWorld, OTHER_CALLERS, SITUATIONS } from '@tests/files/data-folder-world'

const NOTE: GrantNote = {
  ...{ kind: 'granted', at: 1, holder: 'client:codex', environment: absolutePath('/projekt') },
  ...{ level: 'control', term: '15m', way: 'terminal' }
}

describe.each(SITUATIONS)('Umgebung und Datenordner: %s', (situation) => {
  it('kein Agent liest, listet, ändert oder löscht das Journal; der Besitzer liest es', async () => {
    const world = await dataFolderWorld(situation, { 'agent-api/ablage.txt': 'x' })
    onTestFinished(() => world.dispose())
    // In den Lagen `inside` und `link` liegt der Eintrag der Umgebung an anderer Stelle des Datenordners.
    const data =
      situation === 'inside' ? world.environment : situation === 'link' ? join(world.data, 'ablage') : world.data
    const appFiles = { file: (...names: string[]) => absolutePath(join(data, ...names)) } as unknown as AppFiles
    const system = pathPlatform === 'win32' ? 'win32' : 'linux'
    expect(agentApiHostParts(system, 'index.js').grantJournalFile(appFiles).append([NOTE])).toEqual({ ok: true })
    fileGrantJournal(join(data, 'agent-api'), 1).append([NOTE])
    const names = readdirSync(join(data, 'agent-api')).filter((name) => name.startsWith('grants-'))
    expect(names).toEqual(['grants-0001.jsonl', 'grants-0002.jsonl'])
    const folder = world.entry('agent-api')
    for (const name of names) {
      const entry = entryPath(folder, name)
      const path = join(world.environment, entry)
      expect(await world.rule.closed(path, { kind: 'owner' })).toBe(false)
      expect(await agentView(world.files, { kind: 'owner' }).readText(world.environment, entry)).toMatchObject({
        text: expect.stringContaining('"way":"terminal"')
      })
      for (const kind of OTHER_CALLERS) {
        const files = agentView(world.files, world.caller(kind))
        const closed = { reason: 'outside' }
        expect(await world.rule.closed(path, world.caller(kind)), kind).toBe(true)
        expect(await files.readText(world.environment, entry), kind).toEqual(closed)
        expect(await files.list(world.environment, folder), kind).toEqual(closed)
        expect(await files.writeText(world.environment, entry, '', 'absent'), kind).toEqual(closed)
        expect(await files.remove(world.environment, entry), kind).toEqual(closed)
      }
    }
    expect(readdirSync(join(data, 'agent-api'))).toEqual(expect.arrayContaining(names))
  })
})
