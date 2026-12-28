/** Eine Rücknahme während des Schreibens muss auch über die Wächter einer abgehängten Vorschau erhalten bleiben. */
import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { mountWithApp } from '@tests/unit/mount'
import LayoutArea from '@src/renderer/src/components/frame/LayoutArea.vue'
import { AUTO_SAVE_DELAY_MS } from '@src/renderer/src/preview/auto-saver'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { text } from './file-preview.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)
afterEach(() => vi.useRealTimers())

const path = 'c.txt'
const exits = ['Tab dahinter', 'Tab vorn', 'Feld', 'Fenster', 'Workspace'] as const
type Exit = (typeof exits)[number]

async function undoDuringWrite(autoSave: boolean) {
  const { wrapper, api } = mountWithApp(LayoutArea, { props: { sessions: [] }, stubs: { EdgeDropZones: true } })
  const editing = useEditingStore()
  const view = useViewStore()
  const tabs = useViewTabsStore()
  useSettingsStore().set('autoSave', autoSave)
  await tabs.showWorkspace()
  await useViewOpenStore().open({ kind: 'file', path })
  expect(tabs.frontTab?.kind).toBe('workspace')
  const tab = tabs.frontTab!.id
  const pane = tabs.paneOfFile(path)!
  await flushPromises()
  api.emit('preview.update', { slot: pane, path, preview: text('x') })
  await flushPromises()
  const disk = { text: 'x', hash: 'h1' }
  const first = deferred<boolean>()
  api.preview.save.mockImplementation(async (request) => {
    const allowed = disk.hash !== 'h1' || (await first.promise)
    if (request.expectedHash !== disk.hash) return { ok: false, reason: 'changed', message: 'Geändert' }
    if (!allowed) return { ok: false, reason: 'failed', message: 'Fehler' }
    disk.text = request.text
    disk.hash = disk.hash === 'h1' ? 'h2' : 'h3'
    return { ok: true, hash: disk.hash }
  })
  vi.useFakeTimers()
  const area = wrapper.get('textarea')
  await area.setValue('EINS')
  if (autoSave) await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)
  else api.emit('app.commandRequested', 'save')
  await flushPromises()
  expect(api.preview.save).toHaveBeenCalledWith({ path, text: 'EINS', expectedHash: 'h1', overwrite: false })
  await area.setValue('x')
  const finish = async (ok = true) => {
    first.resolve(ok)
    await flushPromises()
  }
  async function behind(wait = true) {
    await tabs.newWorkspaceTab()
    await flushPromises()
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(editing.asking).toBeUndefined()
    if (wait) await finish()
  }
  function leave(exit: Exit) {
    if (exit === 'Feld') return view.navigate({ type: 'close-pane', pane })
    if (exit === 'Workspace') return view.switchWorkspace(undefined)
    if (exit === 'Fenster') return editing.confirmLeave('all')
    return tabs.closeTab(tab)
  }
  async function showAgain(receive = true) {
    await tabs.showTab(tab)
    await flushPromises()
    if (receive) api.emit('preview.update', { slot: pane, path, preview: text(disk.text, disk.hash) })
    await flushPromises()
  }
  return { wrapper, editing, disk, finish, leave, api, behind, showAgain, pane }
}

it.each(exits)('Automatik sichert die Rücknahme ohne Frage beim Verlassen über %s', async (exit) => {
  const { editing, disk, finish, leave, api, behind } = await undoDuringWrite(true)
  if (exit === 'Tab dahinter') await behind()
  const left = leave(exit)
  await flushPromises()
  expect(editing.asking).toBeUndefined()
  await finish()
  expect(await left).toBe(true)
  expect(api.preview.save).toHaveBeenCalledTimes(2)
  expect(disk.text).toBe('x')
})

