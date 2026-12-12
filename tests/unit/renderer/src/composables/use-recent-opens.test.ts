import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import { recentOpensFollower } from '@src/renderer/src/composables/use-recent-opens'
import { useRecentItemsStore } from '@src/renderer/src/stores/recent-items'
import { useTerminalsStore } from '@src/renderer/src/stores/terminals'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { session, snapshot, ticket } from '@tests/unit/builders'
import { sid } from '@tests/fakes/session-id'
import { fakeApi } from '../../../api-module'

function follow() {
  setActivePinia(createPinia())
  recentOpensFollower().follow()
  const noted = () => fakeApi().recent.note.mock.calls.map(([opened]) => opened)
  return { noted, recent: useRecentItemsStore() }
}

describe('recentOpensFollower (suche/05, Q24)', () => {
  it('zählt das Öffnen von Sessions, auch daneben, in einem Feld und im Vollbild', () => {
    const { noted } = follow()
    const terminals = useTerminalsStore()
    void terminals.openSession(session({ id: 's1' }))
    terminals.openSessionBeside(sid('s2'))
    terminals.openSessionInto('p1', sid('s3'))
    terminals.openSessionAt({ pane: 'p1', edge: 'right' }, sid('s4'))
    void terminals.switchSession(session({ id: 's5' }))
    expect(noted()).toEqual(['s1', 's2', 's3', 's4', 's5'].map((id) => ({ kind: 'session', id })))
  })

  it('zählt Datei, Ticket und Feature; ein Ticket öffnet sein Board, ohne dass das Feature zählt', () => {
    const { noted, recent } = follow()
    const path = '.scratch/alpha/issues/01-ticket.md'
    useWorkflowStateStore().snapshot = snapshot({ tickets: [ticket({ path, feature: 'alpha' })] })
    void useViewStore().showFile('docs/plan.md')
    useWorkflowNavigationStore().openTicket(path)
    useWorkflowNavigationStore().showBoard('alpha')
    expect(noted()).toEqual([
      { kind: 'file', id: 'docs/plan.md' },
      { kind: 'ticket', id: path },
      { kind: 'feature', id: 'alpha' }
    ])
    expect(recent.items.map(({ kind }) => kind)).toEqual(['feature', 'ticket', 'file'])
  })

  it('Zurück und Navigieren ohne ausdrückliches Öffnen zählen nicht', async () => {
    const { noted } = follow()
    useTerminalsStore().back()
    await useViewStore().navigate({ type: 'grid' })
    expect(noted()).toEqual([])
  })
})
