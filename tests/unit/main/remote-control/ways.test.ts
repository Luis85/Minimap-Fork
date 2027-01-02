/**
 * Jeder Weg des Handys geht über eine Operation am Tor oder steht in der festen Liste der Wege ohne eine (`ways.ts`,
 * Übergang, Abweichung von E167). Ein neuer Weg, den niemand einordnet, macht diese Datei rot; die Liste wird nur kürzer.
 */
import { expect, it, vi } from 'vitest'
import table from '@fixtures/remote-control/ways.json'
import type { PairedDevice, RemoteChat } from '@src/main/ports/remote-control'
import { besideDecisions, besideWays, deviceWays, isBesideGate, type BesideGate } from '@src/main/device-sessions/ways'
import { createAdmission, deviceOperations } from '@src/main/agent-api/device-admission'
import { absolutePath } from '@src/shared/brands'
import { deviceInput } from '@src/shared/agent-api/device-inputs'
import { remoteAction } from '@src/shared/remote'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { shared } from './computer'

/** Was über eine Operation geht, mit ihr. */
const atGate: Record<string, string> = {
  list: 'sessions.list',
  roadmap: 'roadmap.read',
  read: 'sessions.get',
  earlier: 'sessions.read',
  watch: 'sessions.timeline',
  send: 'sessions.send',
  act: 'sessions.answer',
  'starts.projects': 'remote.projects',
  'starts.offer': 'providers.capabilities',
  'starts.start': 'sessions.start',
  'pulls.list': 'pull-requests.list',
  'pulls.withFeatures': 'pull-requests.list',
  'pulls.past': 'pull-requests.list',
  'pulls.read': 'pull-requests.inspect',
  'pulls.sessions': 'pull-requests.inspect',
  'pulls.ticket': 'pull-requests.inspect',
  'pulls.arrange': 'remote.arrange-pull',
  'pulls.changeCheck': 'remote.change-pull-check',
  'pulls.linkTickets': 'remote.link-pull-tickets',
  'pulls.rank': 'remote.rank-backlog',
  'grants.list': 'remote.grants',
  'grants.decide': 'remote.decide-grant',
  'checks.list': 'remote.checks',
  'checks.ofPull': 'remote.checks',
  'checks.content': 'remote.check-content',
  'checks.document': 'remote.check-document',
  'checks.access': 'remote.access-requests',
  'checks.order': 'remote.order-check',
  'checks.saveGroup': 'remote.save-check-group',
  'checks.decideAccess': 'remote.decide-access',
  show: 'remote.report-view',
  markRead: 'remote.mark-read',
  answer: 'remote.answer-question',
  routines: 'remote.routines',
  assign: 'remote.assign-agent'
}
/** Nennt nichts aus einem Projekt: ob die Freigabe läuft, ob es den Bereich gibt, der Zugang selbst und ein schon abgewiesener Versuch fürs Protokoll. */
const harmless = ['current', 'withToken', 'pulls.available', 'refused']

/** Alle Methoden, auch in den Teilen. */
const methodsOf = (part: object, path = ''): string[] =>
  Object.entries(part).flatMap(([name, value]) => {
    if (typeof value === 'function') return [path + name]
    return value && typeof value === 'object' ? methodsOf(value as object, path + name + '.') : []
  })
const at = (part: object, way: string) =>
  way.split('.').reduce<unknown>((found, name) => (found as Record<string, unknown>)[name], part) as (
    ...args: unknown[]
  ) => unknown

it('ordnet jeden Weg ein: über das Tor, in die feste Liste oder ohne Projektdaten', async () => {
  const { chat } = await shared()
  const known = [...Object.keys(atGate), ...Object.keys(besideWays), ...harmless]
  expect(methodsOf(chat).toSorted()).toEqual(known.toSorted())
  for (const operation of Object.values(atGate)) expect(deviceInput(operation), operation).toBeDefined()
})

it('ordnet jede Aktion ein: über das Tor oder in die feste Liste', () => {
  const decisions = remoteAction.options.flatMap(({ entries: { decision } }) =>
    'options' in decision ? [...decision.options] : [decision.literal]
  )
  const viaGate = ['interrupt', 'approve', 'approve-session', 'deny', 'reply', 'key', 'type']
  expect(decisions.toSorted()).toEqual([...viaGate, ...Object.keys(besideDecisions)].toSorted())
  expect(decisions.filter((decision) => !isBesideGate(decision)).toSorted()).toEqual(viaGate.toSorted())
})

/** Dieselben Wege mit einem Gerät, dessen Rechte der Test ändert; `asked` merkt sich, was den Dienst erreicht. */
function gated(rights: Partial<PairedDevice> | undefined) {
  const state = { device: rights && ({ id: 'd', name: '', control: false, start: false, ...rights } as PairedDevice) }
  const chat = fakeRemoteChat() as BesideGate & RemoteChat
  const asked = vi.fn<(...args: unknown[]) => unknown>()
  for (const way of Object.keys(besideWays)) {
    const [name, inner] = way.split('.') as [keyof RemoteChat, string | undefined]
    const target = (inner ? chat[name] : chat) as unknown as Record<string, unknown>
    target[inner ?? name] = async (...args: unknown[]) => asked(...args)
  }
  return { state, asked, ways: deviceWays(chat, () => state.device) }
}
const all = Object.keys(besideWays) as (keyof typeof besideWays)[]
/** Diese prüfen kein Recht: Sie sagen nur, ob es den Bereich gibt. */
const open = ['inbox.available', 'agents.available']
const changes = /\.(open|order|publish|hand|act|allow)$/
const input = { session: 'x' }

