/**
 * Tickets mit Pull Requests verknüpfen (remote-control/530): dieselbe Operation über CLI, Fenster und das Tor, das auch MCP
 * fragt, mit echten Akten im Speicher. Kein Aufruf darf die Plattform fragen: Jeder Weg dorthin wirft.
 */
import { describe, expect, it, vi } from 'vitest'
import { memoryFiles } from '@tests/fakes/memory-files'
import { codex, U } from '@tests/support/agent-api-example'
import { facesOf } from '@tests/support/board-faces'
import { gateOfPullRequests } from '@tests/support/pull-request-operations'
import { recorded } from '@tests/support/pull-request-records'
import { absolutePath, entryPath } from '@src/shared/brands'
import { parseRecord } from '@src/shared/pull-request-record'
import { answerTool } from '@src/shared/agent-api/fixed-tools'
import { MAX_LINK_TICKETS } from '@src/shared/pull-request-ticket-links'

const OPERATION = 'pull-requests.link-tickets'
const path = (area: string, file: string) => `.scratch/${area}/issues/${file}.md`
const [CSV, PDF, OLD] = [path('export', '01-csv'), path('export', '02-pdf'), path('export', '09-alt')]
const TICKETS = {
  ...{ [CSV]: '# 01: CSV\n', [PDF]: '# 02: PDF\n', [OLD]: '# 09: Alt\n' },
  ...{ [path('kosten', '07-a')]: '# 07: A\n', [path('kosten', '07-b')]: '# 07: B\n' }
}
const platform = {
  ...{ kind: 'github' as const, repository: 'acme/shop', number: 428, url: 'https://github.com/acme/shop/pull/428' },
  ...{ draft: false, head: 'a'.repeat(40), labels: [], author: 'Ada' }
}

function world(extra: Record<string, string> = {}, given: Partial<Parameters<typeof gateOfPullRequests>[0]> = {}) {
  const files = memoryFiles({
    ...TICKETS,
    ...recorded('pr-eins', { tickets: [OLD] }).file,
    ...recorded('pr-zwei', { platform }).file,
    ...recorded('pr-zu', { closed: true, merged: true }).file,
    ...extra
  })
  const asked = vi.fn(async () => {
    throw new Error('Netz')
  })
  const remote = { inspect: asked, sync: asked, run: asked, interact: asked, refresh: asked, texts: asked }
  const changed = vi.fn()
  const parts = { files, remote, changed, ...given }
  const record = async (id: string) => {
    const read = await files.readText(U, entryPath(`.minimap/pull-requests/${id}.md`))
    if (!('text' in read)) throw new Error(id)
    return { text: read.text, ...parseRecord(read.text)! }
  }
  const gate = (access?: Parameters<typeof gateOfPullRequests>[1]) => gateOfPullRequests(parts, access)
  const own = gate()
  const link = async (changes: object[]) => {
    const answer = await own.answer({ operation: OPERATION, caller: codex, input: { changes } })
    return 'value' in answer ? (answer.value as { results: object[] }).results : answer
  }
  return { files, asked, changed, record, gate, link }
}

describe('CLI, Fenster und Tor', () => {
  const input = { changes: [{ pull: '#428', link: ['export/1', PDF] }] }
  const done = {
    results: [
      {
        ...{ pull: '#428', id: 'pr-zwei', changed: true, total: 2 },
        tickets: [
          { ticket: 'export/1', path: CSV, outcome: 'linked' },
          { ticket: PDF, path: PDF, outcome: 'linked' }
        ]
      }
    ]
  }
  it.each(['cli', 'window'] as const)('verknüpft über %s, ohne Netz und ohne ein Ticket zu ändern', async (face) => {
    const { gate, record, asked, changed, files } = world()
    expect(await (await facesOf(gate, 'control'))[face](OPERATION, input)).toEqual(done)
    expect((await record('pr-zwei')).item.tickets).toEqual([CSV, PDF])
    expect(asked).not.toHaveBeenCalled()
    expect(changed).toHaveBeenCalledExactlyOnceWith(U)
    for (const [ticket, text] of Object.entries(TICKETS))
      expect(await files.readText(U, entryPath(ticket))).toMatchObject({ text })
  })
  it('verknüpft über MCP dasselbe, auch an mehreren Pull Requests in einem Aufruf', async () => {
    const { gate, record, asked } = world()
    const own = gate()
    const changes = [...input.changes, { pull: 'weg', link: [CSV] }, { pull: 'pr-eins', unlink: ['export/9'] }]
    const reply = await answerTool(
      'call-operation',
      { operation: OPERATION, input: { changes } },
      {
        operations: own.operations,
        available: () => own.operations,
        ask: (operation, given) => own.answer({ operation: operation!.id, caller: codex, input: given })
      }
    )
    expect(reply.structured).toMatchObject({
      ...{ ok: true },
      result: {
        results: [...done.results, { pull: 'weg', reason: 'missing' }, { id: 'pr-eins', changed: true, total: 0 }]
      }
    })
    expect((await record('pr-zwei')).item.tickets).toEqual([CSV, PDF])
    expect(asked).not.toHaveBeenCalled()
  })
  it('braucht „Steuern“: Mit „Sehen“ kommt ein Grund, und die Akte bleibt', async () => {
    const { gate, record } = world()
    const before = (await record('pr-zwei')).text
    expect(await (await facesOf(gate, 'see')).cli(OPERATION, input)).toEqual({ reason: 'access-pending' })
    expect((await record('pr-zwei')).text).toBe(before)
  })
})

