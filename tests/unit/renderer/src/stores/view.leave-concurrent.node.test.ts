/**
 * Zwei Wege, auf denen eine frühere Antwort den falschen Stand freigab (oberflaechen-architektur/23).
 * Echte Editoren, nur der Schreibdienst antwortet auf Abruf. Auch ohne umgezogene Ansicht muss der Schutz greifen.
 */
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { effectScope } from 'vue'
import { fakeApi } from '@tests/unit/api-module'
import type { FakeApi } from '@tests/unit/fake-api'
import { createEditorSession } from '@src/renderer/src/composables/use-editor-session'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { settle } from '../frame/leave-probe.testutil'
import { file, leaveWindow, page } from './view.leave.testutil'

let w: ReturnType<typeof leaveWindow>
let api: FakeApi

beforeEach(() => {
  vi.useFakeTimers()
  api = fakeApi()
  api.app.checkingLeave.mockImplementation(() => undefined as never)
  api.app.answerLeave.mockImplementation(() => undefined as never)
  w = leaveWindow()
  w.offer()
  const scope = effectScope()
  scope.run(() => w.editing.follow())
  return () => {
    scope.stop()
    vi.useRealTimers()
  }
})

function editor(path: string, text: string, delayed = false) {
  const waiting: (() => void)[] = []
  const disk = { text: 'alt' }
  const session = createEditorSession({
    path,
    name: path,
    autoSave: () => useSettingsStore().values.autoSave,
    confirmOverwrite: async () => false,
    show: () => undefined,
    async save(request) {
      if (delayed) await new Promise<void>((resolve) => waiting.push(resolve))
      disk.text = request.text
      return { ok: true, hash: request.text }
    }
  })
  onTestFinished(() => session.dispose())
  session.model.restore({ draft: disk.text, base: { text: disk.text, hash: disk.text } })
  w.editing.register(w.viewTabs.paneOfFile(path)!, session.guard)
  session.input(text)
  return {
    session,
    disk,
    async finish() {
      expect(waiting).toHaveLength(1)
      waiting.shift()!()
      await settle()
    }
  }
}

async function answerSave(): Promise<void> {
  await settle()
  if (w.editing.asking) {
    w.editing.asking.resolve('save')
    await settle()
  }
}

describe.each([true, false])('Während eine Datei sichert, Automatik %s', (auto) => {
  beforeEach(() => {
    useSettingsStore().set('autoSave', auto)
  })

  it('Tab schließen und Zurück zur selben Zeit verlassen nie den Tab daneben', async () => {
    w.followHistory()
    await w.view.navigate(page('archive'))
    await w.view.navigate({ type: 'show', content: file('a.ts') })
    const first = w.viewTabs.frontTab!.id
    await w.view.navigate({ type: 'open-tab', content: file('c.ts') })
    const other = editor('c.ts', 'WICHTIG')
    const held = w.viewTabs.paneOfFile('c.ts')!
    await w.viewTabs.showTab(first)
    w.editing.park(held, other.session.guard, () => w.viewTabs.paneOfFile('c.ts') !== undefined)
    const a = editor('a.ts', 'A', true)
    const closing = w.viewTabs.closeTab(first)
    await answerSave()
    const back = w.history.back()
    await answerSave()
    await a.finish()
    await answerSave()
    const results = await Promise.all([closing, back])
    expect(w.viewTabs.paneOfFile('c.ts')).toBe(held)
    expect(other.disk.text).toBe('alt')
    expect(w.editing.takeParked('c.ts')?.draft).toBe('WICHTIG')
    expect(results).toEqual([true, false])
  })

  it.each(['Tab', 'Fenster'])(
    'beim Schließen von %s gilt eine ältere Sicherung nach einer weiteren nicht mehr',
    async (how) => {
      await w.view.navigate({ type: 'workspace-tab' })
      await w.view.navigate({ type: 'show', content: file('a.ts') })
      await w.view.navigate({ type: 'split', edge: 'right', content: file('b.ts') })
      const a = editor('a.ts', 'EINS')
      const b = editor('b.ts', 'B', true)
      const closed = how === 'Tab' ? w.viewTabs.closeTab(w.viewTabs.frontTab!.id) : undefined
      if (!closed) api.emit('app.leaveRequested', 42)
      await answerSave()
      expect(a.disk.text).toBe('EINS')
      a.session.input('ZWEI')
      if (auto) await vi.advanceTimersByTimeAsync(1100)
      else expect(await a.session.saveNow()).toBe(true)
      expect(a.disk.text).toBe('ZWEI')
      a.session.input('EINS')
      await b.finish()
      const leaves = closed ? await closed : api.app.answerLeave.mock.calls.at(-1)?.[0].allowed
      expect(leaves).toBe(auto)
      expect(a.disk.text).toBe(auto ? 'EINS' : 'ZWEI')
      expect(a.session.model.draft.value).toBe('EINS')
      expect(a.session.guard.isDirty()).toBe(!auto)
      expect(w.editing.asking).toBeUndefined()
    }
  )
})

describe('Entscheidung 139: Nach der Antwort weitergeschrieben', () => {
  beforeEach(() => {
    useSettingsStore().set('autoSave', false)
  })

  it('lässt den Tab auch dann offen, wenn die zweite Datei beim Speichern schon den neuen Text sichert', async () => {
    await w.view.navigate({ type: 'show', content: file('a.ts') })
    await w.view.navigate({ type: 'split', edge: 'right', content: file('b.ts') })
    const a = editor('a.ts', 'A', true)
    const b = editor('b.ts', 'B')
    const closing = w.viewTabs.closeTab(w.viewTabs.frontTab!.id)
    await answerSave()
    b.session.input('B nach der Wahl')
    await a.finish()
    expect(await closing).toBe(false)
    expect(b.disk.text).toBe('B nach der Wahl')
    expect(w.viewTabs.paneOfFile('b.ts')).toBeDefined()
    expect(w.editing.asking).toBeUndefined()
  })

  it.each(['discard', 'save'])('bindet „%s“ schon beim Klick an den Text der Datei', async (choice) => {
    await w.view.navigate({ type: 'show', content: file('a.ts') })
    const a = editor('a.ts', 'A')
    const closing = w.viewTabs.closeTab(w.viewTabs.frontTab!.id)
    await settle()
    w.editing.asking!.resolve(choice)
    a.session.input('neue Eingabe nach der Antwort')
    expect(await closing).toBe(false)
    expect(a.session.model.draft.value).toBe('neue Eingabe nach der Antwort')
    expect(w.viewTabs.paneOfFile('a.ts')).toBeDefined()
    expect(w.editing.asking).toBeUndefined()
  })
})

it('widerruft das Fenster-Ja bei einer neuen Eingabe auch für eine vorher saubere Datei', async () => {
  await w.view.navigate({ type: 'show', content: file('a.ts') })
  const a = editor('a.ts', 'alt')
  api.emit('app.leaveRequested', 31)
  await settle()
  expect(api.app.answerLeave).toHaveBeenCalledExactlyOnceWith({ requestId: 31, allowed: true })
  a.session.input('weiter')
  a.session.input('weitergeschrieben')
  expect(api.app.answerLeave.mock.calls.map(([answer]) => answer)).toEqual([
    { requestId: 31, allowed: true },
    { requestId: 31, allowed: false }
  ])
})
