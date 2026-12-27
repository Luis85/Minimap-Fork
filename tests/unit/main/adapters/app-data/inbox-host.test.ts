// Woran die Inbox ihren Projektordner und ihre Journale wiedererkennt (remote-control/95).
import { mkdir, mkdtemp, readdir, readFile, rm, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { absolutePath } from '@src/shared/brands'

let base: string
beforeEach(async () => void (base = await mkdtemp(join(tmpdir(), 'minimap-inbox-host-'))))
afterEach(() => rm(base, { recursive: true, force: true }))

const host = () => inboxHost((...parts) => absolutePath(join(base, 'daten', ...parts)))
async function project() {
  const root = absolutePath(join(base, 'projekt'))
  await mkdir(join(root, '.git'), { recursive: true })
  return root
}
/** Die einzige Datei in diesem Ordner der App. */
async function only(folder: string): Promise<string> {
  const [name] = await readdir(join(base, 'daten', folder))
  return join(base, 'daten', folder, name!)
}
/** Ändert die gemerkte Kennung `<Gerät>:<Inode>`. */
async function remember(path: string, change: (device: string, inode: string) => string): Promise<void> {
  const text = await readFile(path, 'utf8')
  await writeFile(
    path,
    text.replace(/"(\d+):(\d+)"/, (_, device: string, inode: string) => `"${change(device, inode)}"`)
  )
}
const restarted = (device: string, inode: string) => `${BigInt(device) + 16n}:${inode}`

it('erkennt das Projekt wieder, wenn das Laufwerk nach einem Neustart eine andere Nummer hat', async () => {
  const root = await project()
  const first = await host().bind(root, root, true, true)
  expect(first).toEqual({ value: expect.any(String) })
  await remember(await only('inbox-roots'), restarted)
  expect(await host().bind(root, root, true, false)).toEqual(first)
})

it('sperrt einen ausgetauschten Ordner: eine andere Inode, oder jünger als die Bindung', async () => {
  const root = await project()
  await host().bind(root, root, true, true)
  const path = await only('inbox-roots')
  await remember(path, restarted)
  await utimes(path, new Date(0), new Date(0))
  expect(await host().bind(root, root, true, true)).toEqual({ reason: 'conflict' })
  await remember(path, (device, inode) => `${device}:${BigInt(inode) + 1n}`)
  expect(await host().bind(root, root, true, true)).toEqual({ reason: 'conflict' })
})

it('schreibt ein Journal nach dem Neustart weiter und sperrt es nur, wenn es ein anderes ist', async () => {
  const root = await project()
  const open = async () => {
    const journal = await host().journal('claims')(root)
    if ('reason' in journal) throw new Error(journal.reason)
    return journal
  }
  const first = await open()
  await first.append('eins')
  await first.close()
  const marker = await only('inbox-identities')
  await remember(marker, restarted)
  expect(await host().inspectJournal?.('claims', root)).toEqual({ value: ['eins'] })
  const second = await open()
  expect(await second.append('zwei')).not.toHaveProperty('reason')
  await second.close()
  expect(await host().inspectJournal?.('claims', root)).toEqual({ value: ['eins', 'zwei'] })
  await remember(marker, (device, inode) => `${device}:${BigInt(inode) + 1n}`)
  expect(await host().inspectJournal?.('claims', root)).toEqual({ reason: 'damaged' })
  expect(await host().journal('claims')(root)).toEqual({ reason: 'damaged' })
})
