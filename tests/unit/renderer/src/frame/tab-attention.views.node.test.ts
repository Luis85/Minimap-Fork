/** Hinweise der Ansichten am Tab (oberflaechen-architektur/23). */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { m } from '@src/renderer/src/composables/use-i18n'
import { useTabNeeds } from '@src/renderer/src/composables/use-tab-attention'
import { single } from '@src/renderer/src/frame/layout'
import type { View } from '@src/renderer/src/frame/view-history'
import type { RegisteredView } from '@src/renderer/src/frame/view-register'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { sid } from '@tests/fakes/session-id'
import { probeManifest, userProbe } from '@tests/support/user-probe'
import { draftView } from './leave-probe.testutil'

const opened: View = {
  kind: 'open',
  layout: single('p1', { kind: 'session', id: sid('s1'), reading: false })
}
const reason = 'Freigabe offen'
const fields = { title: 'Probe', attention: reason }

beforeEach(() => {
  setActivePinia(createPinia())
  usePluginRegisterStore().connectUsers(() => [userProbe(probeManifest('probe'))])
})

function register(name: string, describe: NonNullable<RegisteredView['describe']>): void {
  const { view } = draftView('probe.feld', { name, regions: ['pane'] })
  usePluginRegisterStore().connectViews(() => [
    { id: 'probe', slots: {} as never, capabilities: {}, views: [{ ...view, describe }] }
  ])
}

it.each([
  { fall: 'Session unbekannt', sessions: [] },
  { fall: 'Sessions noch nicht geladen', sessions: undefined }
])('zeigt den Hinweis der Feldansicht auch ohne Sessiondaten ($fall)', ({ sessions }) => {
  register('session', () => fields)
  const of = useTabNeeds(() => sessions)
  expect(of(opened)).toEqual({ needs: 1, word: `${m().status.session['needs-you']}, ${reason}` })
})

it('übernimmt keinen Hinweis einer reinen Feldansicht an der Archivseite', () => {
  const describe = vi.fn(() => fields)
  register('archive', describe)
  const of = useTabNeeds(() => undefined)
  expect(of({ kind: 'archive' })).toEqual({ needs: 0, word: '' })
  expect(describe).not.toHaveBeenCalled()
})

it('verwendet dieselbe Antwort für Anzahl, Wort und Grund', () => {
  const describe = vi.fn(() => ({ title: 'Probe' })).mockReturnValueOnce(fields)
  register('session', describe)
  const of = useTabNeeds(() => undefined)
  expect(of(opened)).toEqual({ needs: 1, word: `${m().status.session['needs-you']}, ${reason}` })
  expect(describe).toHaveBeenCalledTimes(1)
})
