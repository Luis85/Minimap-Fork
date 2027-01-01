/** Welche Dateien das Fenster zeigt, für eine Aufnahme eines Agenten (agenten-zugriff/65). */
import { session } from '../../../builders'
import { sid } from '@tests/fakes/session-id'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, effectScope, h, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_SHOWN_FILES } from '@src/shared/agent-api/view'
import {
  usePrivateShownSurface,
  useShownSurface,
  useShownSurfacesStore
} from '@src/renderer/src/composables/use-shown-surface'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useDrawerStore } from '@src/renderer/src/stores/drawer'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useOverlaysStore } from '@src/renderer/src/stores/overlays'
import { useShownFilesStore } from '@src/renderer/src/stores/shown-files'
import { useSidebarStore } from '@src/renderer/src/stores/sidebar'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'

let api: FakeApi
let scope: ReturnType<typeof effectScope>
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
  vi.useFakeTimers()
  useEnvironmentStore().environment = { path: 'C:/repo', name: 'repo' }
  useSidebarStore().setArea('C:/repo', 'explorer')
  scope = effectScope()
  scope.run(() => useShownFilesStore().follow())
})
afterEach(() => {
  scope.stop()
  vi.useRealTimers()
})

const open = (path: string) => useViewOpenStore().open({ kind: 'file', path })
/** Stellt die Frage des Hauptprozesses und gibt die Antwort des Fensters. */
async function ask(last: boolean, capture = 1) {
  const listener = api.view.onAskShownFiles.mock.calls[0]![0]
  listener({ requestId: last ? 2 : 1, capture, last })
  await vi.advanceTimersByTimeAsync(250)
  return api.view.shownFiles.mock.lastCall![0].shown
}

describe('Welche Dateien das Fenster zeigt', () => {
  it('nennt die offenen Dateien, auch die eines Tabs im Hintergrund', async () => {
    await open('C:/repo/a.md')
    await open('C:/repo/b.md')
    const shown = await ask(false)
    expect(shown.entries).toEqual(expect.arrayContaining(['C:/repo/b.md']))
    expect(shown.other).toBe(false)
  })

  it('nennt beide Namen eines Diffs', async () => {
    await useViewStore().navigate({
      type: 'show',
      content: { kind: 'gitDiff', target: { kind: 'worktree', path: 'neu.md', from: 'alt.md' } as never }
    })
    expect((await ask(false)).entries).toEqual(expect.arrayContaining(['neu.md', 'alt.md']))
  })

  it('nennt einen Diff aus einem Worktree auch mit seinem Ort dort', async () => {
    const target = { worktree: 'C:/baum', comparison: 'base', path: 'a.md' }
    await useViewStore().navigate({ type: 'show', content: { kind: 'worktreeDiff', target } as never })
    expect((await ask(false)).entries).toEqual(expect.arrayContaining(['a.md', 'C:/baum/a.md']))
  })

  it('nennt Features ohne Ticket, auch wenn nur die Seitenleiste sie zeigt (M2-72)', async () => {
    const path = '.scratch/leer'
    useWorkflowStateStore().snapshot = {
      ...{ root: '.scratch', tickets: [], unreadable: [] },
      features: [{ id: 'leer', path } as never]
    }
    await open('C:/repo/a.md')
    expect((await ask(false)).entries).not.toContain(path)
    useSidebarStore().setArea('C:/repo', 'features')
    await nextTick()
    expect((await ask(false, 2)).entries).toContain(path)
  })

  it('ein Dialog, die Suche oder eine Auswahl darüber ist eine andere Fläche', async () => {
    const overlays = useOverlaysStore()
    expect(useShownFilesStore().shown.other).toBe(false)
    overlays.open('search')
    await nextTick()
    expect(useShownFilesStore().shown.other).toBe(true)
  })

  it('die zweite Antwort nennt, was dazwischen nur kurz zu sehen war', async () => {
    await open('C:/repo/a.md')
    await ask(false)
    await open('C:/repo/kurz.md')
    await useViewStore().navigate({ type: 'show', content: { kind: 'file', path: 'C:/repo/c.md' } as never })
    expect((await ask(true)).entries).toEqual(expect.arrayContaining(['C:/repo/kurz.md']))
  })

  it('behält bekannte Arbeitsordner auch bei mehr Dateien als die Antwort fasst', async () => {
    const files = useShownFilesStore()
    const paths = Array.from({ length: MAX_SHOWN_FILES + 1 }, (_, index) => 'C:/anderer/' + index)
    const close = files.showCompanion('C:/anderer', paths)
    const first = await ask(false)
    expect(first.entries).toHaveLength(MAX_SHOWN_FILES)
    expect(first).toMatchObject({ other: true, companionRoots: ['C:/anderer'] })
    close()
    expect((await ask(true)).companionRoots).toEqual(['C:/anderer'])
  })

  it('behält kurz geöffnete Begleiter und trennt mehrere Felder mit demselben Arbeitsordner', async () => {
    const files = useShownFilesStore()
    await ask(false)
    const close = files.showCompanion('C:/anderer')
    const second = files.showCompanion('C:/anderer')
    close()
    expect(files.shown.companionRoots).toEqual(['C:/anderer'])
    expect(useOverlaysStore().covered).toBe(false)
    second()
    expect((await ask(true)).companionRoots).toEqual(['C:/anderer'])
    expect(await ask(false, 2)).toEqual({ entries: [], other: false, environment: 'C:/repo' })
  })

  it('merkt einen unbekannten Arbeitsordner auch nach dem Schließen', async () => {
    await ask(false)
    useShownFilesStore().showCompanion(undefined)()
    expect((await ask(true)).companionRoots).toBeNull()
  })

  it('verwirft eine Aufnahme auch beim sofortigen Wechsel zurück in die erste Umgebung', async () => {
    const store = useEnvironmentStore()
    expect((await ask(false)).environment).toBe('C:/repo')
    store.environment = { path: 'C:/fremd', name: 'fremd' }
    store.environment = { path: 'C:/repo', name: 'repo' }
    expect((await ask(false, 2)).environment).toBe('C:/repo')
    expect((await ask(true)).environment).toBeNull()
    expect((await ask(true, 2)).environment).toBe('C:/repo')
  })

  it('verwirft den Wechsel während des Wartens auf das erste Bild', async () => {
    const store = useEnvironmentStore()
    const before = ask(false)
    store.environment = null
    store.environment = { path: 'C:/repo', name: 'repo' }
    expect((await before).environment).toBeNull()
    expect((await ask(true)).environment).toBeNull()
  })

  it('eine zweite Frage ohne die erste ist nicht belegt', async () => {
    expect((await ask(true, 7)).other).toBe(true)
  })
})

