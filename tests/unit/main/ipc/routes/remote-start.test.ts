// Vom Handy gestartete native Sessions (remote-control/10): was der Hauptprozess selbst prüft und was das Fenster sieht.
import { describe, expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { startNative } from '@src/main/ipc/routes/start-native'
import { setup } from './native-harness'

const root = absolutePath('/root')

describe('Beleg: ohne Fenster, das fragt', () => {
  it('legt der Hauptprozess einen Chat an und startet ihn, und das offene Fenster erfährt davon ohne Neuladen', async () => {
    const { sessions, call, a } = setup('complete')
    expect(await call(native.overview, undefined, a)).toMatchObject({ sessions: [] })
    a.send.mockClear()

    const opened = await sessions.open(root)
    if ('reason' in opened) throw Error(opened.reason)
    const { sessionId } = opened.value.snapshot
    const found = sessions.find(root, sessionId)
    if ('reason' in found) throw Error(found.reason)
    const options = { model: 'm', effort: null, profile: 'read-only' as const }
    const draft = { sessionId, commandId: 'eins', options, prompt: 'Vom Handy', references: [] }
    expect(await startNative(found.value, draft, undefined, () => true)).toHaveProperty('value')

    await expect
      .poll(() => a.send.mock.calls.at(-1))
      .toMatchObject([
        native.overviewChanged.channel,
        { sessions: [{ id: sessionId, title: 'Vom Handy', kind: 'native' }] }
      ])
  })
})
