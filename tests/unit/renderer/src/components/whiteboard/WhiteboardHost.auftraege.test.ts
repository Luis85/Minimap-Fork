import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { deferred } from '@tests/support/deferred'
import type { WhiteboardSave } from '@src/shared/whiteboard/saved'
import { board, entry, withFiles } from './WhiteboardHost.testutil'

enableAutoUnmount(afterEach)
afterEach(() => document.body.replaceChildren())

const save = { ctrlKey: true }

describe('Beim Beenden zählt jeder laufende Speicherauftrag', () => {
  const full = { reason: 'no-space' }
  const problem = 'Es ist kein Speicherplatz mehr frei.'

  async function savingPages() {
    const requests: WhiteboardSave[] = []
    const writes: ReturnType<typeof deferred<unknown>>[] = []
    const host = await withFiles(
      { sketch: { file: entry('Skizze'), board: board() } },
      {
        save(request: WhiteboardSave) {
          const write = deferred<unknown>()
          requests.push(request)
          writes.push(write)
          return write.promise
        }
      }
    )
    async function finish(index: number, reply: unknown) {
      writes[index]!.resolve(reply)
      await flushPromises()
    }
    const start = async () => {
      await host.press('s', save)
      await host.settle()
    }
    await host.drag([0, 0], [44, 44])
    await start()
    await host.button('Laserpointer').trigger('click')
    await host.view.navigate({ type: 'page', kind: 'archive' })
    await host.settle()
    await host.button('Stift').trigger('click')
    await host.drag([0, 0], [45, 45])
    await start()
    expect(requests.map(({ target }) => target.kind === 'page' && target.page.title)).toEqual(['Sessions', 'Archiv'])
    const complete = async (first: string) => {
      if (first === 'Sessions') await finish(0, entry('Sessions'))
      await finish(1, full)
      if (first === 'Archiv') await finish(0, entry('Sessions'))
    }
    const sketch = async () => {
      await host.pick('Skizze')
      await host.drag([0, 0], [90, 90])
    }
    return { ...host, requests, start, finish, complete, sketch }
  }

  it.each(['Sessions', 'Archiv'])('fragt nach dem Fehler im Archiv, erste Antwort zu %s', async (first) => {
    const host = await savingPages()
    const allowed = host.leaveWindow()
    await host.settle()
    await host.complete(first)
    expect(host.word()).toBe('Nicht gespeichert')
    expect(host.editing.asking?.detail).toBe(problem)
    expect(allowed()).toEqual([])
    await host.answer('cancel')
    expect(allowed()).toEqual([false])
    // Eine spätere Frage sieht nur noch flüchtige Seitenzeichnungen (Entscheidung 8).
    const next = host.leaveWindow()
    await host.settle()
    expect(next()).toEqual([true])
  })

  it.each(['Sessions', 'Archiv'])(
    'Verwerfen der Skizze deckt keinen Seitenfehler, erste Antwort zu %s',
    async (first) => {
      const host = await savingPages()
      await host.sketch()
      const allowed = host.leaveWindow()
      await host.settle()
      expect(host.editing.asking).toBeDefined()
      await host.complete(first)
      await host.answer('discard')
      expect(host.editing.asking?.detail).toBe(problem)
      expect(allowed()).toEqual([])
      await host.answer('save')
      expect(host.requests[2]?.target).toMatchObject({ kind: 'page', page: { title: 'Archiv' } })
      await host.finish(2, entry('Archiv'))
      expect(allowed()).toEqual([true])
    }
  )

  it.each([true, false])('nach einem neuen Versuch im Archiv zählt dessen Ergebnis, Erfolg %s', async (success) => {
    const host = await savingPages()
    const allowed = host.leaveWindow()
    await host.settle()
    await host.finish(1, full)
    await host.start()
    expect(host.requests[2]?.target).toMatchObject({ kind: 'page', page: { title: 'Archiv' } })
    await host.finish(2, success ? entry('Archiv') : { reason: 'failed' })
    // Ein Strich nach der erfolgreichen Sicherung ist wieder flüchtig.
    if (success) await host.drag([0, 0], [65, 65])
    expect(allowed()).toEqual([])
    await host.finish(0, entry('Sessions'))
    if (!success) {
      expect(host.editing.asking?.detail).toBe('Das ging nicht.')
      await host.answer('cancel')
    }
    expect(allowed()).toEqual([success])
  })

  it.each(['Rückgängig', 'Weiterzeichnen', 'unverändert'])(
    'nach „Verwerfen“ speichert die Skizze, während die Seite noch schreibt, dann %s',
    async (action) => {
      const host = await savingPages()
      await host.finish(0, entry('Sessions'))
      host.disk.set('sketch', { file: entry('Skizze'), board: board('alt') })
      await host.sketch()
      const allowed = host.leaveWindow()
      await host.settle()
      await host.answer('discard')
      await host.start()
      expect(host.requests[2]?.board.strokes).toHaveLength(2)
      if (action === 'Rückgängig') {
        await host.press('z', save)
        expect(host.strokes()).toHaveLength(1)
        expect(host.word()).toBe('Gespeichert')
      }
      if (action === 'Weiterzeichnen') await host.drag([0, 0], [55, 55])
      await host.finish(2, entry('Skizze', { version: 'v2' }))
      expect(host.store.drawingOf('blank')?.saved?.board.strokes).toHaveLength(2)
      expect(host.word()).toBe(action === 'unverändert' ? 'Gespeichert' : 'Nicht gespeichert')
      expect(allowed()).toEqual([])
      await host.finish(1, entry('Archiv'))
      expect(host.editing.asking).toBeUndefined()
      expect(allowed()).toEqual([action === 'unverändert'])
    }
  )

  it('nach erfolgreicher Wiederholung bleibt ein weiterer Strich auf der Seite flüchtig', async () => {
    const host = await savingPages()
    const allowed = host.leaveWindow()
    await host.settle()
    await host.complete('Sessions')
    expect(host.editing.asking?.detail).toBe(problem)
    await host.answer('save')
    expect(host.requests[2]?.board.strokes).toHaveLength(1)
    await host.drag([0, 0], [88, 88])
    await host.finish(2, entry('Archiv'))
    expect(host.word()).toBe('Nicht gespeichert')
    expect(host.editing.asking).toBeUndefined()
    expect(allowed()).toEqual([true])
  })

  it.each(['discard', 'save'])('ein neuer Auftrag hat seine eigene Frage, alte Antwort %s', async (choice) => {
    const host = await savingPages()
    const allowed = host.leaveWindow()
    await host.settle()
    await host.complete('Sessions')
    expect(host.editing.asking?.detail).toBe(problem)
    await host.start()
    await host.finish(2, { reason: 'failed' })
    await host.answer(choice)
    expect(host.requests).toHaveLength(3)
    expect(allowed()).toEqual([])
    expect(host.editing.asking?.detail).toBe('Das ging nicht.')
    await host.answer('cancel')
    expect(allowed()).toEqual([false])
  })

  it('ein zweiter Tastendruck während des Schreibens braucht nur eine Antwort zum Fehler', async () => {
    const host = await savingPages()
    await host.finish(0, entry('Sessions'))
    const allowed = host.leaveWindow()
    await host.settle()
    await host.start()
    await host.finish(1, full)
    expect(host.editing.asking?.detail).toBe(problem)
    await host.answer('discard')
    expect(host.requests).toHaveLength(2)
    expect(allowed()).toEqual([true])
  })

  it('fragt nur einmal nach der gescheiterten Sicherung der gezeigten Skizze', async () => {
    const host = await savingPages()
    await host.sketch()
    await host.start()
    const allowed = host.leaveWindow()
    await host.settle()
    await host.finish(2, full)
    expect(host.editing.asking?.detail).toBe(problem)
    await host.answer('discard')
    await host.finish(1, entry('Archiv'))
    await host.finish(0, entry('Sessions'))
    expect(host.editing.asking).toBeUndefined()
    expect(allowed()).toEqual([true])
  })

  it('zweimal Strg+S für die gezeigte Skizze, aber nur ein Schreibfehler und ein Verwerfen', async () => {
    const host = await savingPages()
    await host.complete('Sessions')
    await host.sketch()
    await host.start()
    const allowed = host.leaveWindow()
    await host.settle()
    await host.start()
    expect(host.requests).toHaveLength(3)
    await host.finish(2, full)
    expect(host.editing.asking?.detail).toBe(problem)
    await host.answer('discard')
    expect(host.requests).toHaveLength(3)
    expect(host.editing.asking).toBeUndefined()
    expect(allowed()).toEqual([true])
  })

  it('ein neuer Speicherfehler der Skizze während der Frage ist vom Verwerfen nicht gedeckt', async () => {
    const host = await savingPages()
    await host.sketch()
    const allowed = host.leaveWindow()
    await host.settle()
    expect(host.editing.asking).toBeDefined()
    await host.start()
    await host.finish(2, full)
    await host.complete('Sessions')
    await host.answer('discard')
    expect(host.editing.asking?.detail).toBe(problem)
    await host.answer('discard')
    expect(host.editing.asking?.detail).toBe(problem)
    await host.answer('cancel')
    expect(allowed()).toEqual([false])
  })

  it('nach dem Verwerfen scheitert ein neuer Speicherauftrag für die Skizze', async () => {
    const host = await savingPages()
    await host.sketch()
    const allowed = host.leaveWindow()
    await host.settle()
    await host.answer('discard')
    await host.start()
    await host.finish(2, full)
    await host.finish(1, entry('Archiv'))
    await host.finish(0, entry('Sessions'))
    expect(host.editing.asking?.detail).toBe(problem)
    await host.answer('cancel')
    expect(allowed()).toEqual([false])
  })
})
