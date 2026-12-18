import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { contract } from '@src/shared/contract'
import type {
  WhiteboardLibrary,
  WhiteboardScope,
  WhiteboardTransferPreviewResult,
  WhiteboardTransferResult
} from '@src/shared/contract/whiteboards'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { useWhiteboardLibraryStore } from '@src/renderer/src/stores/whiteboard-library'
import { useWhiteboardOverviewStore } from '@src/renderer/src/stores/whiteboard-overview'
import { useWhiteboardScopeStore } from '@src/renderer/src/stores/whiteboard-scope'
import WhiteboardsOverview from '@src/renderer/src/components/whiteboards/WhiteboardsOverview.vue'

/** Kopieren und Verschieben zwischen Projekt und Persönlich über das Kachelmenü (whiteboards/07). */

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
})

const libraries: Record<WhiteboardScope, WhiteboardLibrary> = {
  project: {
    scope: 'project',
    boards: [{ id: 'plan', path: 'docs/plan.canvas', name: 'Plan', archived: false }],
    groups: [],
    templates: [],
    views: { all: { pinned: ['plan'], order: [] } },
    truncated: false
  },
  personal: {
    scope: 'personal',
    boards: [{ id: 'Notizen.canvas', path: 'Notizen.canvas', name: 'Notizen', archived: false }],
    groups: [
      { id: 'g1', name: 'Produkt' },
      { id: 'g2', name: 'Recherche', parent: 'g1' }
    ],
    templates: [],
    views: {},
    truncated: false
  }
}

const previewText = JSON.stringify({
  nodes: [
    { id: 'a', type: 'text', text: 'Ziele', x: 0, y: 0, width: 200, height: 80 },
    { id: 'b', type: 'text', text: '', x: 240, y: 0, width: 200, height: 80 }
  ],
  edges: []
})

interface Answers {
  preview?: WhiteboardTransferPreviewResult
  transfer?: WhiteboardTransferResult[]
}

function mount(answers: Answers = {}) {
  const api = createFakeApi()
  api.answer(contract.whiteboards.library, ({ scope }) => libraries[scope])
  const preview = vi.fn(
    (): WhiteboardTransferPreviewResult =>
      answers.preview ?? {
        ok: true,
        text: previewText,
        hash: 'h1',
        replaced: [
          { id: 'b', kind: 'file', label: 'notiz.md' },
          { id: 'c', kind: 'session', label: '' }
        ]
      }
  )
  const results = [...(answers.transfer ?? [])]
  const transfer = vi.fn(
    ({
      to,
      name,
      group
    }: {
      to: WhiteboardScope
      name: string
      group?: string | undefined
    }): WhiteboardTransferResult =>
      results.shift() ?? {
        ok: true,
        board: {
          id: `${name}.canvas`,
          path: to === 'personal' ? `${name}.canvas` : `.minimap/whiteboards/${name}.canvas`,
          name,
          archived: false,
          ...(group !== undefined ? { group } : {})
        },
        source: 'kept'
      }
  )
  api.answer(contract.whiteboards.transferPreview, preview)
  api.answer(contract.whiteboards.transfer, transfer)
  const { wrapper } = mountWithApp(WhiteboardsOverview, { api, attach: true })
  mounted = wrapper
  return { wrapper, preview, transfer }
}

const dialog = () => document.querySelector<HTMLDialogElement>('dialog.whiteboard-transfer')
const confirmButton = () => dialog()!.querySelector<HTMLButtonElement>('button.confirm')!

async function open(wrapper: ReturnType<typeof mount>['wrapper'], label: string): Promise<void> {
  await flushPromises()
  await wrapper.get('.board-tile[data-id="plan"]').trigger('contextmenu')
  const entry = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((item) =>
    item.textContent?.includes(label)
  )
  entry!.click()
  await flushPromises()
}

async function type(name: string): Promise<void> {
  const input = dialog()!.querySelector<HTMLInputElement>('input')!
  input.value = name
  input.dispatchEvent(new Event('input'))
  await flushPromises()
}

async function choose(group: string): Promise<void> {
  const select = dialog()!.querySelector<HTMLSelectElement>('select')!
  select.value = group
  select.dispatchEvent(new Event('change'))
  await flushPromises()
}

async function submit(): Promise<void> {
  dialog()!.querySelector('form')!.dispatchEvent(new Event('submit'))
  await flushPromises()
}