it.each(all.filter((way) => !open.includes(way)))('%s: ohne Kopplung und nach dem Entzug nichts', async (way) => {
  const both = { control: true, start: true }
  const call = async (ways: object, authorized = () => true) => at(ways, way)(input, authorized)
  const refused = async (reply: Promise<unknown>) => {
    if (changes.test(way)) return expect(await reply).toHaveProperty('reason')
    await expect(reply).rejects.toThrow('gone')
  }
  const none = gated(undefined)
  await refused(call(none.ways))
  expect(none.asked).not.toHaveBeenCalled()

  const late = gated(both)
  late.asked.mockImplementation((_input, authorized) => {
    late.state.device = undefined
    return typeof authorized === 'function' && !authorized() ? { reason: 'gone' } : { geheim: true }
  })
  await refused(call(late.ways))
  expect(late.asked).toHaveBeenCalledOnce()
  // Dieselbe Verbindung, nächster Aufruf: Der Dienst erfährt davon nichts mehr.
  await refused(call(late.ways))
  expect(late.asked).toHaveBeenCalledOnce()
})

it.each(all.filter((way) => besideWays[way] !== 'paired'))('%s: nur mit seinem Recht', async (way) => {
  const right = besideWays[way]
  for (const [control, start] of [
    [false, false],
    [true, false],
    [false, true],
    [true, true]
  ] as const) {
    const { ways, asked } = gated({ control, start })
    const call = async () => at(ways, way)(input, () => true)
    await call().catch(() => {})
    const may = right === 'both' ? control && start : right === 'control' ? control : start
    expect(asked).toHaveBeenCalledTimes(may ? 1 : 0)
  }
})

it('bricht eine Aktion ab, wenn das Recht währenddessen fällt', async () => {
  const { ways, state } = gated({ control: true, start: true })
  let still = () => true
  await ways.act(
    { decision: 'rename' },
    'rename',
    () => true,
    async (allowed) => {
      still = allowed
      return { value: true }
    }
  )
  expect(still()).toBe(true)
  state.device = { ...state.device!, control: false }
  expect(still()).toBe(false)
  const run = vi.fn(async () => ({ value: true as const }))
  expect(await ways.act({ decision: 'rename' }, 'rename', () => true, run)).toEqual({ reason: 'gone' })
  expect(run).not.toHaveBeenCalled()
})

it('die Wegeliste nennt je Weg das Recht, das der Kern verlangt, und worauf er sich beschränkt', () => {
  const catalog: Record<string, string> = table.catalog
  const listed: Record<string, string> = { ...besideWays, ...besideDecisions }
  for (const entry of table.ways) {
    if ('beforeSignIn' in entry) continue
    expect(['projects', 'computer', 'device'], entry.way).toContain(entry.within)
    if (entry.beside === 'find') expect(entry.right).toBe('control or start')
    else if (entry.beside) expect(entry.right, entry.way).toBe(listed[entry.beside])
    // Führt ein Weg auf mehrere Operationen, zählt das stärkste Recht; für ein Terminal nennt er es eigens.
    const inTerminal = (operation: string) => 'atTerminal' in entry && operation.startsWith('remote.input')
    const operations = entry.operations ?? []
    for (const operation of operations.filter(inTerminal)) expect(entry.atTerminal, entry.way).toBe(catalog[operation])
    const needed = new Set(operations.filter((one) => !inTerminal(one)).map((operation) => catalog[operation]))
    if (needed.size > 1) needed.delete('paired')
    if (needed.size) expect([entry.right], entry.way).toEqual([...needed])
  }
})

it('lässt keinen Weg der Liste aus `ways.ts` weg', () => {
  const named = table.ways.flatMap((entry) => entry.beside ?? [])
  // Diese gehören zu einem anderen Weg: Sie sagen, ob es den Bereich gibt, und liefern die Dateien einer Seite.
  const inside = ['inbox.available', 'agents.available', 'pages.file']
  expect([...named, ...inside].toSorted()).toEqual(
    [...Object.keys(besideWays), ...Object.keys(besideDecisions)].toSorted()
  )
})

it('die Wegeliste nennt je Operation das Recht, das das Tor verlangt', () => {
  const targets = { session: () => absolutePath('/p'), project: () => absolutePath('/p'), hasWindow: () => true }
  /** Ob das Tor ein Gerät mit diesen Rechten durchlässt. */
  function admits(operation: string, kind: string, rights: { control: boolean; start: boolean }): boolean {
    const devices = { recognize: () => ({ id: 'd', ...rights }), onChange: () => () => {} }
    const admitted = createAdmission(devices, () => 0)('t', targets, operation, { session: 's', project: 'p', kind })
    return !('reason' in admitted)
  }
  /** Welche der vier möglichen Geräte ein Recht haben, in der Folge von `devices`. */
  const holders: Record<string, boolean[]> = {
    paired: [true, true, true, true],
    both: [false, false, false, true],
    control: [false, true, false, true],
    start: [false, false, true, true],
    'control or start': [false, true, true, true]
  }
  const devices = [0, 1, 2, 3].map((bits) => ({ control: (bits & 1) > 0, start: (bits & 2) > 0 }))
  const seen = Object.entries(table.catalog).map(([name, right]) => {
    // Im Plan heißen Pull Requests und Anbieter anders als im Katalog.
    const [id = '', part] = name.split(' (')
    const operation = id.replace('pullRequests.', 'pull-requests.').replace('native.', 'providers.')
    const kinds = part ? part.replace(')', '').replace('order', 'prompt').split(', ') : ['native']
    for (const kind of kinds)
      expect(
        devices.map((rights) => admits(operation, kind, rights)),
        name
      ).toEqual(holders[right])
    return operation
  })
  expect([...new Set(seen)].toSorted()).toEqual(deviceOperations.toSorted())
})
