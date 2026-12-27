/** Die Ablagen der Verknüpfungen (remote-control/238): Tickets und Features in ihren Dateien, Epics nur auf dem Rechner. */
import { describe, expect, it, vi } from 'vitest'
import { linkPlaces } from '@src/main/ipc/routes/link-places'
import type { WorkflowParts } from '@src/main/ipc/routes/workflow'
import { jsonChatLinks } from '@src/main/adapters/app-data/chat-links'
import { APP_FILES } from '@src/main/ports/app-data'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { createSerially } from '@src/main/workflow'
import { linkedOnly } from '@src/main/workflow/linked-only'
import { createWorkflowReader } from '@src/main/workflow/read'
import { readBoard } from '@src/main/workflow/worktree-board'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import type { LinkRef } from '@src/shared/sessions/chat-links'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'
import { workflowStores } from '@tests/fakes/workflow-profile'

const root = absolutePath('/env')
const path = '.scratch/chat/issues/01-eins.md'
const spec = '.scratch/chat/spec.md'
const text = '---\nstage: ready\n---\n\n# 01: Eins\n\n**Status:** ready-for-agent\n\nText\n'
const session = sid('s1')
const ticket: LinkRef = { kind: 'ticket', id: 'chat/01' }

function setup() {
  const { appData, files: data } = memoryAppData()
  const files = memoryFiles({ [path]: text, [spec]: '# Chat\n' })
  const readWorkflow = createWorkflowReader()
  const state = { readWorkflow, serially: createSerially(), linked: linkedOnly() }
  const board = {
    state,
    read: (environment: AbsolutePath, folder: string, seen: EnvironmentFiles = files) =>
      readBoard(readWorkflow, seen, environment, folder, [], { error: vi.fn() })
  }
  const parts = { ...workflowStores(appData), files, board } as unknown as WorkflowParts
  const pulls = {
    known: vi.fn(async () => ({
      value: [
        { id: 'pr-a', number: 7, title: 'Sieben', state: 'merged' as const, sessions: [session as string] },
        { id: 'pr-b', title: 'Entwurf', state: 'open' as const, sessions: [] }
      ]
    })),
    link: vi.fn(async () => ({ value: true as const })),
    unlink: vi.fn(async () => ({ value: true as const }))
  }
  const places = linkPlaces(parts, () => pulls)
  const read = (file: string) => new TextDecoder().decode(files.contents().get(file))
  const of = async ({ kind, id }: LinkRef) =>
    (await places.targets(root)).targets.find((one) => one.kind === kind && one.id === id)
  return { places, parts, pulls, data, read, of, state, appData }
}

describe('Ablagen der Verknüpfungen', () => {
  it('schreibt ins Ticket nur die Session und lässt es in seiner Spalte', async () => {
    const { places, read, of } = setup()
    expect(await places.link(root, ticket, session)).toBe(true)
    const linked = read(path)
    expect(linked).toContain('stage: ready')
    expect(linked).toContain('s1')
    expect(await of(ticket)).toMatchObject({ title: 'Eins', sessions: ['s1'] })
    expect(await places.unlink(root, ticket, [session, sid('frueher')])).toBe(true)
    expect(read(path)).toBe(text)
  })

  it('merkt sich die Schreibung, damit sie kein Ereignis des Tickets wird', async () => {
    const { places, state } = setup()
    const note = vi.spyOn(state.linked, 'note')
    await places.link(root, ticket, session)
    expect(note).toHaveBeenCalledExactlyOnceWith(
      '.scratch/chat/issues/01-eins.md',
      expect.any(String),
      expect.any(String)
    )
  })

  it('verliert keine von zwei gleichzeitigen Änderungen derselben Datei', async () => {
    const { places, of } = setup()
    await Promise.all(['s1', 's2', 's3'].map((id) => places.link(root, ticket, sid(id))))
    expect((await of(ticket))?.sessions.toSorted()).toEqual(['s1', 's2', 's3'])
  })

  it('verknüpft und löst ein Feature in seiner Beschreibung', async () => {
    const { places, of, read } = setup()
    const feature: LinkRef = { kind: 'feature', id: 'chat' }
    expect(await places.link(root, feature, session)).toBe(true)
    expect(await of(feature)).toMatchObject({ sessions: ['s1'] })
    expect(await places.unlink(root, feature, [session])).toBe(true)
    expect(read(spec)).not.toContain('s1')
  })

  it('merkt Epics nur auf dem Rechner und fasst das Projekt dafür nicht an', async () => {
    const { places, data, read } = setup()
    const epic: LinkRef = { kind: 'epic', id: 'handy' }
    expect(await places.link(root, epic, session)).toBe(true)
    expect(data.get(APP_FILES.epicSessions)).toEqual({ '/env': { handy: ['s1'] } })
    expect(await places.unlink(root, epic, [session])).toBe(true)
    expect(data.get(APP_FILES.epicSessions)).toEqual({ '/env': {} })
    expect([read(path), read(spec)]).toEqual([text, '# Chat\n'])
  })

  it('findet Pull Requests unter ihrer Nummer, ohne eine unter ihrer Kennung', async () => {
    const { places, pulls, of } = setup()
    expect(await of({ kind: 'pull-request', id: '7' })).toMatchObject({ state: 'merged', sessions: ['s1'] })
    await places.link(root, { kind: 'pull-request', id: 'pr-b' }, session)
    await places.unlink(root, { kind: 'pull-request', id: '7' }, [session])
    expect(pulls.link).toHaveBeenCalledWith({ root, id: 'pr-b', session })
    expect(pulls.unlink).toHaveBeenCalledWith({ root, id: 'pr-a', sessions: [session] })
    expect(await places.link(root, { kind: 'pull-request', id: '99' }, session)).toBe(false)
  })

  it('kennt kein Ziel, das im Datenordner der App liegt, und schreibt dort nicht', async () => {
    const { parts } = setup()
    const open = memoryFiles({ [path]: text, [spec]: '# Chat\n' })
    const files = { ...open, dataFolder: { view: () => memoryFiles({}) } } as never
    const places = linkPlaces({ ...parts, files }, () => undefined)
    expect((await places.targets(root)).targets.filter(({ kind }) => kind !== 'epic')).toEqual([])
    expect(await places.link(root, ticket, session)).toBe(false)
    expect(await places.sourceOf(root, ticket)).toBeUndefined()
    expect(new TextDecoder().decode(open.contents().get(path))).toBe(text)
  })

  it('sagt, was es nicht lesen konnte', async () => {
    const { parts } = setup()
    expect((await linkPlaces(parts, () => undefined).targets(root)).unread).toEqual(['pull-request'])
  })
})

it('behält über einen Neustart, was der Agent setzte, und verwirft Unlesbares', () => {
  const { appData, data } = setup()
  const mark = { ...ticket, title: 'Eins' }
  expect(jsonChatLinks(appData).save('a', [mark])).toBe(true)
  expect(jsonChatLinks(appData).of('a')).toEqual([mark])
  data.set(APP_FILES.chatLinks, { a: [mark, { kind: 'fremd', id: 'x' }, 7], b: 'kaputt' })
  expect([jsonChatLinks(appData).of('a'), jsonChatLinks(appData).of('b')]).toEqual([[mark], []])
})
