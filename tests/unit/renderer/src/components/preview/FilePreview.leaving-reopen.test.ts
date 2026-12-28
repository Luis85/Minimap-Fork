/**
 * Eine Datei schließt und geht wieder auf (dateien/98): Der Entwurf eines geschlossenen Tabs ist weg, bevor die Datei
 * wieder aufgehen kann. Bleibt der Tab offen oder zieht die Datei um, bleibt er, und von selbst sichert ihn niemand.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { single } from '@src/renderer/src/frame/layout'
import { LEAVE_SAVE_MS } from '@src/renderer/src/explorer/leave-wait'
import { AUTO_SAVE_DELAY_MS } from '@src/renderer/src/preview/auto-saver'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { openFiles, UNSAVED, type Exit, type World } from './leaving-files.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)
afterEach(() => vi.useRealTimers())

const path = 'c.txt'
const files = { 'a.txt': 'a', [path]: 'c' }

async function reopen(world: World) {
  await world.tabs.openInNewTab({ content: { kind: 'file', path } })
  await flushPromises()
}

/** „ALT“ steht ungespeichert in `c.txt`, deren Tab hinten liegt. */
async function behind() {
  const world = await openFiles(files)
  await world.type('ALT')
  await world.front('a.txt')
  return world
}

async function discardTab(world: World) {
  const { done } = await world.leave('Tab', path)
  expect(world.question()).toEqual(UNSAVED)
  await world.answer('discard')
  expect(await done).toBe(true)
}

/** Lange genug, dass „Automatisch speichern“ geschrieben hätte. */
const rest = () => vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS * 2)

/** Die Datei zeigt ihren Stand auf der Platte, und nichts hat ihn verändert. */
function expectUntouched(world: World) {
  expect(world.shownText()).toBe('c')
  expect(world.editing.hasUnsaved()).toBe(false)
  expect(world.disk.text(path)).toBe('c')
}

describe('nach „Verwerfen“ kommt der Text eines Tabs dahinter nicht wieder', () => {
  it('beim Wiederöffnen steht der Stand der Datei im Editor', async () => {
    const world = await behind()
    await discardTab(world)
    await reopen(world)
    expectUntouched(world)
  })

  it('„Automatisch speichern“ geht erst nach dem Verwerfen an', async () => {
    const world = await behind()
    await discardTab(world)
    vi.useFakeTimers()
    useSettingsStore().set('autoSave', true)
    await reopen(world)
    await rest()
    expectUntouched(world)
  })

  it('„Automatisch speichern“ geht erst nach dem Wiederöffnen an', async () => {
    const world = await behind()
    await discardTab(world)
    await reopen(world)
    vi.useFakeTimers()
    useSettingsStore().set('autoSave', true)
    await rest()
    expectUntouched(world)
  })

  it('mit „Automatisch speichern“ blieb die Platte stumm, und der Nutzer schrieb vor dem Verwerfen weiter', async () => {
    const world = await openFiles(files, { autoSave: true })
    await world.type('EINS')
    world.disk.hold(path)
    await world.pressSave()
    await world.type('ALT')
    await world.front('a.txt')
    vi.useFakeTimers()
    const { done } = await world.leave('Tab', path)
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
    await world.answer('discard')
    expect(await done).toBe(true)
    await reopen(world)
    world.disk.free(path)
    world.disk.release(path, 'fail')
    await rest()
    expectUntouched(world)
  })
})

it('schließt der Tab dahinter ohne Rückfrage, etwa von selbst, ist sein Entwurf ebenso weg', async () => {
  const world = await behind()
  await world.view.navigate({ type: 'close-pane', pane: world.tabs.paneOfFile(path)! }, { ask: false })
  await reopen(world)
  expectUntouched(world)
})

it('ebenso nach „Andere Tabs schließen“', async () => {
  const world = await behind()
  const { done } = await world.leave('Andere Tabs', path, 'a.txt')
  await world.answer('discard')
  expect(await done).toBe(true)
  await reopen(world)
  expectUntouched(world)
})

