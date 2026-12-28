/** Vor dem Abschalten zählt der Text auch zwischen dem Umzug einer Datei und dem Zeichnen ihres neuen Felds. */
import { a, api, files, followPlugins, off, show } from './leaving.views.testutil'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { corePlugins } from '@src/shared/plugins'
import { closePaneKindPanes } from '@src/renderer/src/composables/use-closing-pane-kinds'
import { single } from '@src/renderer/src/frame/layout'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { usePluginRegisterStore } from '@src/renderer/src/stores/plugin-register'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useViewTabsStore } from '@src/renderer/src/stores/view-tabs'
import { settle, typedFile } from '../frame/leave-probe.testutil'

beforeEach(followPlugins)

const path = 'Plan.probe'
const other = 'Notiz.txt'
const file = (name: string) => ({ kind: 'file' as const, path: name })

/** Solange die Erweiterung aus ist, bearbeitet der Nutzer die Datei als Text. Die Übernahme steht noch aus. */
async function parkedBehind() {
  const tabs = useViewTabsStore()
  const editing = useEditingStore()
  const register = usePluginRegisterStore()
  useSettingsStore().set('autoSave', false)
  register.setEnabled('probe', false)
  await tabs.openInNewTab({ content: file(path) })
  const before = tabs.paneOfFile(path)!
  const draft = typedFile(path, 'Entwurf')
  editing.register(before, draft.guard)
  await tabs.openWorkspaceTab('alt', single('p1', file(other)))
  const front = tabs.frontTab!.id
  expect(editing.park(before, draft.guard, () => tabs.paneOfFile(path) !== undefined)).toBe(true)
  const note = typedFile(other, 'Notiz')
  editing.register(tabs.paneOfFile(other)!, note.guard)
  register.setEnabled('probe', true)
  const opening = tabs.openWorkspaceTab('neu', single('p1', file(path)))
  const returning = tabs.showTab(front)
  expect(await opening).toBe(true)
  expect(await returning).toBe(true)
  expect(tabs.mountedTabs.map(({ id }) => id)).toEqual([front])
  const target = tabs.paneOfFile(path)!
  expect(target).toBeDefined()
  expect(target).not.toBe(before)
  return { tabs, editing, register, before, target, draft, note }
}

function closeFiles() {
  usePluginRegisterStore().setEnabled('probe', false)
  closePaneKindPanes(corePlugins, 'probe', 'Probe')
}