for (const choice of ['save', 'cancel'] as const) {
  const answer = choice === 'save' ? 'Speichern' : 'Abbrechen'
  it.each(exits)(`fragt nach Cmd+S beim Verlassen über %s und beachtet „${answer}“`, async (exit) => {
    const { wrapper, editing, disk, finish, leave, behind, showAgain } = await undoDuringWrite(false)
    if (exit === 'Tab dahinter') await behind()
    const left = leave(exit)
    await flushPromises()
    expect(editing.asking?.message).toContain(path)
    editing.asking!.resolve(choice)
    await finish()
    expect(await left).toBe(choice === 'save')
    if (choice === 'save') {
      expect(disk.text).toBe('x')
    } else {
      expect(disk.text).toBe('EINS')
      expect(editing.hasUnsaved()).toBe(true)
      if (exit === 'Tab dahinter') await showAgain()
      await flushPromises()
      expect(wrapper.get('textarea').element.value).toBe('x')
    }
  })
}

it('zeigt den Stern und sichert ohne weitere Eingabe nach einer abgelaufenen Frist nach', async () => {
  const { wrapper, api, finish, disk } = await undoDuringWrite(true)
  expect(wrapper.get('.preview-name .dirty').text()).toBe('*')
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
  expect(api.preview.save).toHaveBeenCalledOnce()
  await finish()
  expect(api.preview.save).toHaveBeenCalledTimes(2)
  expect(disk.text).toBe('x')
  expect(wrapper.find('.dirty').exists()).toBe(false)
})

it('fragt nach gescheitertem Schreiben des zurückgenommenen Texts nicht mehr', async () => {
  const { wrapper, editing, finish, leave, disk } = await undoDuringWrite(false)
  await finish(false)
  expect(wrapper.find('.dirty').exists()).toBe(false)
  expect(editing.hasUnsaved()).toBe(false)
  expect(await leave('Tab vorn')).toBe(true)
  expect(disk.text).toBe('x')
})

it('behält die Rücknahme beim sofortigen Zurückwechseln bis zum Ende des Schreibens', async () => {
  const { wrapper, behind, showAgain, disk, finish, api } = await undoDuringWrite(true)
  await behind(false)
  await showAgain()
  expect(wrapper.get('.preview-name .dirty').text()).toBe('*')
  await finish()
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)
  expect(api.preview.save).toHaveBeenLastCalledWith({ path, text: 'x', expectedHash: 'h2', overwrite: false })
  expect(disk.text).toBe('x')
  expect(wrapper.find('.dirty').exists()).toBe(false)
})

it('wartet nach zweifachem Zurückwechseln mit dem manuellen Sichern und lässt einen Fehler ohne Änderung zurück', async () => {
  const { wrapper, behind, showAgain, disk, finish, api, editing } = await undoDuringWrite(false)
  await behind(false)
  await showAgain()
  await behind(false)
  await showAgain()
  expect(editing.hasUnsaved()).toBe(true)
  api.emit('app.commandRequested', 'save')
  await flushPromises()
  expect(api.preview.save).toHaveBeenCalledOnce()
  await finish(false)
  expect(editing.hasUnsaved()).toBe(false)
  expect(wrapper.get('textarea').element.value).toBe('x')
  expect(api.preview.save).toHaveBeenCalledOnce()
  expect(disk.text).toBe('x')
})

it('sichert die Rücknahme auch nach der Rückkehr in den inzwischen fertig geschriebenen Tab', async () => {
  const { behind, showAgain, disk, wrapper } = await undoDuringWrite(true)
  await behind()
  await showAgain()
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)
  expect(wrapper.get('textarea').element.value).toBe('x')
  expect(disk.text).toBe('x')
})

it('beendet das Fenster erst nach dem Nachsichern', async () => {
  const { editing, api, finish, disk } = await undoDuringWrite(true)
  editing.follow()
  api.emit('app.leaveRequested', 42)
  await flushPromises()
  expect(api.app.answerLeave).not.toHaveBeenCalled()
  await finish()
  expect(api.app.answerLeave).toHaveBeenCalledWith({ requestId: 42, allowed: true })
  expect(disk.text).toBe('x')
})