it.each(['workspace', 'workflows', 'features', 'explorer'])('beachtet neben einer Datei auch %s', async (area) => {
  await open('C:/repo/a.md')
  expect(useSidebarStore().setArea('C:/repo', area)).toBe(true)
  expect((await ask(false)).other).toBe(!['features', 'explorer'].includes(area))
})

it('erfasst auch eine nur kurz geöffnete rechte Leiste, ein Menü und einen Hinweis', async () => {
  await open('C:/repo/a.md')
  const drawer = useDrawerStore()
  const menus = useOverlaysStore()
  const notices = useNoticesStore()
  const actions = [
    () => {
      drawer.toggleRight()
      drawer.toggleRight()
    },
    () => menus.close(menus.open('menu')),
    () => {
      notices.showNotice('Test')
      notices.closeKind('window')
    }
  ]
  for (const action of actions) {
    expect((await ask(false)).other).toBe(false)
    action()
    expect(useShownFilesStore().shown.other).toBe(false)
    expect((await ask(true)).other).toBe(true)
  }
})

it('behält native Popover schon während der ersten Frage', async () => {
  const panel = document.createElement('div')
  panel.setAttribute('popover', 'auto')
  document.body.append(panel)
  try {
    const first = ask(false)
    panel.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState: 'open' }))
    panel.remove()
    expect((await first).other).toBe(true)
    expect((await ask(true)).other).toBe(true)
    expect((await ask(false, 2)).other).toBe(false)
  } finally {
    panel.remove()
  }
})

