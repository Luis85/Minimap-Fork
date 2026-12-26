/** Der Start an einem Ticket, das eine Session nicht lesen darf (agenten-zugriff/65, M2-74). */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useNewSessionStore } from '@src/renderer/src/stores/new-session'
import { useWorkflowBoardStore } from '@src/renderer/src/stores/workflow-board'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { defaultConfig } from '@src/shared/workflow/config'
import type { Ticket } from '@src/shared/workflow/model'
import type { SessionTemplate } from '@src/shared/workflow/templates'
import { feature, snapshot, ticket as buildTicket } from '../../../builders'
import { fakeApi } from '../../../api-module'

const titles = {
  ...{ inbox: 'Eingang', clarify: 'Klären', ready: 'Bereit' },
  ...{ build: 'Bauen', verify: 'Nachprüfen', closed: 'Geschlossen' }
}
const ticket = (number: string, fields: Partial<Ticket> = {}): Ticket =>
  buildTicket({ path: `.scratch/alpha/issues/${number}-t.md`, number, title: `T${number}`, ...fields })
const file = (id: string, fields: Partial<SessionTemplate>): SessionTemplate => ({
  ...{ id, origin: 'repo', name: id, description: '', entries: [], defaults: [], prompt: '' },
  ...fields
})
const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve))

let workflow: ReturnType<typeof useWorkflowStateStore>
let started: ReturnType<typeof vi.fn>
beforeEach(() => {
  fakeApi().newSession.choices.mockResolvedValue({ model: 'opus' } as never)
  setActivePinia(createPinia())
  started = vi.spyOn(useNewSessionStore(), 'startNewSession').mockResolvedValue() as unknown as ReturnType<typeof vi.fn>
  workflow = useWorkflowStateStore()
  workflow.config = defaultConfig(titles, 'P', 'F', 'B')
})

describe('Start an einem Ticket aus Minimaps Datenordner (agenten-zugriff/65, M2-74)', () => {
  const path = '.scratch/alpha/issues/01-t.md'
  const secret = 'GEHEIM'
  const choice = { template: file('alles', { prompt: 'A {{file}} {{ticket-titel}} {{feature}} {{referenzen}}' }) }
  beforeEach(() => {
    workflow.snapshot = snapshot({
      features: [feature({ title: secret, hasSpec: true })],
      tickets: [ticket('01', { title: secret, references: [secret] })]
    })
  })

  it('startet ohne Titel und Text des Tickets; das Ticket wandert wie sonst', async () => {
    fakeApi().workflow.closedForAgents.mockResolvedValue('ticket')
    useWorkflowBoardStore().startSession(path, choice)
    await flush()
    const [request, link] = started.mock.calls[0]!
    expect(request).toMatchObject({ name: '#01', prompt: expect.stringContaining(path) })
    expect(JSON.stringify(started.mock.calls)).not.toContain(secret)
    expect(link).toMatchObject({ path, stage: 'build' })
  })

  it('schlägt im Dialog keinen Titel vor', async () => {
    fakeApi().workflow.closedForAgents.mockResolvedValue('ticket')
    const opened = vi.spyOn(useNewSessionStore(), 'openDialog').mockReturnValue(undefined as never)
    useWorkflowBoardStore().startSession(path, { ...choice, withOptions: true })
    await flush()
    expect(opened).toHaveBeenCalledWith(expect.objectContaining({ name: '#01' }))
    expect(JSON.stringify(opened.mock.calls)).not.toContain(secret)
  })

  it('eine gesperrte spec.md nennt nur ihren Ordner', async () => {
    workflow.snapshot = snapshot({ features: [feature({ title: secret, hasSpec: true })], tickets: [ticket('01')] })
    fakeApi().workflow.closedForAgents.mockResolvedValue('feature')
    useWorkflowBoardStore().startSession(path, choice)
    await flush()
    expect(started.mock.calls[0]![0]).toMatchObject({ name: '#01 T01' })
    expect(JSON.stringify(started.mock.calls)).not.toContain(secret)
  })
})

describe('Start an Feature und Epic aus Minimaps Datenordner (agenten-zugriff/65, M2-74)', () => {
  const secret = 'GEHEIM'
  const closedAt = (...paths: string[]) =>
    fakeApi().workflow.closedForAgents.mockImplementation(async (path) => (paths.includes(path) ? 'ticket' : null))
  beforeEach(() => {
    fakeApi().newSession.form.mockResolvedValue({ choices: { model: 'opus' } } as never)
    workflow.config = {
      ...workflow.config!,
      epics: [{ id: 'hof', title: secret, description: secret, features: [] }]
    }
    workflow.snapshot = snapshot({
      features: [
        feature({ id: 'alpha', path: '.scratch/alpha', title: secret, hasSpec: true, epic: 'hof' }),
        feature({ id: 'beta', path: '.scratch/beta', title: 'Beta', hasSpec: true, epic: 'hof' })
      ]
    })
  })

  it('das Feature heißt wie sein Ordner, gestartet und im Dialog', async () => {
    closedAt('.scratch/alpha/spec.md')
    const template = file('rahmen', { prompt: 'B {{name}} {{ordner}} {{spezifikation}}' })
    await useWorkflowBoardStore().startBoardSession('alpha', { template })
    expect(started.mock.calls[0]).toEqual([
      expect.objectContaining({ name: 'alpha', prompt: expect.stringContaining('B alpha .scratch/alpha') }),
      { feature: 'alpha' }
    ])
    const opened = vi.spyOn(useNewSessionStore(), 'openDialog').mockReturnValue(undefined as never)
    await useWorkflowBoardStore().startBoardSession('alpha', { template, withOptions: true })
    expect(opened).toHaveBeenCalledWith(expect.objectContaining({ name: 'alpha' }))
    expect(JSON.stringify([started.mock.calls, opened.mock.calls])).not.toContain(secret)
  })

  it('das Epic nennt ein gesperrtes Feature nach dem Ordner, sich selbst nach der Kennung', async () => {
    closedAt('.scratch/alpha/spec.md', '.minimap/workflow.json')
    const template = file('epic', { prompt: 'E {{name}} {{beschreibung}} {{features}}' })
    await useWorkflowBoardStore().startEpicSession('hof', { template })
    const [request] = started.mock.calls[0]!
    expect(request).toMatchObject({ name: 'hof', prompt: expect.stringContaining('Beta') })
    expect(request).toMatchObject({ prompt: expect.stringContaining('alpha') })
    expect(JSON.stringify(started.mock.calls)).not.toContain(secret)
  })
})