it('ebenso aus einem Workspace-Tab, der hinter einem anderen abgehängt war', async () => {
  const world = await openFiles(files, { workspace: true })
  await world.wrapper.findAll('textarea')[1]!.setValue('ALT')
  const workspace = world.tabs.frontTab!.id
  await world.tabs.newWorkspaceTab()
  await flushPromises()
  const closing = world.tabs.closeTab(workspace)
  await flushPromises()
  await world.answer('discard')
  expect(await closing).toBe(true)
  await reopen(world)
  expectUntouched(world)
})

describe('der Entwurf bleibt, solange ein Tab die Datei hält', () => {
  it('auch wenn sie in einen anderen Workspace umzieht', async () => {
    const world = await behind()
    const layout = single('p1', { kind: 'file', path })
    expect(await world.tabs.openWorkspaceTab('w1', layout)).toBe(true)
    await flushPromises()
    expect(world.question()).toBeUndefined()
    expect(world.shownText()).toBe('ALT')
  })

  it('bricht ein anderes Fenster das Schließen nach „Verwerfen“ ab, sichert ihn erst die nächste Eingabe', async () => {
    const world = await behind()
    const { done } = await world.leave('Fenster', path)
    await world.answer('discard')
    expect(await done).toBe(true)
    vi.useFakeTimers()
    useSettingsStore().set('autoSave', true)
    await world.front(path)
    expect(world.shownText()).toBe('ALT')
    await rest()
    expect(world.disk.text(path)).toBe('c')
    expect(world.editing.hasUnsaved()).toBe(true)
    await world.type('NEU')
    await rest()
    expect(world.disk.text(path)).toBe('NEU')
  })
})

describe('blieb die Datei nach „Verwerfen“ offen, fragt der nächste Weg, statt den Text still zu sichern', () => {
  /** Verworfen beim Schließen des Fensters, das doch offen blieb; danach geht „Automatisch speichern“ an. */
  async function kept(exit: Exit, isBehind = false) {
    const world = exit === 'Workspace' ? await openFiles({ [path]: 'c' }, { workspace: true }) : await openFiles(files)
    await world.type('ALT')
    if (isBehind) await world.front('a.txt')
    const { done } = await world.leave('Fenster', path)
    await world.answer('discard')
    expect(await done).toBe(true)
    useSettingsStore().set('autoSave', true)
    await flushPromises()
    return world
  }

  it.each<[Exit, string, boolean]>([
    ['Tab', 'vorn', false],
    ['Tab', 'dahinter', true],
    ['Feld', 'vorn', false],
    ['Fenster', 'vorn', false],
    ['Fenster', 'dahinter', true],
    ['Workspace', 'vorn', false]
  ])('%s, Datei %s', async (exit, _where, isBehind) => {
    const world = await kept(exit, isBehind)
    const { done } = await world.leave(exit, path)
    expect(world.question()).toEqual(UNSAVED)
    expect(world.disk.text(path)).toBe('c')
    await world.answer('discard')
    expect(await done).toBe(true)
    expect(world.disk.text(path)).toBe('c')
  })

  it.each<Exit>(['Tab', 'Workspace'])('„Speichern“ schreibt ihn dann (%s)', async (exit) => {
    const world = await kept(exit)
    const { done } = await world.leave(exit, path)
    await world.answer('save')
    expect(await done).toBe(true)
    expect(world.disk.text(path)).toBe('ALT')
  })

  it('nach einer neuen Eingabe sichert das Schließen wieder still', async () => {
    const world = await kept('Tab')
    await world.type('NEU')
    const { done } = await world.leave('Tab', path)
    expect(world.question()).toBeUndefined()
    expect(await done).toBe(true)
    expect(world.disk.text(path)).toBe('NEU')
  })
})
