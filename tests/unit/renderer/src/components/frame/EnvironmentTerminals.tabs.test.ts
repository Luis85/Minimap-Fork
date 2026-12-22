import '../terminal/terminal-pane.testutil'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { shallowReactive } from 'vue'
import EnvironmentTerminals from '@src/renderer/src/components/frame/EnvironmentTerminals.vue'
import type { Content } from '@src/renderer/src/frame/layout'
import { useTerminalsStore } from '@src/renderer/src/stores/terminals'
import { useViewStore } from '@src/renderer/src/stores/view'
import { sid } from '@tests/fakes/session-id'
import { mountWithApp } from '@tests/unit/mount'

// Ein Wechsel des Tabs startet kein `attach` (app-rahmen/94, Kriterium 2): Die Terminals leben im Parkplatz von
// `EnvironmentTerminals`, nicht im Feld. Ein Feld, das abgehängt wird, gibt nur seine Bühne her; das Terminal zieht
// dorthin um, wo es gerade steht (Feld vorn, Kachel, Seitenleiste), sonst bleibt es im Parkplatz und hängt weiter an.

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
})
afterEach(() => {
  vi.useRealTimers()
})

const terminal = (id: string): Content => ({ kind: 'session', id: sid(id), reading: false })

it('ein Wechsel zwischen Workspace-Tabs mit Terminals startet kein neues attach; das Terminal zieht in die Bühne', async () => {
  const paneStages = shallowReactive(new Map<string, HTMLElement>())
  const { wrapper, api } = mountWithApp(EnvironmentTerminals, {
    props: { tileSlots: new Map(), shellSlots: new Map(), paneStages, sidebarStage: undefined },
    api: { terminal: { attach: () => Promise.resolve({ ok: true, attached: true }) } },
    stubs: { teleport: false },
    attach: true
  })
  const stageOf = new Map<string, HTMLElement>()
  try {
    const view = useViewStore()
    const terminals = useTerminalsStore()
    terminals.follow()
    await view.showWorkspace()
    await view.open(terminal('a'))
    const first = view.frontTab!.id
    await view.newWorkspaceTab()
    await view.open(terminal('b'))
    const second = view.frontTab!.id
    // Wie `LayoutPane`: Nur die Felder des vorderen Tabs haben eine Bühne.
    const mountStages = () => {
      paneStages.clear()
      for (const pane of view.panes) {
        const stage = stageOf.get(pane.id) ?? document.body.appendChild(document.createElement('div'))
        stageOf.set(pane.id, stage)
        paneStages.set(pane.id, stage)
      }
    }
    mountStages()
    await vi.advanceTimersByTimeAsync(500)
    await flushPromises()
    const attaches = api.terminal.attach.mock.calls.length
    expect(attaches).toBe(2)
    for (let round = 0; round < 3; round++) {
      for (const tab of [first, second]) {
        await view.showTab(tab)
        mountStages()
        await vi.advanceTimersByTimeAsync(200)
        await flushPromises()
        const shown = view.panes[0]!.id
        expect(stageOf.get(shown)!.querySelector('.terminal-host')).not.toBeNull()
      }
    }
    expect(api.terminal.attach).toHaveBeenCalledTimes(attaches)
    expect(api.terminal.detach).not.toHaveBeenCalled()
    expect(terminals.openIds).toEqual([sid('a'), sid('b')])
    // Das Terminal des Tabs dahinter steht im Parkplatz, nicht in der Bühne seines abgehängten Feldes.
    const behind = view.paneOfTerminal(sid('a'))!
    expect(stageOf.get(behind)!.querySelector('.terminal-host')).toBeNull()
    expect(wrapper.element.querySelectorAll('.terminal-host')).toHaveLength(1)
  } finally {
    wrapper.unmount()
    for (const stage of stageOf.values()) stage.remove()
  }
})
