import { xterm } from '../terminal/terminal-pane.testutil'
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { shallowReactive } from 'vue'
import EnvironmentTerminals from '@src/renderer/src/components/frame/EnvironmentTerminals.vue'
import { useShowAlone } from '@src/renderer/src/composables/use-show-alone'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { session } from '@tests/unit/builders'
import { openTerminal } from '@tests/fakes/terminal-id'
import { single, type Content } from '@src/renderer/src/frame/layout'
import { useTerminalsStore } from '@src/renderer/src/stores/terminals'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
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

/** Der Parkplatz mit Bühnen wie `LayoutPane`: Nur die Felder des vorderen Tabs haben eine (`mountStages`). */
function mountTerminals() {
  const paneStages = shallowReactive(new Map<string, HTMLElement>())
  const { wrapper, api } = mountWithApp(EnvironmentTerminals, {
    props: { tileSlots: new Map(), shellSlots: new Map(), paneStages, sidebarStage: undefined },
    api: { terminal: { attach: () => Promise.resolve({ ok: true, attached: true }) } },
    stubs: { teleport: false },
    attach: true
  })
  const stageOf = new Map<string, HTMLElement>()
  const view = useViewStore()
  const terminals = useTerminalsStore()
  terminals.follow()
  const mountStages = () => {
    paneStages.clear()
    for (const pane of view.panes) {
      const stage = stageOf.get(pane.id) ?? document.body.appendChild(document.createElement('div'))
      stageOf.set(pane.id, stage)
      paneStages.set(pane.id, stage)
    }
  }
  const settle = async (ms: number) => {
    mountStages()
    await vi.advanceTimersByTimeAsync(ms)
    await flushPromises()
  }
  const unmount = () => {
    wrapper.unmount()
    for (const stage of stageOf.values()) stage.remove()
  }
  return { wrapper, api, view, terminals, stageOf, settle, unmount }
}

it.each([false, true])(
  'öffnet eine gehaltene PTY aus der Liste nur im zuständigen Fenster (anderes Fenster: %s)',
  async (elsewhere) => {
    const { api, terminals, settle, unmount } = mountTerminals()
    try {
      const held = session({ kind: 'terminal', location: 'app', status: 'running', detached: true, title: 'Gemini' })
      const inventory = useSessionsStore()
      inventory.sessions = [held]
      terminals.syncWithSessions(inventory.sessions)
      await settle(500)
      expect(api.terminal.attach).not.toHaveBeenCalled()

      // Zwischen Liste und Klick kann ein anderes Fenster die Session übernommen haben.
      api.terminal.showElsewhere.mockResolvedValue(elsewhere ? { permit: 7 } : false)
      api.terminal.focusElsewhere.mockResolvedValue(true)
      await useShowAlone().openSession(inventory.inRaster![0]!)
      await settle(500)
      expect(api.sessions.resume).not.toHaveBeenCalled()
      if (elsewhere) {
        expect(api.terminal.focusElsewhere).toHaveBeenCalledExactlyOnceWith(7)
        expect(api.terminal.attach).not.toHaveBeenCalled()
        expect(terminals.openIds).toEqual([])
        return
      }

      expect(api.terminal.attach).toHaveBeenCalledOnce()
      const request = api.terminal.attach.mock.calls[0]![0]
      const connection = request.connection!
      expect(request.sessionId).toBe(held.id)
      const terminalId = openTerminal(api, connection, 78, 'direct')
      api.emitFor('terminal.data', terminalId, { terminalId, connection, phase: 'replay', data: 'vorher' })
      api.emitFor('terminal.data', terminalId, { terminalId, connection, phase: 'live', data: 'weiter' })
      expect(xterm.instances[0]?.written).toEqual(['vorher', 'weiter'])
      expect(api.terminal.write).not.toHaveBeenCalled()
    } finally {
      unmount()
    }
  }
)

