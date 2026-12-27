/**
 * Eine Akte, die sich nicht ohne Verlust schreiben lässt (KIT-27): Die App lehnt ab, bevor sie bei der Plattform oder an
 * den Tickets etwas ändert. Sonst meldete sie einen Fehler, obwohl der Pull Request schon angelegt ist.
 */
import { describe, expect, it } from 'vitest'
import type { PrAction } from '@src/shared/pull-requests'
import { azure, base, github, head, id, root, setup, ticket } from './unsavable.testutil'

const version = { repository: github.repository, number: 42, login: 'ann', head }
/** Jede Aktion, die eine Akte schreibt, außer dem Merge. */
const actions: [name: string, action: PrAction, paired: boolean][] = [
  ['publish', { kind: 'publish', id, head, base }, false],
  ['koppeln', { kind: 'remote', id, request: { op: 'pair', ...version, base } }, false],
  ['lösen', { kind: 'remote', id, request: { op: 'unpair', ...version } }, true],
  ['Beschreibung holen', { kind: 'remote', id, request: { op: 'pull', ...version, previous: 'x', local: 'y' } }, true],
  [
    'bearbeiten mit Kopie der Tickets',
    { kind: 'edit', id, title: 'Neu', description: '', tickets: [ticket], copyPackageTickets: [ticket] },
    false
  ],
  ['Stufe', { kind: 'stage', id, stage: 'design' }, false],
  ['Zuweisung', { kind: 'assign', id, contextId: null }, false],
  ['Blocker', { kind: 'dependencies', id, request: { op: 'blockers', refs: ['#1'] } }, false]
]

/** Je Art von Fehler eine Zeile im Kopf und was die Oberfläche dazu nennt (Ticket 29). */
const faults: [name: string, lines: string, kind: string][] = [
  ['einzelne Klammer', '}\nnotiz: a\neigen: bleibt', 'syntax'],
  ['falsche Einrückung', 'notiz:\n    a: x\n  b: y\neigen: bleibt', 'syntax'],
  ['offenes Anführungszeichen', 'notiz: "a\neigen: bleibt', 'syntax'],
  ['Tabulator', 'notiz:\n\ta: x\neigen: bleibt', 'syntax'],
  ['Konfliktmarken', '<<<<<<< HEAD\nnotiz: a\n=======\nnotiz: b\n>>>>>>> main\neigen: bleibt', 'syntax'],
  ['doppelter Schlüssel', 'notiz: a\nnotiz: a\neigen: bleibt', 'duplicate-key'],
  ['zweites Dokument', '--- *a', 'second-document'],
  ['Angabe, die der Leser ohne Meldung übergeht', '? eigen\n- *weg', 'not-kept']
]

describe.each(faults)('Akte mit Fehler: %s', (_fault, lines, kind) => {
  it('steht mit dem Lesbaren und dem Fehler in der Liste', async () => {
    const { shown } = await setup(lines)
    expect((await shown()).item).toMatchObject({
      ...{ title: 'CSV', description: 'Export', stage: 'ideation', branch: 'feature/csv' },
      damage: { kind, file: '.minimap/pull-requests/pr-csv.md' }
    })
  })

  it.each(actions)('bleibt bytegleich, und die Aktion nennt den Grund: %s', async (_action, action, paired) => {
    const { text, now, change } = await setup(lines, paired ? { platform: github } : {})
    expect(await change(action)).toEqual({ reason: 'damaged' })
    expect(await now()).toBe(text)
  })

  it('bleibt beim Merge auf Azure DevOps bytegleich; gemergt ist der PR trotzdem', async () => {
    const { text, now, change, run, shown } = await setup(lines, { platform: azure })
    expect(await change({ kind: 'approve', id, head, base })).toHaveProperty('value')
    expect(await change({ kind: 'merge', id, head, base })).toHaveProperty('value')
    expect(run).toHaveBeenCalledOnce()
    expect(await now()).toBe(text)
    expect((await shown()).item).toMatchObject({ merged: true, damage: { kind } })
  })

  it('bleibt beim Abgleich eines fremden Merges bytegleich', async () => {
    const { text, now, sync, service, shown } = await setup(lines, { platform: azure })
    const { item } = await shown()
    const merged = { ...item, id: 'fern', local: false, merged: true, closed: true }
    sync.mockResolvedValue({ value: { items: [merged], login: 'Kim' } })
    expect(await service.sync(root, new AbortController().signal)).toHaveProperty('value')
    expect(await now()).toBe(text)
    expect((await shown()).item).toMatchObject({ merged: true, damage: { kind } })
  })

  it('lässt sich nach der Reparatur ohne Neustart speichern', async () => {
    const { text, now, write, change, shown } = await setup(lines)
    expect(await change({ kind: 'stage', id, stage: 'design' })).toEqual({ reason: 'damaged' })
    await write(text.replace(lines, 'eigen: bleibt'))
    expect((await shown()).item).not.toHaveProperty('damage')
    expect(await change({ kind: 'stage', id, stage: 'design' })).toHaveProperty('value')
    expect(await now()).toMatch(/\nstage: design\n[^]*\neigen: bleibt\n/)
  })
})

