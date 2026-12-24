import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import type { WhiteboardSave } from '@src/shared/whiteboard/saved'
import { board, entry, page, withFiles } from './WhiteboardHost.testutil'

enableAutoUnmount(afterEach)
afterEach(() => document.body.replaceChildren())

describe('Whiteboard öffnen (app-whiteboards/06)', () => {
  const files = () => ({
    seite: { file: entry('Archiv', { page: page('archive') }), board: board('s1', 's2') },
    leer: { file: entry('Skizze'), board: board('s3') },
    weg: {
      file: entry('Altes Board', {
        page: {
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

  it('die gerade bearbeitete Datei: „Speichern“ schreibt zuerst, danach steht der neue Stand da', async () => {
    const { pick, store, drag, answer, strokes, disk, word } = await withFiles(files(), {
      save: ({ board: saved }: WhiteboardSave) => {
        const file = entry('Skizze', { version: 'v2' })
        disk.set('leer', { file, board: saved })
        return Promise.resolve(file)
      }
    })
    await pick('Skizze')
    await drag([0, 0], [50, 50])
    await pick('Skizze')
    await answer('save')
    expect([store.blank, strokes().length, word()]).toEqual([true, 2, 'Gespeichert'])
  })

  it('eine zweite Datei derselben Seite: Ungespeichertes entscheidet der Nutzer', async () => {
    const { pick, drag, answer, editing, strokes, name, saves, answers } = await withFiles({
      eins: { file: entry('Sessions', { page: page('grid') }), board: board('s1') },
      zwei: { file: entry('Zweites', { page: page('grid') }), board: board('s2', 's3', 's4') }
    })
    await drag([0, 0], [50, 50])
    await pick('Zweites')
    expect(editing.asking).toBeDefined()
    await answer('cancel')
    expect([strokes().length, name()]).toEqual([2, 'Sessions'])
    answers.push(entry('Sessions', { version: 'v2' }))
    await pick('Zweites')
    await answer('save')
    expect(saves[0]!.target).toMatchObject({ kind: 'file', path: 'Whiteboards/Sessions.canvas' })
    expect([strokes().length, name()]).toEqual([3, 'Zweites'])
  })

  it('ein Whiteboard, das sich nicht lesen lässt, steht mit seinem Grund in der Liste, eine fremde Canvas nicht', async () => {
    const { wrapper, button, unreadable } = await withFiles(files())
    unreadable.push(
      { path: entry('Groß').path, name: 'Groß', reason: 'too-large' },
      { path: entry('Fremd').path, name: 'Fremd', reason: 'not-a-whiteboard' }
    )
    await button('Whiteboard öffnen').trigger('click')
    await flushPromises()
    const rows = wrapper.findAll('dialog li').map((row) => row.text())
    expect(rows).toHaveLength(4)
    expect(wrapper.get('dialog .unreadable').text()).toContain('Groß')
  })

  it('zeigt höchstens 1.000 Zeilen; die Suche findet auch die übrigen', async () => {
    const many = Object.fromEntries(
      Array.from({ length: 1_005 }, (_, at) => {
        const name = `n${String(at).padStart(4, '0')}`
        return [name, { file: entry(name), board: board() }]
      })
    )
    const { wrapper, button } = await withFiles(many)
    await button('Whiteboard öffnen').trigger('click')
    await flushPromises()
    expect(wrapper.findAll('dialog .file')).toHaveLength(1_000)
    await wrapper.get('dialog input[type="search"]').setValue('n1004')
    expect(wrapper.findAll('dialog .file')).toHaveLength(1)
  })
})
