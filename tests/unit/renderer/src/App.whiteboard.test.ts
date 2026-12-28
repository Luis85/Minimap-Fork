import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { deferred } from '@tests/support/deferred'
import { mountWithApp } from '@tests/unit/mount'
import App from '@src/renderer/src/App.vue'
import AskDialog from '@src/renderer/src/components/dialogs/AskDialog.vue'
import { useFollowers } from '@src/renderer/src/composables/use-followers'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { board as sketch, entry } from './components/whiteboard/WhiteboardHost.testutil'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWindowReloadStore } from '@src/renderer/src/stores/window-reload'
import { useOverlaysStore } from '@src/renderer/src/stores/overlays'
import { useWhiteboardStore } from '@src/renderer/src/stores/whiteboard'
// Kalte Übersetzung nicht im ersten Fall (infrastructure/24).
import '@src/renderer/src/components/whiteboard/WhiteboardHost.vue'

const EnvironmentView = defineComponent(() => () => h('input', { class: 'inside' }))

enableAutoUnmount(afterEach)
afterAll(() => vi.dynamicImportSettled())

async function mountApp(environment: { name: string; path: string } | null) {
  const mounted = mountWithApp(App, {
    attach: true,
    stubs: { EnvironmentView, ProjectSetup: true },
    api: {
      app: {
        environment: () => Promise.resolve(environment),
        claudeStatus: () => Promise.resolve({ state: 'ok' as const })
      },
      environments: { recent: () => Promise.resolve([]) },
      sessions: { overviews: () => Promise.resolve({}) },
      whiteboards: { list: () => Promise.resolve({ files: [], unreadable: [] }) }
    }
  })
  await flushPromises()
  await vi.dynamicImportSettled()
  await flushPromises()
  const toggle = mounted.wrapper.get('button[aria-label="Auf der App zeichnen"]')
  const app = mounted.wrapper.get<HTMLElement>('.app-view')
  const click = async () => {
    await toggle.trigger('click')
    await vi.dynamicImportSettled()
    await flushPromises()
  }
  return { ...mounted, toggle, app, click }
}