describe('Nach „Persönlich“ kopieren', () => {
  it('zeigt Ausgangs- und Zielbereich, die Gruppen des Ziels und die ersetzten Bezüge in der Vorschau', async () => {
    const { wrapper, preview } = mount()
    await open(wrapper, 'Nach „Persönlich“ kopieren …')

    expect(preview).toHaveBeenCalledWith({ from: 'project', path: 'docs/plan.canvas', to: 'personal', name: 'Plan' })
    expect(dialog()!.querySelector('h1')?.textContent).toBe('Whiteboard kopieren')
    expect(dialog()!.querySelector('.route')?.textContent).toBe('Projekt → Persönlich')
    expect(dialog()!.querySelector('.target')?.textContent).toBe('Plan.canvas')
    expect(dialog()!.querySelector('input')!.value).toBe('Plan')
    expect([...dialog()!.querySelectorAll('option')].map((option) => option.textContent)).toEqual([
      'Ohne Gruppe',
      'Produkt',
      'Produkt / Recherche'
    ])
    expect(dialog()!.querySelector('.preview-box')?.textContent).toContain('2 Verweise werden neutral')
    expect([...dialog()!.querySelectorAll('.replaced li')].map((item) => item.textContent?.trim())).toEqual([
      'Datei · notiz.md',
      'Session'
    ])
    expect(dialog()!.querySelector('.removal')).toBeNull()
  })

  it('überträgt mit Name und Gruppe und zeigt das Ziel geöffnet in seiner Gruppe', async () => {
    const { wrapper, transfer } = mount()
    useWhiteboardOverviewStore().search('pla')
    await open(wrapper, 'Nach „Persönlich“ kopieren …')
    await type('Plan privat')
    await choose('g2')
    await submit()

    expect(transfer).toHaveBeenCalledWith({
      from: 'project',
      path: 'docs/plan.canvas',
      to: 'personal',
      name: 'Plan privat',
      id: 'plan',
      hash: 'h1',
      move: false,
      group: 'g2'
    })
    expect(dialog()).toBeNull()
    expect(useWhiteboardScopeStore().scope).toBe('personal')
    expect(useWhiteboardOverviewStore().view).toBe('g2')
    expect(useWhiteboardOverviewStore().query).toBe('')
    expect(useWhiteboardLibraryStore().opened).toEqual({
      scope: 'personal',
      path: 'Plan privat.canvas',
      name: 'Plan privat'
    })
  })

  it('sperrt einen im Ziel vergebenen Namen; ein Konflikt des Hauptprozesses lässt den Dialog offen', async () => {
    const { wrapper, transfer } = mount({ transfer: [{ reason: 'exists' }] })
    await open(wrapper, 'Nach „Persönlich“ kopieren …')

    await type('notizen')
    expect(confirmButton().disabled).toBe(true)
    expect(dialog()!.textContent).toContain('Name im Ziel bereits vergeben')
    await type('Neu')
    await submit()

    expect(transfer).toHaveBeenCalledOnce()
    expect(dialog()!.textContent).toContain('Name im Ziel bereits vergeben')
    expect(dialog()!.querySelector('input')!.value).toBe('Neu')
    expect(useWhiteboardScopeStore().scope).toBe('project')
  })

  it('lädt die Vorschau neu, wenn sich die Quelle geändert hat, und schickt danach den neuen Stand', async () => {
    const { wrapper, preview, transfer } = mount({ transfer: [{ reason: 'changed' }] })
    await open(wrapper, 'Nach „Persönlich“ kopieren …')
    await submit()

    expect(preview).toHaveBeenCalledTimes(2)
    expect(dialog()!.textContent).toContain('Board inzwischen geändert')
    await submit()
    expect(transfer).toHaveBeenCalledTimes(2)
    expect(dialog()).toBeNull()
  })

  it('schickt bei Abbruch nichts und lässt die Übersicht im Projekt', async () => {
    const { wrapper, transfer } = mount()
    await open(wrapper, 'Nach „Persönlich“ kopieren …')
    dialog()!.querySelector<HTMLButtonElement>('.actions .button.quiet')!.click()
    await flushPromises()

    expect(dialog()).toBeNull()
    expect(transfer).not.toHaveBeenCalled()
    expect(useWhiteboardLibraryStore().library?.scope).toBe('project')
  })

  it('sperrt die Bestätigung, solange die Vorschau fehlt', async () => {
    const { wrapper } = mount({ preview: { reason: 'missing' } })
    await open(wrapper, 'Nach „Persönlich“ kopieren …')

    expect(confirmButton().disabled).toBe(true)
    expect(dialog()!.querySelector('[role="alert"]')).not.toBeNull()
  })
})

describe('Nach „Persönlich“ verschieben', () => {
  it('nennt vor der Bestätigung das Entfernen am Ursprung', async () => {
    const { wrapper, transfer } = mount()
    await open(wrapper, 'Nach „Persönlich“ verschieben …')

    expect(dialog()!.querySelector('h1')?.textContent).toBe('Whiteboard verschieben')
    expect(dialog()!.querySelector('.removal')?.textContent).toBe('„Plan“ wird aus „Projekt“ entfernt.')
    await submit()
    expect(transfer).toHaveBeenCalledWith(expect.objectContaining({ move: true }))
  })

  it('meldet, wenn die Quelle bleiben musste, und öffnet trotzdem das Ziel', async () => {
    const { wrapper } = mount({
      transfer: [
        {
          ok: true,
          board: { id: 'Plan.canvas', path: 'Plan.canvas', name: 'Plan', archived: false },
          source: 'remove-failed'
        }
      ]
    })
    const notices = useNoticesStore()
    const shown = vi.spyOn(notices, 'showNotice')
    await open(wrapper, 'Nach „Persönlich“ verschieben …')
    await submit()

    expect(shown).toHaveBeenCalledWith('„Plan“ ließ sich aus „Projekt“ nicht entfernen.')
    expect(useWhiteboardLibraryStore().opened?.path).toBe('Plan.canvas')
  })
})