it('ein Wechsel zwischen Workspace-Tabs mit Terminals startet kein neues attach; das Terminal zieht in die Bühne', async () => {
  const { wrapper, api, view, terminals, stageOf, settle, unmount } = mountTerminals()
  try {
    await useViewTabsStore().showWorkspace()
    await useViewOpenStore().open(terminal('a'))
    const first = useViewTabsStore().frontTab!.id
    await useViewTabsStore().newWorkspaceTab()
    await useViewOpenStore().open(terminal('b'))
    const second = useViewTabsStore().frontTab!.id
    await settle(500)
    const attaches = api.terminal.attach.mock.calls.length
    expect(attaches).toBe(2)
    for (let round = 0; round < 3; round++) {
      for (const tab of [first, second]) {
        await useViewTabsStore().showTab(tab)
        await settle(200)
        const shown = view.panes[0]!.id
        expect(stageOf.get(shown)!.querySelector('.terminal-host')).not.toBeNull()
      }
    }
    expect(api.terminal.attach).toHaveBeenCalledTimes(attaches)
    expect(api.terminal.detach).not.toHaveBeenCalled()
    expect(terminals.openIds).toEqual([sid('a'), sid('b')])
    // Das Terminal des Tabs dahinter steht im Parkplatz, nicht in der Bühne seines abgehängten Feldes.
    const behind = useViewTabsStore().paneOfTerminal(sid('a'))!
    expect(stageOf.get(behind)!.querySelector('.terminal-host')).toBeNull()
    expect(wrapper.element.querySelectorAll('.terminal-host')).toHaveLength(1)
  } finally {
    unmount()
  }
})

it('ein gespeicherter Workspace mit dem Terminal eines anderen Tabs: Es zieht in sein neues Feld um, ohne attach', async () => {
  const { api, terminals, stageOf, settle, unmount } = mountTerminals()
  try {
    await useViewTabsStore().showWorkspace()
    await useViewOpenStore().open(terminal('a'))
    const before = useViewTabsStore().paneOfTerminal(sid('a'))!
    await settle(500)
    expect(api.terminal.attach).toHaveBeenCalledOnce()
    expect(await useViewTabsStore().openWorkspaceTab('w1', single('p1', terminal('a')))).toBe(true)
    await settle(200)
    const moved = useViewTabsStore().paneOfTerminal(sid('a'))!
    expect(moved).not.toBe(before)
    expect(stageOf.get(moved)!.querySelector('.terminal-host')).not.toBeNull()
    expect(api.terminal.attach).toHaveBeenCalledOnce()
    expect(api.terminal.detach).not.toHaveBeenCalled()
    expect(terminals.openIds).toEqual([sid('a')])
  } finally {
    unmount()
  }
})

it('ein Feld mit Terminal zieht in einen anderen Workspace-Tab um, ohne attach (app-rahmen/100)', async () => {
  const { api, terminals, stageOf, settle, unmount } = mountTerminals()
  try {
    await useViewTabsStore().showWorkspace()
    await useViewOpenStore().open(terminal('a'))
    const target = useViewTabsStore().frontTab!.id
    await useViewTabsStore().newWorkspaceTab()
    await useViewOpenStore().open(terminal('b'))
    await useViewOpenStore().open(terminal('c'))
    const pane = useViewTabsStore().paneOfTerminal(sid('c'))!
    await settle(500)
    const attaches = api.terminal.attach.mock.calls.length
    expect(await useViewTabsStore().moveToTab(pane, target)).toBe(true)
    await settle(200)
    expect(useViewTabsStore().frontTab!.id).toBe(target)
    expect(useViewTabsStore().paneOfTerminal(sid('c'))).toBe(pane)
    expect(stageOf.get(pane)!.querySelector('.terminal-host')).not.toBeNull()
    expect(api.terminal.attach).toHaveBeenCalledTimes(attaches)
    expect(api.terminal.detach).not.toHaveBeenCalled()
    expect(terminals.openIds).toEqual([sid('a'), sid('b'), sid('c')])
  } finally {
    unmount()
  }
})
