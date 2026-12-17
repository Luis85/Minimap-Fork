import { DOMWrapper, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi, type FakeApi } from '@tests/unit/fake-api'
import { contract } from '@src/shared/contract'
import type { WhiteboardCreateResult, WhiteboardLibrary, WhiteboardScope } from '@src/shared/contract/whiteboards'
import { useWhiteboardLibraryStore } from '@src/renderer/src/stores/whiteboard-library'
import WhiteboardCreateDialog from '@src/renderer/src/components/whiteboards/WhiteboardCreateDialog.vue'

/** „Neues Whiteboard“: Name und Ziel prüfen, nichts überschreiben, danach öffnen (whiteboard-canvas/02). */

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

/** Eine Bibliothek je Bereich; `create` legt wie der Hauptprozess an oder meldet `answer`. */
function fakeLibrary(answer?: WhiteboardCreateResult) {
  const boards: Record<WhiteboardScope, WhiteboardLibrary['boards']> = {
    project: [{ id: 'a', path: '.minimap/whiteboards/Plan.canvas', name: 'Plan', archived: false }],
    personal: []
  }
  const api = createFakeApi()
  api.answer(contract.whiteboards.library, ({ scope }) => ({
    scope,
    boards: [...boards[scope]],
    groups: [],
    templates: [],
    views: {},
    truncated: false
  }))
  api.answer(contract.whiteboards.create, ({ scope, name: typed }) => {
    if (answer) return answer
    const name = typed.trim()
    const prefix = scope === 'project' ? '.minimap/whiteboards/' : ''
    const board = { id: `${prefix}${name}.canvas`, path: `${prefix}${name}.canvas`, name, archived: false }
    boards[scope].push(board)
    return { board }
  })
  return api
}

async function dialog(scope: WhiteboardScope, api: FakeApi = fakeLibrary()) {
  const { wrapper } = mountWithApp(WhiteboardCreateDialog, { api, props: { scope }, attach: true })
  mounted = wrapper
  await useWhiteboardLibraryStore().load(scope)
  await flushPromises()
  const body = new DOMWrapper(document.body)
  return { wrapper, body, api, input: body.get<HTMLInputElement>('.whiteboard-create input') }
}

const target = (body: DOMWrapper<Element>) => body.get('.whiteboard-create .target-value').text()
const submit = (body: DOMWrapper<Element>) => body.get<HTMLButtonElement>('.whiteboard-create button[type="submit"]')

describe('Dialog „Neues Whiteboard“', () => {
  it('zeigt vor dem Erstellen das Ziel im gewählten Bereich', async () => {
    const { body, input } = await dialog('project')
    expect(body.get('#whiteboard-create-title').text()).toBe('Neues Whiteboard')
    expect(target(body)).toBe('Projekt .minimap/whiteboards/')
    expect(submit(body).element.disabled).toBe(true)
    await input.setValue('Skizze')
    expect(target(body)).toBe('Projekt .minimap/whiteboards/Skizze.canvas')
  })

  it('erlaubt im persönlichen Bereich den Namen eines Projektboards', async () => {
    const { body, input } = await dialog('personal')
    await input.setValue('Plan')
    expect(target(body)).toBe('Persönlich Plan.canvas')
    expect(body.find('[role="alert"]').exists()).toBe(false)
    expect(submit(body).element.disabled).toBe(false)
  })

  it('sperrt einen ungültigen oder vergebenen Namen und schreibt nichts', async () => {
    const { body, input, api } = await dialog('project')
    await input.setValue('a/b')
    expect(body.get('[role="alert"]').text()).toBe('Kein gültiger Dateiname')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(submit(body).element.disabled).toBe(true)
    await input.setValue('plan')
    expect(body.get('[role="alert"]').text()).toBe('Name bereits vergeben')
    await body.get('.whiteboard-create form').trigger('submit')
    await flushPromises()
    expect(api.whiteboards.create).not.toHaveBeenCalled()
  })

  it('Abbrechen schließt ohne Anlegen', async () => {
    const { wrapper, body, input, api } = await dialog('project')
    await input.setValue('Neu')
    await body.get('.whiteboard-create .actions .button.quiet').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(api.whiteboards.create).not.toHaveBeenCalled()
  })

  it('meldet eine Kollision im Hauptprozess, behält den Namen und öffnet nichts', async () => {
    const api = fakeLibrary({ reason: 'exists', entry: '.minimap/whiteboards/Neu.canvas' })
    const { wrapper, body, input } = await dialog('project', api)
    await input.setValue('Neu')
    await body.get('.whiteboard-create form').trigger('submit')
    await flushPromises()
    expect(body.get('[role="alert"]').text()).toBe('Name bereits vergeben')
    expect(input.element.value).toBe('Neu')
    expect(wrapper.emitted('close')).toBeUndefined()
    expect(useWhiteboardLibraryStore().opened).toBeUndefined()
  })

  it('meldet einen abgewiesenen Bereich mit dem Grund', async () => {
    const api = fakeLibrary({ reason: 'denied', entry: '.minimap/whiteboards/Neu.canvas' })
    const { body, input } = await dialog('project', api)
    await input.setValue('Neu')
    await body.get('.whiteboard-create form').trigger('submit')
    await flushPromises()
    expect(body.get('[role="alert"]').text()).toContain('.minimap/whiteboards/Neu.canvas')
  })

  it('legt an, lädt die Bibliothek neu und öffnet das Board', async () => {
    const { wrapper, body, input, api } = await dialog('project')
    await input.setValue(' Skizze ')
    await body.get('.whiteboard-create form').trigger('submit')
    await flushPromises()
    expect(api.whiteboards.create).toHaveBeenCalledWith({ scope: 'project', name: 'Skizze' })
    const library = useWhiteboardLibraryStore()
    expect(library.library?.boards.map((board) => board.name)).toEqual(['Plan', 'Skizze'])
    expect(library.opened).toEqual({ scope: 'project', path: '.minimap/whiteboards/Skizze.canvas', name: 'Skizze' })
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})