describe('Whiteboard im Fenster (app-whiteboards/02)', () => {
  it('der Umschalter steht links neben der Lupe, auch auf der Startseite; „Neues Whiteboard“ nur mit Ordner dazwischen', async () => {
    for (const environment of [null, { name: 'Nordlicht', path: '/p/Nordlicht' }]) {
      const { toggle, wrapper } = await mountApp(environment)
      const after = [toggle.element.nextElementSibling, toggle.element.nextElementSibling?.nextElementSibling]
      const names = after.map((element) => element?.getAttribute('aria-label'))
      if (environment) expect(names).toEqual(['Neues Whiteboard', 'Suchen'])
      else expect(names[0]).toBe('Suchen')
      expect(toggle.attributes('aria-pressed')).toBe('false')
      wrapper.unmount()
    }
  })

  it('legt das Whiteboard darüber, sperrt die App erst mit dem Stift und nimmt es wieder weg; der Fokus kehrt zurück', async () => {
    const { wrapper, toggle, app, click } = await mountApp({ name: 'Nordlicht', path: '/p/Nordlicht' })
    const field = wrapper.get<HTMLElement>('input.inside').element
    field.focus()
    await click()
    const surface = wrapper.get('section[aria-label="Auf der App zeichnen"]')
    expect(toggle.attributes('aria-pressed')).toBe('true')
    expect(app.element.inert).toBe(false)
    const search = wrapper.get<HTMLButtonElement>('button[aria-label="Suchen"]')
    expect(search.element.disabled).toBe(false)
    await wrapper.get('button[aria-label="Stift"]').trigger('click')
    await flushPromises()
    expect(app.element.inert).toBe(true)
    expect(search.element.disabled).toBe(true)
    expect(document.activeElement).toBe(surface.element)
    expect(wrapper.get('input.inside').element).toBe(field)

    // Eine Rückfrage steht in der App: Solange sie offen ist, sperrt nur sie.
    const overlays = useOverlaysStore()
    const menu = overlays.open('menu')
    await flushPromises()
    expect(app.element.inert).toBe(true)
    overlays.close(menu)
    const question = overlays.open('dialog')
    await flushPromises()
    expect(app.element.inert).toBe(false)
    overlays.close(question)
    await flushPromises()
    expect(app.element.inert).toBe(true)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(useWhiteboardStore().shown).toBe(false)
    expect(wrapper.find('section.whiteboard').exists()).toBe(false)
    expect(app.element.inert).toBe(false)
    expect(document.activeElement).toBe(field)
  })

  it.each([true, false])(
    'fragt auf der Startseite vor dem Neuladen auch nach Zeichnungen, Whiteboard offen: %s',
    async (open) => {
      const { api, wrapper, click } = await mountApp(null)
      await click()
      const board = useWhiteboardStore()
      const drawing = { strokes: [], notes: [{ id: 'n1', x: 1, y: 1, text: 'Notiz auf der Startseite' }] }
      board.draw('grid', drawing)
      if (!open) {
        board.close()
        await flushPromises()
      }

      const ask = async (id: number) => {
        api.emit('app.leaveForReload', id)
        api.emit('app.leaveRequested', id)
        await flushPromises()
        expect(api.app.checkingLeave).toHaveBeenCalledWith({ requestId: id })
        expect(api.app.answerLeave).not.toHaveBeenCalledWith(expect.objectContaining({ requestId: id }))
        const dialog = wrapper.get('dialog.ask-dialog')
        expect(dialog.text()).toContain('Zeichnungen auf der App sind nicht gespeichert.')
        return dialog.findAll('button')
      }

      const first = await ask(1)
      await first.find((button) => button.text() === 'Abbrechen')!.trigger('click')
      await flushPromises()
      expect(api.app.answerLeave).toHaveBeenCalledWith({ requestId: 1, allowed: false })
      expect(board.drawingOf('grid')?.board).toEqual(drawing)
      const second = await ask(2)
      await second.find((button) => button.text() === 'Verwerfen')!.trigger('click')
      await flushPromises()
      expect(api.app.answerLeave).toHaveBeenCalledWith({ requestId: 2, allowed: true })
      expect(api.app.answerLeave).toHaveBeenCalledTimes(2)
      expect(api.listeners('app.leaveRequested')).toBe(1)
      wrapper.unmount()
      expect(api.listeners('app.leaveRequested')).toBe(0)
      expect(api.listeners('app.leaveForReload')).toBe(0)
    }
  )

  it('nimmt vor dem Neuladen auch den Text aus dem offenen Notizfeld mit', async () => {
    const { api, wrapper, click } = await mountApp(null)
    await click()
    await wrapper.get('button[aria-label="Stift"]').trigger('click')
    await flushPromises()
    await wrapper.get('section.whiteboard').trigger('dblclick', { clientX: 5, clientY: 5 })
    await flushPromises()
    const field = wrapper.get('textarea[aria-label="Notiz"]')
    await field.setValue('Gerade getippt')
    expect(document.activeElement).toBe(field.element)
    api.emit('app.leaveForReload', 4)
    api.emit('app.leaveRequested', 4)
    await flushPromises()
    expect(api.app.answerLeave).not.toHaveBeenCalled()
    const dialog = wrapper.get('dialog.ask-dialog')
    await dialog
      .findAll('button')
      .find((button) => button.text() === 'Abbrechen')!
      .trigger('click')
    await flushPromises()
    expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 4, allowed: false })
    expect(wrapper.get('section.whiteboard').text()).toContain('Gerade getippt')
  })

  it('widerruft die Zustimmung zum Neuladen, wenn noch eine Notiz dazukommt', async () => {
    const { api, wrapper, click } = await mountApp(null)
    await click()
    await wrapper.get('button[aria-label="Stift"]').trigger('click')
    useWhiteboardStore().draw('grid', { strokes: [], notes: [{ id: 'vorher', x: 1, y: 1, text: 'Vorher' }] })
    api.emit('app.leaveForReload', 5)
    api.emit('app.leaveRequested', 5)
    await flushPromises()
    const dialog = wrapper.get('dialog.ask-dialog')
    await dialog
      .findAll('button')
      .find((button) => button.text() === 'Verwerfen')!
      .trigger('click')
    await flushPromises()
    expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 5, allowed: true })

    await wrapper.get('section.whiteboard').trigger('dblclick', { clientX: 9, clientY: 9 })
    await flushPromises()
    const note = wrapper.get<HTMLTextAreaElement>('textarea[aria-label="Notiz"]')
    await note.setValue('Nach der Zustimmung')
    expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 5, allowed: false })
    note.element.blur()
    await flushPromises()
    expect(wrapper.get('section.whiteboard').text()).toContain('Nach der Zustimmung')
    expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 5, allowed: false })
  })

  it('zieht die frühe Zustimmung der Startseite zurück, ehe die erste Zeichnung entsteht', async () => {
    const { api, click } = await mountApp(null)
    expect(api.listeners('app.leaveRequested')).toBe(0)
    api.emit('app.leaveForReload', 6)
    api.emit('app.leaveRequested', 6)
    await flushPromises()
    await click()
    expect(api.app.answerLeave).toHaveBeenLastCalledWith({ requestId: 6, allowed: false })
    expect(api.listeners('app.leaveForReload')).toBe(1)
    expect(api.listeners('app.leaveRequested')).toBe(1)
  })

  it('lässt die Startseite ohne eigene Zeichnung ohne Rückfrage neu laden', async () => {
    const { api, wrapper, click } = await mountApp(null)
    // Vor der ersten Benutzung braucht es keine Wächter. Der Client beantwortet die Frage selbst.
    expect(api.listeners('app.leaveRequested')).toBe(0)
    await click()
    await click()
    api.emit('app.leaveForReload', 3)
    api.emit('app.leaveRequested', 3)
    await flushPromises()
    expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 3, allowed: true })
    expect(wrapper.find('dialog.ask-dialog').exists()).toBe(false)
  })
})