describe('Abschalten mit geparktem Text in einem verdeckten Workspace (erweiterungen/100)', () => {
  it('der Widerruf aus einem anderen Fenster schließt nur die eigene Frage, die nächste bleibt offen', async () => {
    const { tabs, editing, target, draft } = await parkedBehind()
    api.emit('app.pluginLeaving', { plugin: 'probe', requestId: 1, step: { kind: 'ask' } })
    await settle()
    const old = editing.asking!
    expect(old.message).toContain(path)
    const otherQuestion = editing.askUnsaved(other)
    api.emit('app.pluginLeaving', { plugin: 'probe', requestId: 1, step: { kind: 'abort', first: 1 } })
    await settle()
    const next = editing.asking!
    expect(next.message).toContain(other)
    old.resolve('discard')
    expect(editing.asking?.id).toBe(next.id)
    next.resolve('cancel')
    expect(await otherQuestion).toBe('cancel')
    expect(tabs.paneOfFile(path)).toBe(target)
    expect(draft.discarded).toEqual([])
    expect(draft.disk).toBe('')
    expect(editing.takeParked(path)?.draft).toBe('Entwurf')
  })

  it('ein nach der Freigabe geänderter Text erbt kein Verwerfen', async () => {
    const { tabs, editing, target, draft } = await parkedBehind()
    const pending = off(1)
    await settle()
    editing.asking!.resolve('discard')
    expect(await pending).toBe(true)
    draft.text = 'Nachtrag'
    closeFiles()
    expect(tabs.paneOfFile(path)).toBe(target)
    expect(editing.takeParked(path)?.draft).toBe('Nachtrag')
    expect(draft.discarded).toEqual(['Entwurf'])
  })

  it.each(['save', 'discard', 'cancel'] as const)('fragt nur nach dem betroffenen Pfad (%s)', async (choice) => {
    const { tabs, editing, register, before, target, draft, note } = await parkedBehind()
    const unrelated = vi.fn(async () => false)
    useLeaveGuardsStore().registerLeaveGuard(before, unrelated, () => true)
    const going = off(1)
    await settle()
    const question = editing.asking
    question?.resolve(choice)
    expect(await going).toBe(choice !== 'cancel')
    expect(question?.message).toContain(path)
    expect(question?.message).not.toContain(other)
    expect(unrelated).not.toHaveBeenCalled()
    if (choice === 'cancel') {
      expect(register.running.has('probe')).toBe(true)
      expect(tabs.paneOfFile(path)).toBe(target)
      expect(editing.takeParked(path)?.draft).toBe('Entwurf')
      expect(draft.discarded).toEqual([])
    } else {
      closeFiles()
      expect(tabs.paneOfFile(path)).toBeUndefined()
      expect(editing.takeParked(path)).toBeUndefined()
      expect(draft.discarded).toEqual(['Entwurf'])
    }
    expect(draft.disk).toBe(choice === 'save' ? 'Entwurf' : '')
    expect(tabs.paneOfFile(other)).toBeDefined()
    expect(note.disk).toBe('')
    expect(note.discarded).toEqual([])
  })

  it('die neue Ansicht im selben Feld beantwortet nicht die Frage zum vorher geparkten Text', async () => {
    const tabs = useViewTabsStore()
    const editing = useEditingStore()
    const register = usePluginRegisterStore()
    register.setEnabled('probe', false)
    await show(path)
    const pane = tabs.paneOfFile(path)!
    const draft = typedFile(path, 'Entwurf')
    editing.register(pane, draft.guard)
    await tabs.newWorkspaceTab()
    expect(editing.park(pane, draft.guard, () => tabs.paneOfFile(path) !== undefined)).toBe(true)
    register.connectViews(() => [{ id: 'probe', slots: {} as never, capabilities: {}, views: [files.view] }])
    register.setEnabled('probe', true)
    const going = off(1)
    await settle()
    const question = editing.asking
    question?.resolve('cancel')
    expect(await going).toBe(false)
    expect(question?.message).toContain(path)
    expect(files.calls).toEqual([])
    expect(editing.takeParked(path)?.draft).toBe('Entwurf')
  })

  it('ohne Antwort bleibt die Datei samt Entwurf auch nach dem Abschalten stehen', async () => {
    const { tabs, editing, target } = await parkedBehind()
    closeFiles()
    expect(tabs.paneOfFile(path)).toBe(target)
    expect(editing.takeParked(path)?.draft).toBe('Entwurf')
  })

  it('ein erst beim Warten auf andere Fenster geänderter Text hält das Abschalten auf', async () => {
    const { editing, draft } = await parkedBehind()
    draft.text = ''
    api.emit('app.pluginLeaving', { plugin: 'probe', requestId: 1, step: { kind: 'ask' } })
    await settle()
    expect(api.app.answerPluginLeaving).toHaveBeenCalledWith({ requestId: 1, allowed: true, phase: 'prepared' })
    draft.text = 'Später'
    api.emit('app.pluginLeaving', { plugin: 'probe', requestId: 2, step: { kind: 'save', first: 1 } })
    await settle()
    expect(api.app.answerPluginLeaving).toHaveBeenCalledWith({ requestId: 2, allowed: false })
    expect(editing.takeParked(path)?.draft).toBe('Später')
  })
})

it('beim Abschalten der festen Seite bleibt der geparkte Text im losen Tab stehen', async () => {
  const tabs = useViewTabsStore()
  const editing = useEditingStore()
  useSettingsStore().set('autoSave', false)
  await useViewStore().navigate({ type: 'page', kind: 'probe.a' as never })
  const kept = tabs.frontTab!.id
  await tabs.keepTab(kept)
  a.write()
  await show(other)
  const loose = tabs.frontTab!.id
  const pane = tabs.paneOfFile(other)!
  const note = typedFile(other, 'Notiz')
  editing.register(pane, note.guard)
  await tabs.showTab(kept)
  expect(editing.park(pane, note.guard, () => tabs.paneOfFile(other) !== undefined)).toBe(true)
  expect(await off(1)).toBe(true)
  expect(tabs.tabs.list.map(({ id }) => id)).toEqual([loose])
  expect(tabs.paneOfFile(other)).toBe(pane)
  expect(editing.takeParked(other)?.draft).toBe('Notiz')
  expect(note.discarded).toEqual([])
  expect(note.disk).toBe('')
})
