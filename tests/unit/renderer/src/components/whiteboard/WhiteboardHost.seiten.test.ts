import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import type { Board, Stroke } from '@src/shared/whiteboard/board'
import type { ListedWhiteboard } from '@src/shared/whiteboard/saved'
import { mountInFolder } from './WhiteboardSurface.testutil'

enableAutoUnmount(afterEach)
afterEach(() => document.body.replaceChildren())

const stroke = (id: string): Stroke => ({ id, tool: 'pen', points: [0, 0, 5, 5], color: '#ffffff' })
const page = (kind: 'grid' | 'archive') => ({
  key: kind,
  title: kind,
  view: { kind: 'kept' as const, view: { kind: 'page' as const, page: { kind } } }
})
const entry = (name: string, more: object = {}) =>
  ({ path: `Whiteboards/${name}.canvas`, name, version: 'v1', ...more }) as ListedWhiteboard

/** Das Whiteboard mit diesen Dateien am Speicherort. */
async function withFiles(files: Record<string, { file: ListedWhiteboard; board: Board }>) {
  const disk = new Map(Object.entries(files))
  const board = await mountInFolder({
    list: () => Promise.resolve({ files: [...disk.values()].map(({ file }) => file) }),
    open: ({ path }: { path: string }) =>
      Promise.resolve([...disk.values()].find(({ file }) => file.path === path) ?? { reason: 'missing' })
  })
  const pick = async (name: string) => {
    await board.button('Whiteboard öffnen').trigger('click')
    await flushPromises()
    await board.wrapper
      .findAll('dialog .file')
      .find((one) => one.text().includes(name))!
      .trigger('click')
    await flushPromises()
  }
  const settle = async () => {
    await flushPromises()
    await flushPromises()
  }
  const name = () => board.wrapper.find('.tools .name').text()
  const word = () => board.wrapper.find('.tools .word').text()
  return { ...board, disk, pick, settle, name, word }
}

const board = (...ids: string[]): Board => ({ strokes: ids.map(stroke), notes: [] })

describe('Whiteboard einer Seite (app-whiteboards/06)', () => {
  it('erscheint beim Einschalten von selbst; „Rückgängig“ nimmt nichts aus der Datei zurück', async () => {
    const { strokes, name, word, button } = await withFiles({
      a: { file: entry('Sessions', { page: page('grid') }), board: board('s1', 's2') }
    })
    expect([strokes().length, name(), word()]).toEqual([2, 'Sessions', 'Gespeichert'])
    expect(button('Rückgängig').attributes()).toHaveProperty('disabled')
  })

  it('speichert ohne Dialog unter dem Namen der Seite; die Datei nennt den Weg zu ihr', async () => {
    const { drag, press, saves, answers, wrapper, word } = await withFiles({})
    answers.push(entry('Sessions'))
    await drag([0, 0], [50, 50])
    await press('s', { ctrlKey: true })
    await flushPromises()
    expect(wrapper.find('dialog').exists()).toBe(false)
    expect(saves[0]!.target).toMatchObject({ kind: 'page', page: { view: page('grid').view } })
    expect(word()).toBe('Gespeichert')
  })

  it('was vor dem Laden gezeichnet wurde, kommt zur Datei dazu, ohne sie zu ersetzen', async () => {
    const { drag, strokes, view, settle, disk, word, saves, answers, press } = await withFiles({})
    await drag([0, 0], [50, 50])
    disk.set('a', { file: entry('Sessions', { page: page('grid') }), board: board('s1') })
    answers.push(entry('Sessions', { version: 'v2' }))
    await press('s', { ctrlKey: true })
    await settle()
    expect(strokes()).toHaveLength(2)
    expect(saves[0]!.target).toMatchObject({ kind: 'file', version: 'v1' })
    expect(word()).toBe('Gespeichert')
    await view.navigate({ type: 'page', kind: 'archive' })
    expect(strokes()).toHaveLength(0)
  })

  it('außen geändert: Unverändertes lädt neu, Ungespeichertes bleibt', async () => {
    const { strokes, view, settle, disk, drag } = await withFiles({
      a: { file: entry('Sessions', { page: page('grid') }), board: board('s1') }
    })
    const away = async () => {
      await view.navigate({ type: 'page', kind: 'archive' })
      await settle()
      await view.navigate({ type: 'grid' })
      await settle()
    }
    disk.set('a', { file: entry('Sessions', { page: page('grid'), version: 'v2' }), board: board('s1', 's2', 's3') })
    await away()
    expect(strokes()).toHaveLength(3)
    await drag([0, 0], [50, 50])
    disk.set('a', { file: entry('Sessions', { page: page('grid'), version: 'v3' }), board: board() })
    await away()
    expect(strokes()).toHaveLength(4)
  })

  it('gelöschte Datei: Die Zeichnung bleibt und wird beim Speichern eine neue', async () => {
    const { strokes, view, settle, disk, word, press, saves, answers } = await withFiles({
      a: { file: entry('Sessions', { page: page('grid') }), board: board('s1') }
    })
    disk.clear()
    await view.navigate({ type: 'page', kind: 'archive' })
    await settle()
    await view.navigate({ type: 'grid' })
    await settle()
    expect([strokes().length, word()]).toEqual([1, 'Nicht gespeichert'])
    answers.push(entry('Sessions'))
    await press('s', { ctrlKey: true })
    await settle()
    expect(saves[0]!.target.kind).toBe('page')
  })
})