it('sperrt bei einem nicht mehr erfassbaren externen Anhang auch nach dem Schließen', async () => {
  const close = useShownFilesStore().showCompanion(
    'C:/repo',
    Array.from({ length: MAX_SHOWN_FILES }, (_, i) => 'C:/repo/' + i)
  )
  expect((await ask(false)).companionRoots).toEqual(['C:/repo'])
  close()
  const { surfaces } = useShownSurfacesStore()
  const key = Symbol()
  surfaces.set(key, { paths: ['D:/privat/bild.png'] })
  surfaces.delete(key)
  expect((await ask(true)).companionRoots).toBeNull()
})

it.each([
  ['Dateiauswahl', 'C:/repo/auswahl.md'],
  ['Linkvorschau', 'D:/verweis/ziel.md'],
  ['Verweise', 'C:/repo/quelle.md']
])('behält den Pfad der Fläche %s nur für die laufende Aufnahme', async (_, path) => {
  const { surfaces } = useShownSurfacesStore()
  expect((await ask(false)).other).toBe(false)
  const key = Symbol()
  surfaces.set(key, { paths: [path] })
  surfaces.delete(key)
  expect(await ask(true)).toMatchObject({ entries: [path], other: true })
  expect(await ask(false, 2)).toMatchObject({ entries: [], other: false })
})

it('kennt nur ein reines Terminal als dateifreies Sessionfeld', async () => {
  const store = useSessionsStore()
  const id = sid('terminal')
  await useViewOpenStore().open({ kind: 'session', id, reading: false })
  expect((await ask(false)).other).toBe(true)
  store.sessions = [session({ id, kind: 'terminal' })]
  expect((await ask(false, 2)).other).toBe(false)
  store.sessions = [session({ id, kind: 'native' })]
  expect((await ask(true, 2)).other).toBe(true)
  expect((await ask(false, 3)).other).toBe(true)
})

it('löst den Schutz nach Entfernen eines offenen Popovers ohne toggle bei der nächsten Aufnahme', async () => {
  const panel = document.createElement('div')
  panel.setAttribute('popover', 'auto')
  document.body.append(panel)
  vi.spyOn(panel, 'matches').mockReturnValue(true)
  panel.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState: 'open' }))
  await nextTick()
  expect((await ask(false)).other).toBe(true)
  panel.remove()
  expect((await ask(true)).other).toBe(true)
  expect((await ask(false, 2)).other).toBe(false)
})

it('meldet den fremden Arbeitsordner einer zusätzlich sichtbaren Fläche auch nach ihrem Schließen', async () => {
  const { surfaces } = useShownSurfacesStore()
  const key = Symbol()
  await ask(false)
  surfaces.set(key, { root: 'D:/extern', paths: ['D:/extern/file.ts'] })
  surfaces.delete(key)
  expect(await ask(true)).toMatchObject({ other: true, companionRoots: ['D:/extern'], entries: ['D:/extern/file.ts'] })
})

it('betrachtet eine Review mit zusätzlichen Änderungen nicht als vollständig erfasst', async () => {
  await useViewStore().navigate({ type: 'review', path: '.scratch/alpha/issues/02-t.md' })
  expect((await ask(false)).other).toBe(true)
})

it('liest lange Verläufe nur während einer Aufnahme bei jeder neu eingeblendeten Zeile', async () => {
  const { surfaces } = useShownSurfacesStore()
  const read = vi.fn(() => ['C:/repo/erste.md'])
  surfaces.set(Symbol(), {
    get paths() {
      return read()
    }
  })
  for (let i = 0; i < 1_000; i++) surfaces.set(Symbol(), {})
  await nextTick()
  expect(read).not.toHaveBeenCalled()
  expect((await ask(false)).entries).toContain('C:/repo/erste.md')
  await ask(false, 2)
  await ask(true)
  const key = Symbol()
  surfaces.set(key, { paths: ['C:/repo/kurz.md'] })
  surfaces.delete(key)
  expect((await ask(true, 2)).entries).toContain('C:/repo/kurz.md')
  read.mockClear()
  surfaces.set(Symbol(), {})
  expect(read).not.toHaveBeenCalled()
})

it('beendet das synchrone Sammeln auch bei ausbleibender zweiter Frage', async () => {
  await ask(false)
  await vi.advanceTimersByTimeAsync(30_000)
  const read = vi.fn(() => ['C:/repo/neu.md'])
  useShownSurfacesStore().surfaces.set(Symbol(), {
    get paths() {
      return read()
    }
  })
  expect(read).not.toHaveBeenCalled()
  expect((await ask(true)).environment).toBeNull()
})

