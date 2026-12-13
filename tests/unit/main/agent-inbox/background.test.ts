import { describe, expect, it, vi } from 'vitest'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fakeAppData } from '@tests/fakes/claude-data'
import { absolutePath } from '@src/shared/brands'
import type { InboxSnapshot } from '@src/shared/agent-inbox/model'
import type { InboxTrayActions } from '@src/main/ports/inbox-tray'
import { createInboxBackground } from '@src/main/agent-inbox/background'
import { createInboxDelivery } from '@src/main/agent-inbox/delivery-service'
import { fixtureRuntime, message, noReply, snapshot } from './delivery-fixture'

const root = absolutePath(join(tmpdir(), 'hintergrund'))
const id = 'inbox-a'
function setup() {
  const values: Record<string, unknown> = {}
  const data = fakeAppData()
  data.readChecked = () => ({ ok: true, value: values })
  data.setKey = (_file, key, value) => {
    values[key] = value
  }
  const startTurn = vi.fn(async function* () {
    yield noReply
  })
  const unwatch = vi.fn()
  let receive = (_snapshot: InboxSnapshot) => {}
  const lines: string[] = []
  const create = () =>
    createInboxDelivery({
      ...fixtureRuntime({ startTurn }),
      openJournal: async () => ({
        lines: [...lines],
        append: async (line) => {
          lines.push(line)
          return { ok: true }
        },
        close: async () => {}
      }),
      watchInbox: (_, listen) => {
        receive = listen
        return { dispose: unwatch, read: async () => snapshot([]) }
      },
      log: { error: vi.fn() }
    })
  const delivery = create()
  const dispose = vi.fn()
  const update = vi.fn()
  const tray = vi.fn((_actions: InboxTrayActions) => ({ dispose, update }))
  const parts = { delivery, data, tray, open: vi.fn(), quit: vi.fn() }
  const background = createInboxBackground(parts)
  return {
    background,
    values,
    parts,
    dispose,
    update,
    startTurn,
    unwatch,
    create,
    send: () => receive({ ...snapshot([message(1)]), revision: 2 })
  }
}

describe('Ausführung ohne Umgebungsfenster', () => {
  it('ignoriert fehlende und ungültige Einwilligung und bereits gelieferte Ereignisse nach Fensterschluss', async () => {
    const { background, parts, send, startTurn, unwatch, values } = setup()
    expect(background.apply(root, id)).toBe('off')
    values[id] = 'true'
    expect(background.apply(root, id)).toBe('off')
    const window = parts.delivery.subscribe(root, vi.fn())
    window.dispose()
    send()
    await parts.delivery.shutdown()
    expect(startTurn).not.toHaveBeenCalled()
    expect(parts.tray).not.toHaveBeenCalled()
    expect(unwatch).toHaveBeenCalledOnce()
  })

  it('behält eine Beobachtung je bestätigtem Stamm, stoppt global und bleibt beim Wiederöffnen pausiert', async () => {
    const { background, parts, create, send, startTurn, dispose, unwatch, update } = setup()
    const window = parts.delivery.subscribe(root, vi.fn())
    expect(background.apply(root, id, true)).toBe('on')
    expect(background.apply(root, id)).toBe('on')
    window.dispose()
    expect(unwatch).not.toHaveBeenCalled()
    expect(parts.tray).toHaveBeenCalledOnce()
    await parts.delivery.read(root)
    send()
    await vi.waitFor(() => expect(startTurn).toHaveBeenCalledOnce())
    const actions = parts.tray.mock.calls[0]![0]
    actions.open()
    expect(parts.open).toHaveBeenCalledOnce()
    expect(await actions.emergency()).toBe(true)
    expect((await parts.delivery.read(root)).settings.paused).toBe(true)
    expect(update).toHaveBeenCalledWith({ roots: 1, paused: 1, running: 0 })
    actions.quit()
    expect(parts.quit).toHaveBeenCalledOnce()
    background.dispose()
    expect(dispose).toHaveBeenCalledOnce()
    await parts.delivery.shutdown()
    const delivery = create()
    const restart = createInboxBackground({ ...parts, delivery })
    expect(restart.apply(root, 'anderer-stamm')).toBe('off')
    expect(restart.apply(root, id)).toBe('on')
    expect((await delivery.read(root)).settings.paused).toBe(true)
    send()
    expect(restart.apply(root, id, false)).toBe('off')
    expect(restart.active()).toBe(false)
    expect(dispose).toHaveBeenCalledTimes(2)
    await delivery.shutdown()
    expect(startTurn).toHaveBeenCalledOnce()
  })

  it('beginnt ohne verfügbaren Systemstatus oder bei fehlgeschlagenem Speichern keine Ausführung', async () => {
    const { parts, dispose, unwatch } = setup()
    const unavailable = createInboxBackground({ ...parts, tray: () => undefined })
    expect(unavailable.apply(root, id, true)).toBe('unavailable')
    parts.data.setKey = vi.fn()
    const refused = createInboxBackground(parts)
    expect(refused.apply(root, id, true)).toBe('unavailable')
    expect(refused.active()).toBe(false)
    expect(dispose).toHaveBeenCalledOnce()
    expect(unwatch).not.toHaveBeenCalled()
    await parts.delivery.shutdown()
  })
})