describe('Whiteboard öffnen (app-whiteboards/06)', () => {
  const files = () => ({
    seite: { file: entry('Archiv', { page: page('archive') }), board: board('s1', 's2') },
    leer: { file: entry('Skizze'), board: board('s3') },
    weg: {
      file: entry('Altes Board', {
        page: {
          key: 'b',
          title: 'Board',
          view: { kind: 'kept', view: { kind: 'page', page: { kind: 'board', feature: 'gibt-es-nicht' } } }
        }
      }),
      board: board('s4')
    }
  })

  it('listet alle mit ihrer Art und sucht im Namen, auch unter 40 Dateien', async () => {
    const many = Object.fromEntries(
      Array.from({ length: 40 }, (_, at) => [`n${at}`, { file: entry(`Notiz ${at}`), board: board() }])
    )
    const { wrapper, button } = await withFiles({ ...files(), ...many })
    await button('Whiteboard öffnen').trigger('click')
    await flushPromises()
    const rows = () => wrapper.findAll('dialog .file').map((row) => row.text())
    expect(rows()).toHaveLength(43)
    expect(rows().filter((row) => row.includes('Seite'))).toHaveLength(2)
    await wrapper.get('dialog input[type="search"]').setValue('notiz 39')
    expect(rows()).toHaveLength(1)
    await wrapper.get('dialog input[type="search"]').setValue('fehlt')
    expect(wrapper.get('dialog').text()).toContain('Keine Whiteboards')
  })

  it('das einer Seite öffnet sich auf ihr, mit dem Laserpointer', async () => {
    const { pick, view, store, strokes } = await withFiles(files())
    await pick('Archiv')
    expect(view.view.kind).toBe('archive')
    expect([store.blank, store.tool, strokes().length]).toEqual([false, 'laser', 2])
  })

  it('ein leeres und eines, dessen Seite es nicht mehr gibt, öffnen auf der leeren Fläche, mit ihrer Datei', async () => {
    for (const [file, count] of [
      ['Skizze', 1],
      ['Altes Board', 1]
    ] as const) {
      const { pick, view, store, strokes, name, word, wrapper } = await withFiles(files())
      await pick(file)
      expect(view.view.kind).toBe('grid')
      expect([store.blank, strokes().length, name(), word()]).toEqual([true, count, file, 'Gespeichert'])
      wrapper.unmount()
    }
  })

  it('fragt vorher, wenn auf der leeren Fläche Ungespeichertes steht; „Abbrechen“ behält es', async () => {
    const { pick, store, drag, answer, strokes, editing } = await withFiles(files())
    store.openBlank()
    await flushPromises()
    await drag([0, 0], [50, 50])
    await drag([0, 0], [70, 70])
    await pick('Skizze')
    expect(editing.asking).toBeDefined()
    await answer('cancel')
    expect([store.blank, strokes().length]).toEqual([true, 2])
    await pick('Skizze')
    await answer('discard')
    expect(strokes()).toHaveLength(1)
  })
})