describe('Private Flächen bei der Fensteraufnahme (release/08)', () => {
  const blocked = { entries: [], other: true, environment: null }
  const clear = { entries: [], other: false, environment: 'C:/repo' }

  it('sperrt schon beim Laden des Feedbackdialogs beide Antworten ohne Pfade', async () => {
    const dialogs = useDialogsStore()
    useShownFilesStore().showCompanion('D:/extern', ['D:/extern/datei.md'])
    dialogs.show({ kind: 'feedback' })
    expect(await ask(false)).toEqual(blocked)
    dialogs.close('feedback')
    expect(await ask(true)).toEqual(blocked)
    expect((await ask(false, 2)).entries).toEqual(['D:/extern/datei.md'])
  })

  it('verwirft eine laufende erste Frage auch bei sofortigem Abbruch des Öffnens', async () => {
    const dialogs = useDialogsStore()
    const first = ask(false)
    dialogs.show({ kind: 'feedback' })
    dialogs.close()
    expect(await first).toEqual(blocked)
    expect(await ask(true)).toEqual(blocked)
    expect(await ask(false, 2)).toEqual(clear)
  })

  it('entwertet bei kurzem Öffnen alle laufenden Aufnahmen bis zur zweiten Frage', async () => {
    const dialogs = useDialogsStore()
    expect(await ask(false)).toEqual(clear)
    expect(await ask(false, 2)).toEqual(clear)
    dialogs.show({ kind: 'feedback' })
    dialogs.close()
    expect(await ask(true, 2)).toEqual(blocked)
    expect(await ask(true)).toEqual(blocked)
    expect(await ask(false, 3)).toEqual(clear)
  })

  function holdFrames() {
    const waiting: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => waiting.push(callback))
    return () => {
      for (const callback of waiting.splice(0)) callback(0)
    }
  }

  afterEach(() => vi.unstubAllGlobals())

  function openPrivate() {
    const dialog = defineComponent({
      setup() {
        usePrivateShownSurface()
        useShownSurface(() => ({ root: undefined }))
        return () => h('dialog', 'Privater Text')
      }
    })
    return mount(dialog, { attachTo: document.body })
  }

  it('wartet nach dem Abbau auch ohne Zeitgrenze auf zwei neue Bilder', async () => {
    const frame = holdFrames()
    const dialog = openPrivate()
    dialog.unmount()
    await nextTick()
    await vi.advanceTimersByTimeAsync(31_000)
    expect(await ask(false)).toEqual(blocked)
    frame()
    expect(await ask(false, 2)).toEqual(blocked)
    frame()
    expect(await ask(false, 3)).toEqual(clear)
    expect(await ask(true, 2)).toEqual(blocked)
  })

  it('wartet auch nach dem Aushängen auf das tatsächliche Entfernen der Fläche', async () => {
    const frame = holdFrames()
    const dialog = openPrivate()
    const element = dialog.element
    dialog.unmount()
    // Eine Ausblendanimation kann das Element nach dem Abbau noch im Dokument halten.
    document.body.append(element)
    try {
      await nextTick()
      frame()
      frame()
      frame()
      expect(await ask(false)).toEqual(blocked)
    } finally {
      element.remove()
    }
    frame()
    expect(await ask(false, 2)).toEqual(blocked)
    frame()
    frame()
    expect(await ask(false, 3)).toEqual(clear)
  })

  it('löst beim Wiederöffnen nur die Sperre der ersten Instanz', async () => {
    const frame = holdFrames()
    const first = openPrivate()
    first.unmount()
    await nextTick()
    frame()
    const second = openPrivate()
    try {
      frame()
      expect(await ask(false)).toEqual(blocked)
      const environment = useEnvironmentStore()
      environment.environment = { path: 'D:/neu', name: 'neu' }
      expect(await ask(false, 2)).toEqual(blocked)
    } finally {
      second.unmount()
    }
    await nextTick()
    frame()
    frame()
    expect(await ask(true, 2)).toEqual(blocked)
    expect((await ask(false, 3)).environment).toBe('D:/neu')
  })
})