describe('Erstes Whiteboard nach der Zustimmung zum Beenden', () => {
  // Das Fenster hat zugestimmt, ein anderes wird noch gefragt. Erst jetzt lädt die App das Whiteboard.
  async function afterApproval(open = 'Neues Whiteboard') {
    const project = defineComponent(() => {
      const editing = useEditingStore()
      useViewStore()
      useFollowers([editing, useWindowReloadStore()])
      return () => editing.asking && h(AskDialog, { ask: editing.asking, key: editing.asking.id })
    })
    const { api, wrapper } = mountWithApp(App, {
      attach: true,
      stubs: { EnvironmentView: project, ProjectSetup: true },
      api: {
        app: {
          environment: async () => ({ name: 'Nordlicht', path: '/p/Nordlicht' }),
          claudeStatus: async () => ({ state: 'ok' as const })
        },
        environments: { recent: async () => [] },
        sessions: { overviews: async () => ({}) },
        whiteboards: { list: async () => ({ files: [], unreadable: [] }) }
      }
    })
    await flushPromises()
    await vi.dynamicImportSettled()
    expect(api.listeners('app.leaveRequested')).toBe(1)
    api.emit('app.leaveRequested', 1)
    await flushPromises()
    const yes = { requestId: 1, allowed: true }
    const no = { requestId: 1, allowed: false }
    const answers = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)
    expect(answers()).toEqual([yes])
    await wrapper.get(`button[aria-label="${open}"]`).trigger('click')
    await vi.dynamicImportSettled()
    await flushPromises()
    const surface = wrapper.get<HTMLElement>('section.whiteboard')
    expect(answers()).toEqual([yes])
    async function draw() {
      surface.element.setPointerCapture ??= () => {}
      await surface.trigger('pointerdown', { button: 0, clientX: 0, clientY: 0 })
      await surface.trigger('pointermove', { clientX: 60, clientY: 40 })
      await surface.trigger('pointerup')
    }
    const choose = async (label: string) => {
      const dialog = wrapper.get('dialog.ask-dialog')
      await dialog
        .findAll('button')
        .find((button) => button.text() === label)!
        .trigger('click')
      await flushPromises()
    }
    return { api, wrapper, surface, draw, choose, answers, yes, no }
  }

  it('der erste Strich widerruft das Ja und bleibt bis zur nächsten Entscheidung erhalten', async () => {
    const { api, draw, answers, yes, no, choose } = await afterApproval()
    await draw()
    expect(useWhiteboardStore().boardOf('blank')?.strokes).toHaveLength(1)
    expect(answers()).toEqual([yes, no])
    api.emit('app.leaveRequested', 2)
    await flushPromises()
    expect(api.app.checkingLeave).toHaveBeenCalledWith({ requestId: 2 })
    await choose('Verwerfen')
    expect(answers()).toEqual([yes, no, { requestId: 2, allowed: true }])
    await draw()
    expect(answers().at(-1)).toEqual({ requestId: 2, allowed: false })
  })

  it('die erste offene Notiz widerruft das Ja noch vor dem Fokuswechsel', async () => {
    const { api, wrapper, surface, answers, yes, no, choose } = await afterApproval()
    await surface.trigger('dblclick', { clientX: 5, clientY: 5 })
    await flushPromises()
    const field = wrapper.get<HTMLTextAreaElement>('textarea[aria-label="Notiz"]')
    expect(answers()).toEqual([yes])
    await field.setValue('Später')
    expect(document.activeElement).toBe(field.element)
    expect(useWhiteboardStore().boardOf('blank')).toBeUndefined()
    expect(answers()).toEqual([yes, no])
    api.emit('app.leaveRequested', 2)
    await flushPromises()
    await choose('Abbrechen')
    expect(answers()).toEqual([yes, no, { requestId: 2, allowed: false }])
    expect(useWhiteboardStore().boardOf('blank')?.notes[0]?.text).toBe('Später')
  })

  it('eine Zeichnung auf der App widerruft erst beim Speichern und meldet den Fehler beim nächsten Beenden', async () => {
    const { api, wrapper, surface, draw, answers, yes, no, choose } = await afterApproval('Auf der App zeichnen')
    await wrapper.get('button[aria-label="Stift"]').trigger('click')
    await draw()
    expect(answers()).toEqual([yes])
    const writing = deferred<{ reason: 'no-space' }>()
    api.whiteboards.save.mockReturnValueOnce(writing.promise)
    await surface.trigger('keydown', { key: 's', ctrlKey: true })
    await flushPromises()
    expect(api.whiteboards.save).toHaveBeenCalledOnce()
    expect(answers()).toEqual([yes, no])
    api.emit('app.leaveRequested', 2)
    await flushPromises()
    expect(answers()).toEqual([yes, no])
    writing.resolve({ reason: 'no-space' })
    await flushPromises()
    expect(wrapper.get('dialog.ask-dialog').text()).toContain('Es ist kein Speicherplatz mehr frei.')
    await choose('Abbrechen')
    expect(answers()).toEqual([yes, no, { requestId: 2, allowed: false }])
  })
})