it('überschreibt einen fremden Stand nach der Rückkehr ins Feld auch mit weiterer Eingabe nicht', async () => {
  const { behind, showAgain, disk, wrapper, api, pane, finish, editing } = await undoDuringWrite(true)
  disk.text = 'FREMD'
  disk.hash = 'h3'
  api.emit('preview.update', { slot: pane, path, preview: text(disk.text, disk.hash) })
  await flushPromises()
  await behind(false)
  await showAgain()
  expect(wrapper.get('textarea').element.value).toBe('x')
  await wrapper.get('textarea').setValue('x DREI')
  await finish(false)
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)
  expect(disk.text).toBe('FREMD')
  expect(api.preview.save).toHaveBeenCalledOnce()
  expect(wrapper.get('textarea').element.value).toBe('x DREI')
  expect(editing.hasUnsaved()).toBe(true)
  expect(wrapper.text()).toContain('außerhalb')
})

it('behält nach abgelehntem Überschreiben die Rücknahme bis zur Meldung der fremden Änderung', async () => {
  const { editing, wrapper, api, disk, pane, finish } = await undoDuringWrite(false)
  disk.text = 'FREMD'
  disk.hash = 'h3'
  await finish()
  expect(editing.asking?.choices.map((choice) => choice.id)).toEqual(['overwrite', 'cancel'])
  editing.asking!.resolve('cancel')
  await flushPromises()
  expect(editing.hasUnsaved()).toBe(true)
  api.emit('preview.update', { slot: pane, path, preview: text(disk.text, disk.hash) })
  await flushPromises()
  expect(disk.text).toBe('FREMD')
  expect(wrapper.get('textarea').element.value).toBe('x')
  expect(editing.hasUnsaved()).toBe(true)
})

it('behält nach Tabwechsel und abgelehntem Überschreiben die Rücknahme vor der fremden Meldung', async () => {
  const { editing, wrapper, api, disk, pane, behind, showAgain, finish } = await undoDuringWrite(false)
  await behind(false)
  await showAgain()
  disk.text = 'FREMD'
  disk.hash = 'h3'
  await finish()
  expect(editing.asking?.choices.map((choice) => choice.id)).toEqual(['overwrite', 'cancel'])
  editing.asking!.resolve('cancel')
  await flushPromises()
  expect(editing.hasUnsaved()).toBe(true)
  api.emit('preview.update', { slot: pane, path, preview: text(disk.text, disk.hash) })
  await flushPromises()
  expect(wrapper.get('textarea').element.value).toBe('x')
  expect(editing.hasUnsaved()).toBe(true)
  expect(wrapper.text()).toContain('außerhalb')
  expect(disk.text).toBe('FREMD')
})

it('zeigt nach Überschreiben den geschriebenen Text trotz früherer fremder Meldung', async () => {
  const { editing, wrapper, api, disk, pane, finish } = await undoDuringWrite(false)
  await wrapper.get('textarea').setValue('EINS')
  disk.text = 'FREMD'
  disk.hash = 'h3'
  await finish()
  expect(editing.asking?.choices.map((choice) => choice.id)).toEqual(['overwrite', 'cancel'])
  api.emit('preview.update', { slot: pane, path, preview: text(disk.text, disk.hash) })
  await flushPromises()
  api.preview.save.mockImplementationOnce(async (request) => {
    if (!request.overwrite) return { ok: false, reason: 'changed', message: 'Geändert' }
    disk.text = request.text
    disk.hash = 'h4'
    return { ok: true, hash: disk.hash }
  })
  api.preview.show.mockClear()
  editing.asking!.resolve('overwrite')
  await flushPromises()
  expect(disk.text).toBe('EINS')
  expect(wrapper.get('textarea').element.value).toBe('EINS')
  expect(api.preview.show).toHaveBeenCalledWith({ slot: pane, path })
  api.emit('preview.update', { slot: pane, path, preview: text(disk.text, disk.hash) })
  await flushPromises()
  expect(wrapper.get('textarea').element.value).toBe(disk.text)
  expect(editing.hasUnsaved()).toBe(false)
})