it('das erste Verknüpfen übernimmt die Tickets der Beschreibung; danach gilt nur das Feld', async () => {
  const { link, record } = world()
  expect((await record('pr-eins')).listed).toBeUndefined()
  await link([{ pull: 'pr-eins', link: ['export/01'] }])
  const next = await record('pr-eins')
  expect(next.head['tickets']).toEqual([OLD, CSV])
  expect(next.item.description).toContain(`- \`${OLD}\``)
  await link([{ pull: 'pr-eins', unlink: ['export/9', CSV] }])
  expect((await record('pr-eins')).head['tickets']).toEqual([])
  expect((await record('pr-eins')).item.tickets).toEqual([])
})

it('mehrere Pull Requests in einem Aufruf: Ein Fehler hält die anderen nicht auf, und jeder steht in der Antwort', async () => {
  const { link, record } = world()
  expect(
    await link([
      { pull: 'pr-eins', link: ['export/1'], unlink: ['export/9'] },
      { pull: 'weg', link: ['export/1'] },
      { pull: 'pr-zu', link: ['export/1'] },
      { pull: '428', link: ['export/2'] }
    ])
  ).toMatchObject([
    { id: 'pr-eins', changed: true, tickets: [{ outcome: 'linked' }, { outcome: 'unlinked' }], total: 1 },
    { pull: 'weg', reason: 'missing' },
    { pull: 'pr-zu', reason: 'closed' },
    { id: 'pr-zwei', changed: true, total: 1 }
  ])
  expect((await record('pr-zwei')).item.tickets).toEqual([PDF])
})

it('doppelte Nummer, unbekanntes Ticket oder beides zugleich: nichts geändert, die betroffenen genannt', async () => {
  const { link, record, changed } = world()
  const before = (await record('pr-eins')).text
  const link1 = ['export/1', 'kosten/7', 'export/77', '../weg/issues/01-x.md', path('export', '03-fehlt')]
  expect(await link([{ pull: 'pr-eins', link: [...link1, OLD], unlink: ['export/9'] }])).toEqual([
    {
      ...{ pull: 'pr-eins', id: 'pr-eins', reason: 'tickets' },
      problems: [
        { ticket: 'kosten/7', problem: 'ambiguous', paths: [path('kosten', '07-a'), path('kosten', '07-b')] },
        ...link1.slice(2).map((ticket) => ({ ticket, problem: 'unknown' })),
        { ticket: OLD, problem: 'both' },
        { ticket: 'export/9', problem: 'both' }
      ]
    }
  ])
  expect((await record('pr-eins')).text).toBe(before)
  expect(changed).not.toHaveBeenCalled()
})

it('noch einmal dasselbe schreibt nichts', async () => {
  const { link, record } = world()
  await link([{ pull: 'pr-eins', link: ['export/1'] }])
  const before = (await record('pr-eins')).text
  expect(await link([{ pull: 'pr-eins', link: [CSV, OLD], unlink: ['export/2'] }])).toMatchObject([
    { changed: false, tickets: [{ outcome: 'unchanged' }, { outcome: 'unchanged' }, { outcome: 'unchanged' }] }
  ])
  expect((await record('pr-eins')).text).toBe(before)
})

