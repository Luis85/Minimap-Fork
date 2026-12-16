import { describe, expect, it, vi } from 'vitest'
import { useInboxMoves, type MovesServices } from '@src/renderer/src/composables/use-inbox-moves'
import type { ListRow } from '@src/renderer/src/agent-inbox/lists'
import type { InboxRow } from '@src/renderer/src/agent-inbox/threads'

function row(key: string, extra: Partial<ListRow> = {}): ListRow {
  return { key, thread: { id: key, lifecycle: 'active', messages: [] }, ...extra } as unknown as ListRow
}

function setup(options: { filter?: 'needs' | 'all'; rows?: InboxRow[] } = {}) {
  const services = {
    configure: vi.fn(),
    changeFilter: vi.fn(),
    select: vi.fn(async (_row: ListRow) => undefined),
    back: vi.fn(async () => undefined),
    end: vi.fn(),
    create: vi.fn()
  } satisfies MovesServices
  const moves = useInboxMoves(
    {
      root: () => null,
      ready: () => true,
      tab: () => 'messages',
      filter: () => options.filter ?? 'all',
      rows: () => options.rows ?? [],
      needs: () => [row('n1'), row('n2')],
      visible: () => [row('a'), row('b'), row('c')],
      selected: () => 'b'
    },
    services
  )
  return { moves, services }
}

describe('useInboxMoves: Tasten und Sprünge der Inbox-Ansicht (technik/249)', () => {
  it('Pfeile wählen den Nachbarn in der sichtbaren Liste, am Rand nichts', async () => {
    const { moves, services } = setup()
    moves.run('ArrowDown')
    moves.run('ArrowUp')
    await Promise.resolve()
    expect(services.select.mock.calls.map(([next]) => next.key)).toEqual(['c', 'a'])
    expect(services.changeFilter).not.toHaveBeenCalled()
  })

  it('j wechselt in den Filter „Braucht dich“ und wählt dort den ersten Eintrag', async () => {
    const { moves, services } = setup()
    moves.run('j')
    await Promise.resolve()
    expect(services.changeFilter).toHaveBeenCalledWith('needs')
    expect(services.select).toHaveBeenCalledWith(expect.objectContaining({ key: 'n1' }))
  })

  it('k ohne Vorgänger in „Braucht dich“ wählt nichts', async () => {
    const { moves, services } = setup({ filter: 'needs' })
    moves.run('k')
    await Promise.resolve()
    expect(services.select).not.toHaveBeenCalled()
  })

  it('n legt an, Escape geht zurück, Ende springt ans Ende, f schließt Chat und Details', () => {
    const { moves, services } = setup()
    moves.run('n')
    moves.run('Escape')
    moves.run('End')
    moves.run('f')
    expect(services.create).toHaveBeenCalledOnce()
    expect(services.back).toHaveBeenCalledOnce()
    expect(services.end).toHaveBeenCalledOnce()
    expect(services.configure).toHaveBeenCalledWith({ conversation: false, details: false })
  })

  it('ein Auftrag öffnet seinen Chat im passenden Filter mit der Nachricht als Ziel', async () => {
    const archived = {
      thread: { id: 't1', lifecycle: 'archived', messages: [{ id: 'm1', schemaVersion: 2 }] }
    } as unknown as InboxRow
    const { moves, services } = setup({ rows: [archived] })
    await moves.openJob('t1', 'm1')
    expect(services.changeFilter).toHaveBeenCalledWith('archive')
    expect(services.select).toHaveBeenCalledWith(expect.objectContaining({ key: 't1', target: 'm1' }))
  })

  it('ein unbekannter Auftrag ändert nichts', async () => {
    const { moves, services } = setup()
    await moves.openJob('fehlt', 'm1')
    expect(services.changeFilter).not.toHaveBeenCalled()
    expect(services.select).not.toHaveBeenCalled()
  })
})
