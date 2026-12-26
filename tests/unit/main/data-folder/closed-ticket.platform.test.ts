/** Was an einem Ticket einer Session verschlossen bleibt (agenten-zugriff/65, M2-74). */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { closedTicketPart } from '@src/main/workflow'
import { dataFolderWorld, type DataFolderWorld } from '@tests/files/data-folder-world'

const TICKET = '.scratch/bereich/issues/01-karte.md'
const SPEC = '.scratch/bereich/spec.md'
let world: DataFolderWorld | undefined
afterEach(async () => {
  await world?.dispose()
  world = undefined
})
const part = ({ files, environment, entry }: DataFolderWorld, path = TICKET) =>
  closedTicketPart({}, files, environment, entry(path))

describe('closedTicketPart', () => {
  it.each(['above', 'inside', 'link'] as const)('das Ticket im Datenordner, Umgebung: %s', async (lage) => {
    world = await dataFolderWorld(lage, { [TICKET]: '# 01: Karte\n', [SPEC]: '# Bereich\n' })
    expect(await part(world)).toBe('ticket')
  })

  it('daneben nichts; ohne Datenordner auch nicht', async () => {
    world = await dataFolderWorld('above', {}, { beside: { [TICKET]: '# 01: Karte\n', [SPEC]: '# Bereich\n' } })
    const { dataFolder: _rule, ...files } = world.files
    expect(await closedTicketPart({}, world.files, world.environment, TICKET as never)).toBeNull()
    expect(await closedTicketPart({}, files, world.environment, TICKET as never)).toBeNull()
  })

  it.skipIf(process.platform === 'win32')('nur spec.md hinter einem Verweis', async () => {
    world = await dataFolderWorld('beside', { 'spec.md': '# Bereich\n' })
    const ticket = join(world.environment, TICKET)
    await mkdir(dirname(ticket), { recursive: true })
    await writeFile(ticket, '# 01: Karte\n')
    const { symlink } = await import('node:fs/promises')
    await symlink(join(world.data, 'ablage', 'spec.md'), join(world.environment, SPEC))
    expect(await part(world)).toBe('feature')
  })
})
