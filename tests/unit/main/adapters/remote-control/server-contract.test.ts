/**
 * Der Vertrag für Remote Control, für App und `serve --remote` gleich (remote-control/84, 369):
 * `fixtures/remote-control/ways.json` nennt jeden Weg, den der Server wirklich annimmt. Die Rechte darin prüft
 * `tests/unit/main/remote-control/ways.test.ts` am Kern.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import table from '@fixtures/remote-control/ways.json'
import { remoteAction, remoteItems, remotePaths } from '@src/shared/remote'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { pairedDevice } from './paired-device'

describe('Wege des Servers', () => {
  const cleanups: (() => unknown)[] = []
  let device: Awaited<ReturnType<typeof pairedDevice>>
  beforeAll(async () => {
    // Alles ist angeboten und findet etwas: 404 heißt dann, dass es den Weg nicht gibt.
    const some = async () => ({}) as never
    const none = fakeRemoteChat()
    const chat = fakeRemoteChat({
      read: some,
      roadmap: some,
      earlier: some,
      starts: { ...none.starts, offer: async () => ({ providers: [] }) as never },
      pulls: { ...none.pulls, available: () => true, read: some, readAtOnce: some, sessions: some, ticket: some },
      inbox: { ...none.inbox, available: () => true, read: some },
      agents: { ...none.agents, available: () => true, read: some },
      pages: { ...none.pages, read: some, ticket: some },
      abouts: { ...none.abouts, read: some, readAtOnce: some }
    })
    device = await pairedDevice(chat, cleanups, { control: true, start: true })
  })
  afterAll(async () => {
    for (const cleanup of cleanups.reverse()) await cleanup()
  })

  const ways = table.ways.map(({ way }) => way)
  const id = crypto.randomUUID()
  const tails: Record<string, string> = {
    [remoteItems.history]: id + '/5',
    [remoteItems.agent]: id + '/reviewer',
    [remoteItems.pageTicket]: id + '/shop/12',
    [remoteItems.pullTicket]: id + '/a.md'
  }

  /** Ob der Server unter dieser Adresse etwas liest, geprüft am echten Server. */
  async function reads(path: string) {
    if (path === remoteItems.events) return (await device.follow()).headers['content-type'] !== undefined
    const item = Object.values(remoteItems).some((known) => known === path)
    return (await device.call(item ? path + (tails[path] ?? id) : path)).status !== 404
  }
  const takes = async (path: string) => (await device.call(path, {})).status !== 404

  it('führt jeden Weg, den der Server annimmt, und keinen anderen', async () => {
    const found: string[] = ['GET page', 'HEAD /health', 'POST /pair']
    const signedIn = Object.values(remotePaths).filter((path) => path !== '/health' && path !== '/pair')
    for (const path of [...signedIn, ...Object.values(remoteItems)]) {
      if (await reads(path)) found.push('GET ' + path)
      if (path === remotePaths.action) {
        const decisions = remoteAction.options.flatMap(({ entries: { decision } }) =>
          'options' in decision ? decision.options : [decision.literal]
        )
        found.push(...decisions.map((decision) => `POST ${path} ${decision}`))
      } else if (await takes(path)) found.push('POST ' + path)
    }
    expect(ways.toSorted()).toEqual(found.toSorted())
  })

  it('kennt im Server keine Adresse neben den gemeinsamen, außer den Dateien der Seite', () => {
    const folder = join(import.meta.dirname, '../../../../../src/main/adapters/remote-control')
    const written = readdirSync(folder).flatMap((file) =>
      [...readFileSync(join(folder, file), 'utf8').matchAll(/['"`](\/[a-z][^'"`\s]*)['"`]/g)].map(([, path]) => path)
    )
    const page = ['/assets/', '/icon-', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest', '/worker.js']
    expect([...new Set(written)].toSorted()).toEqual(page)
  })

  it('ordnet jeden Weg genau einer Art zu und nennt nur Kennungen, die es gibt', () => {
    expect(new Set(ways).size).toBe(ways.length)
    for (const entry of table.ways) {
      const kinds = ['operations', 'beforeSignIn', 'beside', 'ownOrder'].filter((kind) => kind in entry)
      expect(kinds, entry.way).toHaveLength(1)
      for (const operation of entry.operations ?? []) expect(Object.keys(table.catalog)).toContain(operation)
    }
    expect(table.ways.filter((entry) => 'beforeSignIn' in entry).map(({ way }) => way)).toEqual([
      'GET page',
      'HEAD /health',
      'POST /pair'
    ])
  })
})