it('zwei Aufrufe zugleich verlieren nichts: Der zweite wartet auf den ersten', async () => {
  let first: Promise<unknown> = Promise.resolve()
  const wait = vi.fn(() => first)
  const { link, record } = world({}, { wait })
  first = link([{ pull: 'pr-eins', link: ['export/1'] }])
  expect(await link([{ pull: 'pr-eins', link: ['export/2'] }])).toMatchObject([{ changed: true, total: 3 }])
  expect(wait).toHaveBeenCalled()
  expect((await record('pr-eins')).item.tickets).toEqual([OLD, CSV, PDF])
})

it('ändert ein anderes Programm die Akte dazwischen, bleibt auch dessen Änderung', async () => {
  const { link, record, files } = world()
  const at = entryPath('.minimap/pull-requests/pr-eins.md')
  const write = files.writeText
  files.writeText = async (root, entry, text, expected) => {
    files.writeText = write
    const read = await files.readText(root, at)
    if ('text' in read)
      await write(root, at, read.text.replace('stage: ideation', 'stage: design'), { version: read.version })
    return write(root, entry, text, expected)
  }
  expect(await link([{ pull: 'pr-eins', link: ['export/1'] }])).toMatchObject([{ changed: true }])
  expect((await record('pr-eins')).item).toMatchObject({ stage: 'design', tickets: [OLD, CSV] })
})

it('bleibt der Pull Request besetzt, sagt es die Antwort', async () => {
  const { link, files } = world()
  files.writeText = async () => ({ reason: 'changed' })
  expect(await link([{ pull: 'pr-eins', link: ['export/1'] }])).toMatchObject([{ reason: 'stale' }])
})

it.each([
  ['doppelter Schlüssel', 'stage: ideation\nstage: design\n'],
  ['tickets ist keine Liste', 'stage: ideation\ntickets: export/1\n']
])('überschreibt keine beschädigte Akte: %s', async (_, line) => {
  const { file } = recorded('pr-kaputt')
  const [name, text] = Object.entries(file)[0]!
  const { link, record } = world({ [name]: text.replace('stage: ideation\n', line) })
  const before = (await record('pr-kaputt')).text
  expect(await link([{ pull: 'pr-kaputt', link: ['export/1'] }])).toMatchObject([{ reason: 'damaged' }])
  expect((await record('pr-kaputt')).text).toBe(before)
})

it('ohne Akte auf dem Rechner gibt es nichts zu verknüpfen, und zu viele Tickets lehnt schon die Eingabe ab', async () => {
  const { link, gate } = world()
  expect(await link([{ pull: 'pr-eins' }])).toMatchObject({ reason: 'invalid-input' })
  const many = Array.from({ length: MAX_LINK_TICKETS + 1 }, (_, index) => `export/${index}`)
  expect(await link([{ pull: 'pr-eins', link: many }])).toMatchObject({ reason: 'invalid-input' })
  const elsewhere = { ...codex, environment: absolutePath('/leer') }
  const input = { changes: [{ pull: 'fremd', link: ['export/1'] }] }
  expect(await gate().answer({ operation: OPERATION, caller: elsewhere, input })).toMatchObject({
    value: { results: [{ reason: 'missing' }] }
  })
})

it('nimmt denselben Pull Request in einem Aufruf beliebig oft', async () => {
  const wait = vi.fn(async () => {})
  const { link, record } = world({}, { wait })
  const orders = Array.from({ length: 8 }, (_, n) => ({ pull: 'pr-eins', [n % 2 ? 'unlink' : 'link']: ['export/1'] }))
  expect(await link([...orders, { pull: 'pr-eins', link: ['export/2'] }])).toMatchObject(
    Array.from({ length: 9 }, () => ({ changed: true }))
  )
  expect((await record('pr-eins')).item.tickets).toEqual([OLD, PDF])
  expect(wait).not.toHaveBeenCalled()
})

it('verknüpft nichts außerhalb des Backlogs', async () => {
  const outside = 'intern/notizen/issues/01-geheim.md'
  const { link, record } = world({ [outside]: '# 01: Geheim\n' })
  expect(await link([{ pull: 'pr-eins', link: [outside] }])).toMatchObject([
    { reason: 'tickets', problems: [{ ticket: outside, problem: 'unknown' }] }
  ])
  expect((await record('pr-eins')).item.tickets).toEqual([OLD])
})

it('löst auch ein Ticket, dessen Name unter Windows nicht ginge', async () => {
  const odd = path('export', '05-was?')
  const { link, record } = world(recorded('pr-frage', { tickets: [odd, CSV] }).file)
  expect(await link([{ pull: 'pr-frage', unlink: [odd] }])).toMatchObject([{ changed: true, total: 1 }])
  expect((await record('pr-frage')).item.tickets).toEqual([CSV])
})
