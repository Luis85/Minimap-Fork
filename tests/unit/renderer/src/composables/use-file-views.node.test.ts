import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, shallowRef } from 'vue'
import { useFileViews } from '@src/renderer/src/composables/use-file-views'
import { usePluginStates } from '@src/renderer/src/composables/use-plugin-states'
import { usePluginSlotsStore } from '@src/renderer/src/stores/plugin-slots'
import type { FilePreview } from '@src/shared/explorer'
import type { ReaderSettings } from '@src/shared/settings'

// Der Arbeits-Thread rendert nicht ohne Fenster; die Darstellung hat eigene Tests.
vi.mock('@src/renderer/src/composables/use-rendered-preview', () => ({
  useRenderedPreview: () => ({
    html: computed(() => '<p>x</p>'),
    pending: computed(() => false),
    blocks: computed(() => []),
    renderedSource: computed(() => 'x')
  })
}))

// Die Canvas bringt ihre Erweiterung als Inhaltsart der Felder (erweiterungen/08): hier eine Ansicht zum Schein.
const banner = (mode: string) => `Hinweis ${mode}`
beforeEach(() => {
  setActivePinia(createPinia())
  const view = { load: () => Promise.resolve({ default: {} }), banner }
  usePluginSlotsStore().parts = [{ id: 'canvas', slots: { ...emptySlots(), paneKinds: [['canvas', view]] } }]
})

function emptySlots() {
  return {
    followers: [],
    searchSources: [],
    statusItems: [],
    folderSettings: [],
    sidebarLists: [],
    ribbonCounts: {},
    sessionOverviewItems: [],
    agentProfiles: undefined,
    paneKinds: [],
    dialogs: [],
    ticketHints: [],
    worktreeView: undefined
  }
}

const text = (fields: Partial<Extract<FilePreview, { kind: 'text' }>> = {}): FilePreview => ({
  kind: 'text',
  text: '# Titel',
  truncated: false,
  hash: 'h1',
  ...fields
})

function setup(name: string, shown: FilePreview | undefined = text(), editing = true) {
  const preview = shallowRef(shown)
  const views = useFileViews({
    name,
    preview: () => preview.value,
    editing: () => editing,
    draft: () => 'Entwurf',
    mode: 'read',
    notice: () => undefined,
    reader: () => ({ theme: 'paper' }) as unknown as ReaderSettings
  })
  return { views, preview }
}

describe('useFileViews (wie die Vorschau eine Datei zeigt)', () => {
  it('Markdown: gelesen, im Editor der Entwurf, umschaltbar; als Quelltext kein Markdown mehr', () => {
    const { views } = setup('Plan.md')
    expect(views.asMarkdown.value).toBe(true)
    expect(views.markdownSource.value).toBe(false)
    expect(views.text.value).toBe('Entwurf')
    expect(views.modeSwitch.value).toBe(true)
    expect(views.readerPresentation.value).toMatchObject({ 'data-reader-theme': 'paper' })
    views.mode.value = 'source'
    expect(views.asMarkdown.value).toBe(false)
    expect(views.markdownSource.value).toBe(true)
    expect(views.readerPresentation.value).toEqual({})
  })

  it('große Markdown-Dateien liest es abschnittsweise: kein ganzer Text, immer gelesen', () => {
    const { views } = setup('Gross.md', text({ markdownMode: 'large' }))
    expect(views.paged.value).toBe('large')
    expect(views.text.value).toBeUndefined()
    views.mode.value = 'source'
    expect(views.asMarkdown.value).toBe(true)
  })

  it('HTML im Rahmen, zu groß oder als Quelltext; nur der Quelltext kann gekürzt sein', () => {
    const framed = setup('index.html', text({ frameUrl: 'minimap://frame/1', truncated: true }))
    expect(framed.views.frameUrl.value).toBe('minimap://frame/1')
    expect(framed.views.truncated.value).toBe(false)
    framed.views.showSource.value = true
    expect(framed.views.frameUrl.value).toBeUndefined()
    expect(framed.views.truncated.value).toBe(true)
    expect(setup('index.html', text({ tooLargeToRender: true })).views.htmlTooLarge.value).toBe(true)
  })

  it('eine Canvas bearbeitet nie der Texteditor; ohne brauchbaren Stand zeigt sie den Quelltext mit Hinweis', () => {
    const { views } = setup('Board.canvas')
    expect(views.editable.value).toBe(false)
    expect(views.text.value).toBe('# Titel')
    views.canvasMode.value = 'tooLarge'
    expect(views.showCanvas.value).toBe(false)
    expect(views.canvasBanner.value).toBe('Hinweis tooLarge')
  })

  it('läuft die Canvas nicht, ist eine Canvas-Datei Text, den der Editor bearbeitet (erweiterungen/08)', () => {
    usePluginStates().setEnabled('canvas', false)
    const { views } = setup('Board.canvas')
    expect(views.isCanvas.value).toBe(false)
    expect(views.editable.value).toBe(true)
    expect(views.canvasBanner.value).toBeUndefined()
  })

  it('Aufgaben zählen erst, wenn das Markdown gerendert ist', () => {
    expect(setup('Plan.md').views.taskSource.value).toBe('x')
    const code = setup('main.ts', text())
    expect(code.views.taskSource.value).toBeUndefined()
  })
})