it.each([true, false])(
  'behält nach Abbruch die eigene Fassung vor der ersten fremden Meldung, Tabwechsel %s',
  async (swap) => {
    const { editing, wrapper, api, disk, pane, behind, showAgain, finish } = await undoDuringWrite(false)
    if (swap) {
      await behind(false)
      await showAgain()
    }
    disk.text = 'FREMD'
    disk.hash = 'h3'
    api.preview.show.mockClear()
    await finish()
    editing.asking!.resolve('cancel')
    await flushPromises()
    expect(editing.hasUnsaved()).toBe(true)
    const keep = wrapper.findAll('p.banner button').find((button) => button.text() === 'Meine Fassung behalten')
    expect(keep).toBeDefined()
    await keep!.trigger('click')
    await flushPromises()
    expect(editing.hasUnsaved()).toBe(true)
    expect(api.preview.show).toHaveBeenCalledWith({ slot: pane, path })
    api.emit('preview.update', { slot: pane, path, preview: text(disk.text, disk.hash) })
    await flushPromises()
    expect(wrapper.get('textarea').element.value).toBe('x')
    expect(editing.hasUnsaved()).toBe(true)
    expect(disk.text).toBe('FREMD')
    expect(api.preview.save).toHaveBeenCalledOnce()
  }
)

it.each([
  { reason: 'failed', switchTab: false },
  { reason: 'failed', switchTab: true },
  { reason: 'changed', switchTab: true }
] as const)(
  'schützt die Rücknahme bei gescheitertem Überschreiben ($reason, Tabwechsel $switchTab)',
  async ({ reason, switchTab }) => {
    const { editing, wrapper, api, disk, pane, behind, showAgain, finish } = await undoDuringWrite(false)
    await wrapper.get('textarea').setValue('EINS')
    disk.text = 'FREMD'
    disk.hash = 'fremd'
    await finish()
    const second = deferred<void>()
    api.preview.save.mockImplementationOnce(async () => {
      await second.promise
      return { ok: false, reason, message: 'Nicht geschrieben' }
    })
    editing.asking!.resolve('overwrite')
    await flushPromises()
    expect(api.preview.save).toHaveBeenLastCalledWith({ path, text: 'EINS', expectedHash: 'h1', overwrite: true })
    await wrapper.get('textarea').setValue('x')
    if (switchTab) {
      await behind(false)
      await showAgain(false)
    }
    second.resolve()
    await flushPromises()
    api.emit('preview.update', { slot: pane, path, preview: text(disk.text, disk.hash) })
    await flushPromises()
    expect(wrapper.get('textarea').element.value).toBe('x')
    expect(editing.hasUnsaved()).toBe(true)
    expect(wrapper.get('.preview-name .dirty').text()).toBe('*')
    expect(wrapper.text()).toContain('außerhalb')
    expect(api.preview.save).toHaveBeenCalledTimes(2)
  }
)

it.each(['DREI', 'FREMD'])(
  'entscheidet nach einer im Nachlesen verstrichenen Frist erneut über die Automatik (%s)',
  async (read) => {
    const { editing, wrapper, api, disk, pane, behind, showAgain, finish } = await undoDuringWrite(true)
    const second = deferred<void>()
    api.preview.save.mockImplementationOnce(async (request) => {
      await second.promise
      disk.text = request.text
      disk.hash = 'h3'
      return { ok: true, hash: disk.hash }
    })
    await wrapper.get('textarea').setValue('DREI')
    api.emit('app.commandRequested', 'save')
    await flushPromises()
    await behind(false)
    await showAgain()
    await wrapper.get('textarea').setValue('x')
    await finish()
    expect(api.preview.save).toHaveBeenLastCalledWith({ path, text: 'DREI', expectedHash: 'h2', overwrite: false })
    api.emit('preview.update', { slot: pane, path, preview: text('EINS', 'h2') })
    api.preview.show.mockClear()
    second.resolve()
    await flushPromises()
    expect(api.preview.show).toHaveBeenCalledWith({ slot: pane, path })
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
    expect(api.preview.save).toHaveBeenCalledTimes(2)
    if (read === 'FREMD') {
      disk.text = read
      disk.hash = 'fremd'
    }
    api.emit('preview.update', { slot: pane, path, preview: text(disk.text, disk.hash) })
    await flushPromises()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS + 1)
    expect(wrapper.get('textarea').element.value).toBe('x')
    if (read === 'FREMD') {
      expect(api.preview.save).toHaveBeenCalledTimes(2)
      expect(disk.text).toBe('FREMD')
      expect(editing.hasUnsaved()).toBe(true)
      return
    }
    expect(api.preview.save).toHaveBeenCalledTimes(3)
    expect(api.preview.save).toHaveBeenLastCalledWith({ path, text: 'x', expectedHash: 'h3', overwrite: false })
    expect(disk.text).toBe('x')
    expect(editing.hasUnsaved()).toBe(false)
  }
)