it('trägt den Merge aus einem Abgleich in eine Akte ohne Fehler ein', async () => {
  const { now, sync, service, shown } = await setup('eigen: bleibt', { platform: azure })
  const { item } = await shown()
  sync.mockResolvedValue({
    value: { items: [{ ...item, id: 'fern', local: false, merged: true, closed: true }], login: 'Kim' }
  })
  expect(await service.sync(root, new AbortController().signal)).toHaveProperty('value')
  expect(await now()).toMatch(/\n {2}state: merged\n[^]*\neigen: bleibt\n/)
})

describe('Akte, die niemand ohne Verlust schreiben kann', () => {
  it.each(actions)('lehnt ab, bevor etwas geschieht: %s', async (_, action, paired) => {
    const { text, now, change, run, interact, claimWriter, packageTickets } = await setup(
      'eigen: 1\neigen: 2',
      paired ? { platform: github } : {}
    )
    expect(await change(action)).toEqual({ reason: 'damaged' })
    for (const effect of [run, interact, claimWriter, packageTickets]) expect(effect).not.toHaveBeenCalled()
    expect(await now()).toBe(text)
  })

  it.each(actions.slice(0, 2))(
    'lehnt auch ab, wenn erst der neue Block den Kopf zu lang machte: %s',
    async (_, action) => {
      const { text, now, change, run, interact } = await setup(`eigen: ${'x'.repeat(64_950)}`)
      expect(await change(action)).toEqual({ reason: 'invalid' })
      expect(run).not.toHaveBeenCalled()
      expect(interact).not.toHaveBeenCalled()
      expect(await now()).toBe(text)
    }
  )

  it('kopiert keine Tickets, wenn erst der neue Titel den Kopf zu lang machte', async () => {
    const { text, now, change, claimWriter } = await setup(`eigen: ${'x'.repeat(65_000)}`)
    const [, action] = actions[4]!
    expect(await change({ ...action, title: 'T'.repeat(400) } as PrAction)).toEqual({ reason: 'invalid' })
    expect(claimWriter).not.toHaveBeenCalled()
    expect(await now()).toBe(text)
  })

  it('lässt zu, was die Akte nicht schreibt', async () => {
    const { text, now, change, run, interact } = await setup('eigen: 1\neigen: 2', { platform: github })
    expect(await change({ kind: 'push', id, head, base })).toHaveProperty('value')
    const comment = { op: 'comment', ...version, body: 'Test', reply: null } as const
    expect(await change({ kind: 'remote', id, request: comment })).toHaveProperty('value')
    expect(await change({ kind: 'favorite', id })).toHaveProperty('value')
    expect(run).toHaveBeenCalledOnce()
    expect(interact).toHaveBeenCalledOnce()
    expect(await now()).toBe(text)
  })
})