describe('Schließen, während eine andere Ansicht noch fragt oder sichert', () => {
  async function project() {
    const mounted = await mountApp({ name: 'Nordlicht', path: '/p/Nordlicht' })
    const editing = useEditingStore()
    useViewStore()
    editing.follow()
    const answers = () => mounted.api.app.answerLeave.mock.calls.map(([reply]) => reply.allowed)
    return { ...mounted, editing, answers }
  }

  it.each(['vorher', 'währenddessen', 'danach'])('die Sicherung der Seite scheitert %s', async (when) => {
    const { api, click, wrapper, editing, answers } = await project()
    useLeaveGuardsStore().registerLeaveGuard(
      'p1',
      async (request) => {
        request?.asking()
        return (await editing.askUnsaved('Anderer Entwurf')) === 'discard'
      },
      () => true
    )
    await click()
    await wrapper.get('button[aria-label="Stift"]').trigger('click')
    useWhiteboardStore().draw('{"kind":"grid"}', sketch('A'))
    const writing = deferred<{ reason: 'no-space' }>()
    api.whiteboards.save.mockReturnValueOnce(writing.promise)
    await wrapper.get('section.whiteboard').trigger('keydown', { key: 's', ctrlKey: true })
    await flushPromises()
    expect(api.whiteboards.save).toHaveBeenCalledOnce()
    async function fail() {
      writing.resolve({ reason: 'no-space' })
      await flushPromises()
    }
    if (when === 'vorher') await fail()
    api.emit('app.leaveRequested', 1)
    await flushPromises()
    expect(editing.asking?.message).toContain('Anderer Entwurf')
    if (when === 'währenddessen') await fail()
    expect(answers()).toEqual([])
    editing.asking!.resolve('discard')
    await flushPromises()
    if (when === 'vorher') {
      expect(answers()).toEqual([true])
      return
    }
    expect(answers()).toEqual([])
    if (when === 'danach') await fail()
    expect(editing.asking?.detail).toBe('Es ist kein Speicherplatz mehr frei.')
    editing.asking!.resolve('cancel')
    await flushPromises()
    expect(answers()).toEqual([false])
  })

  it.each(['Seite', 'Datei vor dem Ja', 'Datei nach dem Ja'])('erstes Whiteboard im Fenster, %s', async (what) => {
    const { api, click, wrapper, editing, answers } = await project()
    const writing = deferred<boolean>()
    const save = vi.fn(() => writing.promise)
    editing.addLeaveCheck(
      async () => [{ save }],
      () => false,
      'revokes'
    )
    api.emit('app.leaveRequested', 1)
    await flushPromises()
    expect(save).toHaveBeenCalledOnce()
    const finish = async () => {
      writing.resolve(true)
      await flushPromises()
      expect(answers()).toEqual([true])
    }
    if (what === 'Datei nach dem Ja') await finish()
    const store = useWhiteboardStore()
    if (what === 'Seite') {
      await click()
      store.draw('{"kind":"grid"}', sketch('A'))
      await flushPromises()
      api.emit('app.unsavedQuestion', 2)
      expect(api.app.answerUnsaved).toHaveBeenCalledWith({ requestId: 2, unsaved: true })
      await finish()
      return
    }
    const file = entry('Skizze')
    api.whiteboards.listProject.mockResolvedValueOnce({ files: [file], unreadable: [] })
    api.whiteboards.open.mockResolvedValueOnce({ file, board: sketch('A') })
    await wrapper.get('button[aria-label="Neues Whiteboard"]').trigger('click')
    await vi.dynamicImportSettled()
    await flushPromises()
    await wrapper.get('button[aria-label="Whiteboard öffnen"]').trigger('click')
    await flushPromises()
    await wrapper.get('dialog .file').trigger('click')
    await flushPromises()
    expect(store.drawingOf('blank')?.saved?.file.name).toBe('Skizze')
    if (what === 'Datei vor dem Ja') await finish()
    expect(answers()).toEqual([true])
    store.draw('blank', sketch('A', 'B'))
    await flushPromises()
    expect(answers()).toEqual([true, false])
  })
})