it.each([
  ['ohne Automatik', false, 'save'],
  ['mit Automatik', true, 'save'],
  ['Abbrechen', true, 'cancel'],
  ['fremde Änderung', false, 'changed']
] as const)(
  'fragt nach Schreibschutz beim Workspace-Wechsel und beachtet die Antwort (%s)',
  async (_, auto, action) => {
    const { editing, disk, finish, leave, api, wrapper } = await undoDuringWrite(auto)
    await finish()
    api.preview.save.mockResolvedValueOnce({ ok: false, reason: 'failed', message: 'Schreibschutz' })
    api.emit('app.commandRequested', 'save')
    await flushPromises()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 2)
    expect(api.preview.save).toHaveBeenCalledTimes(2)
    expect(disk.text).toBe('EINS')
    expect(editing.hasUnsaved()).toBe(true)
    const left = leave('Workspace')
    await flushPromises()
    expect(editing.asking?.message).toContain(path)
    if (action === 'changed') {
      disk.hash = 'fremd'
      disk.text = 'FREMD'
    }
    editing.asking!.resolve(action === 'cancel' ? 'cancel' : 'save')
    expect(await left).toBe(action === 'save')
    if (action === 'cancel') expect(api.preview.save).toHaveBeenCalledTimes(2)
    else {
      expect(api.preview.save).toHaveBeenCalledTimes(3)
      expect(api.preview.save).toHaveBeenLastCalledWith({ path, text: 'x', expectedHash: 'h2', overwrite: false })
    }
    expect(disk.text).toBe(action === 'save' ? 'x' : action === 'changed' ? 'FREMD' : 'EINS')
    if (action !== 'save') {
      expect(editing.hasUnsaved()).toBe(true)
      expect(wrapper.get('textarea').element.value).toBe('x')
    }
  }
)

it('wertet die Antwort zu einer anderen Datei nicht als Zustimmung nach einem Schreibfehler', async () => {
  const { editing, disk, finish, api, pane } = await undoDuringWrite(true)
  await finish()
  editing.register('p99', {
    name: 'd.txt',
    path: 'd.txt',
    isDirty: () => true,
    canAutoSave: () => false,
    save: vi.fn(),
    autoSave: vi.fn(),
    snapshot: () => ({ draft: 'meins', base: { text: 'alt', hash: 'd1' } })
  })
  const pending = editing.prepareLeave([pane, 'p99'], () => true)
  await flushPromises()
  expect(editing.asking?.message).toContain('d.txt')
  expect(editing.asking?.message).not.toContain(path)
  api.preview.save.mockResolvedValueOnce({ ok: false, reason: 'failed', message: 'Schreibschutz' })
  await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)
  expect(api.preview.save).toHaveBeenCalledTimes(2)
  editing.asking!.resolve('discard')
  const decisions = await pending
  expect(decisions?.[0]?.save).toBeDefined()
  expect(await decisions![0]!.save!()).toBe(false)
  expect(api.preview.save).toHaveBeenCalledTimes(2)
  expect(disk.text).toBe('EINS')
  expect(editing.hasUnsaved([pane])).toBe(true)
})
