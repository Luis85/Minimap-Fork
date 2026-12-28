/**
 * Der Vertrag für `serve --remote` (remote-control/84): die Fälle aus `fixtures/remote-control/`, die später Tor und
 * Adapter erfüllen. Hier entscheidet nichts über Rechte der App. Geprüft wird, dass die Tabellen vollständig sind,
 * den Entscheidungen E1 bis E4 folgen und jeden Weg nennen, den der Server heute wirklich annimmt.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import access from '@fixtures/remote-control/project-access.json'
import table from '@fixtures/remote-control/ways.json'
import { remoteAction, remoteItems, remotePaths } from '@src/shared/remote'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { pairedDevice } from './paired-device'

type Mode = keyof typeof access.modes
type DeviceName = keyof typeof access.devices
const REASONS = ['E1', 'E2', 'E3', 'E4']
const ACTIONS = ['list', 'read', 'watch', 'order', 'start', 'answer']
/** Welches Recht eine Handlung braucht; Lesen und Aufträge vergibt der Servermodus zusammen. */
const RIGHT: Record<string, string> = { order: 'orders', start: 'start', answer: 'control' }

/** Aus der Ferne gilt nur, was für dieses Projekt vergeben ist. */
function remotely(grants: Record<string, string[]>, project: string, right: string): string {
  const grant = grants[project]
  if (!grant || !(access.modes.remote.selected as string[]).includes(project)) return 'hidden'
  return grant.includes(right) ? 'allow' : 'no-right'
}

/** Was E1, E3 und E4 für eine Kombination verlangen, unabhängig von der Tabelle aufgeschrieben. */
function decided(mode: Mode, name: DeviceName, project: string, action: string): string {
  const device = access.devices[name]
  const right = RIGHT[action]
  if (mode === 'remote') return remotely(device.grants, project, right ?? 'orders')
  if (device.pairedAt !== 'window') return 'no-caller'
  if (!right) return 'allow'
  if (!(device.rights as string[]).includes(right)) return 'no-right'
  return (access.modes[mode].open as string[]).includes(project) ? 'allow' : 'no-window'
}

describe('Projektgrenzen je Betriebsart', () => {
  it('nennt jede Kombination genau einmal, mit dem Entscheid aus dem Plan', () => {
    const found = access.access.flatMap(({ mode, device, project, actions, expect: verdict }) =>
      actions.map((action) => [mode, device, project, action, verdict].join(' '))
    )
    const wanted = (Object.keys(access.modes) as Mode[]).flatMap((mode) =>
      (Object.keys(access.devices) as DeviceName[]).flatMap((device) =>
        Object.keys(access.projects).flatMap((project) =>
          ACTIONS.map((action) => [mode, device, project, action, decided(mode, device, project, action)].join(' '))
        )
      )
    )
    expect(found.toSorted()).toEqual(wanted.toSorted())
  })

  it('begründet jede Zeile aus dem Plan', () => {
    for (const row of [...access.access, ...access.changes, ...access.pairing]) {
      expect(REASONS, row.note).toContain(row.because)
      expect(row.note).not.toBe('')
    }
  })

  it('gibt demselben Gerät ohne den Modus kein Recht aus dem Modus und umgekehrt', () => {
    const verdicts = (mode: string, device: string, project: string) =>
      access.access.filter((row) => row.mode === mode && row.device === device && row.project === project)
    const all = (mode: string, device: string, project: string) =>
      new Set(verdicts(mode, device, project).map((row) => row.expect))
    expect(all('remote', 'telefon', 'website')).toEqual(new Set(['allow']))
    expect(all('window', 'telefon', 'website')).toEqual(new Set(['no-caller']))
    expect(all('headless', 'telefon', 'website')).toEqual(new Set(['no-caller']))
    expect(all('remote', 'tablet', 'website')).toEqual(new Set(['hidden']))
    expect(all('remote', 'telefon', 'kunde')).toEqual(new Set(['hidden']))
  })

  it('koppelt am Terminal nur im Modus und nie über Gerät, Client oder Agent', () => {
    const allowed = access.pairing.filter((row) => row.expect === 'allow').map(({ mode, by }) => [mode, by])
    expect(allowed).toEqual([
      ['window', 'window'],
      ['remote', 'terminal']
    ])
    expect(access.pairing).toContainEqual(
      expect.objectContaining({ mode: 'headless', by: 'terminal', expect: 'no-access' })
    )
  })

  it('beschreibt den Entzug nur für Rechte, die vorher galten', () => {
    for (const { device, project, note } of access.changes) {
      const granted = access.devices[device as DeviceName].grants as Record<string, string[]>
      expect(granted[project], note).toBeDefined()
    }
  })
})

describe('Wege des Servers', () => {
  const cleanups: (() => unknown)[] = []
  let device: Awaited<ReturnType<typeof pairedDevice>>
  beforeAll(async () => {
    // Alles ist angeboten und findet etwas: 404 heißt dann, dass es den Weg nicht gibt.
    const some = async () => ({}) as never
    const none = fakeRemoteChat()
    const chat = fakeRemoteChat({
      read: some,
      earlier: some,
      starts: { ...none.starts, offer: async () => ({ providers: [] }) as never },
      pulls: { ...none.pulls, available: () => true, read: some, readAtOnce: some, sessions: some },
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
    [remoteItems.pageTicket]: id + '/shop/12'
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

  it('ordnet jeden Weg genau einer Art zu und nennt nur Kennungen der Liste je Gerät', () => {
    expect(new Set(ways).size).toBe(ways.length)
    for (const entry of table.ways) {
      const kinds = ['operations', 'beforeSignIn', 'refused'].filter((kind) => kind in entry)
      expect(kinds, entry.way).toHaveLength(1)
      if (!('operations' in entry)) expect(entry.why, entry.way).toMatch(/\(.*(E|Z)\d+/)
      for (const operation of entry.operations ?? []) expect(Object.keys(table.catalog)).toContain(operation)
    }
    expect(table.ways.filter((entry) => 'beforeSignIn' in entry).map(({ way }) => way)).toEqual([
      'GET page',
      'HEAD /health',
      'POST /pair'
    ])
  })
})
