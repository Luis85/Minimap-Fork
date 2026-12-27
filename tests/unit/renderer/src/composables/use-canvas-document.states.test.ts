import { describe, expect, it } from 'vitest'
import { CANVAS_EDIT_BYTES, type CanvasNode } from '@src/shared/canvas/model'
import { add, doc, find, node, patch, setup, state } from './use-canvas-document.testutil'

describe('Dokument einer Canvas', () => {
  it('zeigt invalidAtStart bei ungültigem ersten Stand', async () => {
    const { canvas, calls, advance } = setup()
    canvas.receive({ kind: 'text', text: '{"nodes":', hash: 'h1' })
    expect(canvas.mode.value).toBe('invalidAtStart')
    expect(canvas.doc.value).toBeUndefined()
    canvas.apply(add(node('b')))
    await advance(2000)
    expect(calls).toEqual([])
    // Ist die Datei fertig geschrieben, geht es los.
    canvas.receive(state(doc(node('a')), 'h2'))
    expect(canvas.mode.value).toBe('edit')
    expect(canvas.doc.value).toEqual(doc(node('a')))
  })

  it('zeigt unavailable, wenn die Datei beim Öffnen fehlt', () => {
    const { canvas } = setup()
    canvas.receive({ kind: 'unavailable', reason: 'missing' })
    expect(canvas.mode.value).toBe('unavailable')
    expect(canvas.doc.value).toBeUndefined()
  })

  it('hört bei gelöschter Datei auf zu speichern', async () => {
    const { canvas, calls, advance, written } = setup(doc(node('a')))
    canvas.apply(patch('a', { x: 10 }))
    canvas.receive({ kind: 'unavailable', reason: 'missing' })
    expect(canvas.notice.value).toEqual({ kind: 'deleted' })
    expect(find(canvas.doc.value, 'a')?.x).toBe(10)
    await advance(2000)
    expect(calls).toEqual([])

    await canvas.restore()
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({ baseHash: '', create: true })
    expect(find(written(0), 'a')?.x).toBe(10)
    expect(canvas.notice.value).toBeUndefined()

    canvas.apply(patch('a', { x: 20 }))
    await advance(500)
    expect(calls[1]).toMatchObject({ baseHash: 'eigen1', create: false })
  })

  it('merkt beim Schreiben, dass die Datei fehlt', async () => {
    const { canvas, calls, results, advance } = setup(doc(node('a')))
    results.push({ kind: 'failed', reason: 'missing', entry: 'a.canvas' })
    canvas.apply(patch('a', { x: 10 }))
    await advance(500)
    expect(canvas.notice.value).toEqual({ kind: 'deleted' })
    canvas.apply(patch('a', { x: 20 }))
    await advance(2000)
    expect(calls).toHaveLength(1)
  })

  it('meldet ein gescheitertes Schreiben und versucht es bei der nächsten Änderung erneut', async () => {
    const { canvas, calls, results, advance } = setup(doc(node('a')))
    results.push({ kind: 'failed', reason: 'locked', entry: 'a.canvas' })
    canvas.apply(patch('a', { x: 10 }))
    await advance(500)
    expect(canvas.notice.value).toEqual({
      kind: 'saveFailed',
      message: 'a.canvas: Ein anderes Programm hält die Datei.'
    })
    expect(canvas.dirty.value).toBe(true)
    await advance(2000)
    expect(calls).toHaveLength(1)
    canvas.apply(patch('a', { x: 20 }))
    await advance(500)
    expect(calls).toHaveLength(2)
    expect(canvas.notice.value).toBeUndefined()
    expect(canvas.dirty.value).toBe(false)
  })

  it('nur lesen über CANVAS_EDIT_BYTES', () => {
    {
      const { canvas } = setup()
      canvas.receive({ kind: 'tooLarge' })
      expect(canvas.mode.value).toBe('tooLarge')
      expect(canvas.doc.value).toBeUndefined()
    }
    {
      const { canvas } = setup()
      canvas.receive({ kind: 'text', text: ' '.repeat(CANVAS_EDIT_BYTES + 1), hash: 'h1' })
      expect(canvas.mode.value).toBe('tooLarge')
      expect(canvas.doc.value).toBeUndefined()
    }
    // Wächst sie erst beim Bearbeiten darüber, bleibt der letzte Stand zu sehen.
    {
      const { canvas } = setup(doc(node('a')))
      canvas.receive({ kind: 'tooLarge' })
      expect(canvas.mode.value).toBe('readOnly')
      expect(canvas.doc.value).toEqual(doc(node('a')))
      canvas.apply(patch('a', { x: 10 }))
      expect(find(canvas.doc.value, 'a')?.x).toBe(0)
    }
  })

  it('undo nimmt nur eigene Schritte zurück', async () => {
    const { canvas, calls, advance, written } = setup(doc(node('a'), node('b')))
    canvas.apply(patch('a', { x: 50 }))
    canvas.receive(state(doc(node('a'), node('b', { text: 'neu' })), 'h2'))
    expect(find(canvas.doc.value, 'a')?.x).toBe(50)
    canvas.undo()
    expect(find(canvas.doc.value, 'a')?.x).toBe(0)
    expect(find(canvas.doc.value, 'b')?.text).toBe('neu')
    canvas.redo()
    expect(find(canvas.doc.value, 'a')?.x).toBe(50)
    expect(find(canvas.doc.value, 'b')?.text).toBe('neu')
    canvas.undo()
    // Rückgängig speichert wie jede Änderung; hier gleicht es der Datei, also nichts.
    await advance(500)
    expect(calls).toEqual([])
    canvas.redo()
    await advance(500)
    expect(find(written(0), 'a')?.x).toBe(50)
    // Eine neue Änderung verwirft Wiederholen.
    canvas.undo()
    canvas.apply(patch('b', { x: 5 }))
    canvas.redo()
    expect(find(canvas.doc.value, 'a')?.x).toBe(0)
  })

  it('fasst einen Textfeld-Schritt zu einem Rückgängig zusammen', () => {
    const { canvas } = setup(doc(node('a')))
    canvas.apply(patch('a', { x: 10 }))
    canvas.apply(patch('a', { text: 'H' }), { undoGroup: 'feld' })
    canvas.apply(patch('a', { text: 'Ha' }), { undoGroup: 'feld' })
    canvas.apply(patch('a', { text: 'Hal' }), { undoGroup: 'feld' })
    canvas.undo()
    expect(find(canvas.doc.value, 'a')).toMatchObject({ x: 10, text: 'a' })
    canvas.undo()
    expect(find(canvas.doc.value, 'a')).toMatchObject({ x: 0, text: 'a' })
    canvas.redo()
    canvas.redo()
    expect(find(canvas.doc.value, 'a')).toMatchObject({ x: 10, text: 'Hal' })
  })

  it('ein neuer Dateiknoten und sein berichtigter Pfad sind ein Rückgängig', () => {
    const { canvas } = setup(doc(node('a')))
    canvas.apply(add(node('f', { type: 'file', file: 'notes/a.md' })), { undoGroup: 'file:1' })
    canvas.apply(patch('f', { file: 'a.md' }), { undoGroup: 'file:1' })
    expect(find(canvas.doc.value, 'f')?.file).toBe('a.md')
    canvas.undo()
    expect(find(canvas.doc.value, 'f')).toBeUndefined()
    canvas.redo()
    expect(find(canvas.doc.value, 'f')?.file).toBe('a.md')
  })

  it('flush schreibt sofort', async () => {
    const { canvas, calls, results, advance } = setup(doc(node('a')))
    expect(await canvas.flush()).toBe(true)
    expect(calls).toEqual([])
    canvas.apply(patch('a', { x: 10 }))
    expect(await canvas.flush()).toBe(true)
    expect(calls).toHaveLength(1)
    await advance(2000)
    expect(calls).toHaveLength(1)

    results.push({ kind: 'failed', reason: 'locked', entry: 'a.canvas' })
    canvas.apply(patch('a', { x: 20 }))
    expect(await canvas.flush()).toBe(false)
  })

  describe('Überschriebenes zurückholen', () => {
    /** Eigene Änderung an a.text und außen eine andere: außen gewinnt, der Hinweis bleibt. */
    async function conflict() {
      const ctx = setup(doc(node('a'), node('b')))
      ctx.canvas.apply(patch('a', { text: 'mein', x: 5 }))
      ctx.canvas.receive(state(doc(node('a', { text: 'fremd' }), node('b', { x: 40 })), 'h2'))
      await ctx.advance(0)
      return ctx
    }

    it('der Hinweis trägt den eigenen Stand von vor dem Zusammenführen', async () => {
      const { canvas } = await conflict()
      expect(find(canvas.doc.value, 'a')?.text).toBe('fremd')
      const notice = canvas.notice.value
      expect(notice?.kind).toBe('overwritten')
      if (notice?.kind === 'overwritten') expect(find(notice.mine, 'a')?.text).toBe('mein')
    })

    it('holt nur die Felder des Konflikts zurück und lässt anderes von außen stehen', async () => {
      const { canvas } = await conflict()
      canvas.restoreOverwritten()
      expect(find(canvas.doc.value, 'a')?.text).toBe('mein')
      expect(find(canvas.doc.value, 'b')?.x).toBe(40)
      expect(canvas.notice.value).toBeUndefined()
    })

    it('ist ein eigener Schritt: Rückgängig stellt die fremde Fassung wieder her, und es wird gespeichert', async () => {
      const { canvas, calls, advance, written } = await conflict()
      canvas.restoreOverwritten()
      await advance(500)
      expect(written(calls.length - 1).nodes.find((n) => n.id === 'a')?.text).toBe('mein')
      canvas.undo()
      expect(find(canvas.doc.value, 'a')?.text).toBe('fremd')
    })

    it('löscht ein Feld, das eigene Seite entfernt hat und außen gesetzt wurde', async () => {
      const { canvas, advance } = setup(doc(node('a', { color: '1' })))
      canvas.apply((d) => ({ ...d, nodes: d.nodes.map(({ color: _c, ...rest }) => rest as CanvasNode) }))
      canvas.receive(state(doc(node('a', { color: '3' })), 'h2'))
      await advance(0)
      expect(find(canvas.doc.value, 'a')?.color).toBe('3')
      canvas.restoreOverwritten()
      expect(find(canvas.doc.value, 'a')).not.toHaveProperty('color')
    })

    it.each(['Karte fehlt', 'nur lesbar'])(
      'verbraucht die Rückholung nicht, wenn sie gerade unmöglich ist: %s',
      async (why) => {
        // Hier kollidiert nur der Text. Eine eigene, noch nicht geschriebene Verschiebung
        // würde die Entfernung der Karte beim Zusammenführen verhindern.
        const { canvas } = setup(doc(node('a'), node('b')))
        canvas.apply(patch('a', { text: 'mein' }))
        canvas.receive(state(doc(node('a', { text: 'fremd' }), node('b')), 'h2'))
        const seen = canvas.notice.value
        expect(seen?.kind).toBe('overwritten')
        if (why === 'Karte fehlt') {
          canvas.receive(state(doc(node('b')), 'ohne'))
          expect(find(canvas.doc.value, 'a')).toBeUndefined()
        } else {
          canvas.receive({ kind: 'tooLarge' })
          expect(canvas.canEdit.value).toBe(false)
        }
        canvas.restoreOverwritten()
        expect(canvas.notice.value).toBe(seen)
        canvas.receive(state(doc(node('a', { text: 'fremd' }), node('b')), 'wieder'))
        canvas.restoreOverwritten()
        expect(find(canvas.doc.value, 'a')?.text).toBe('mein')
        expect(canvas.notice.value).toBeUndefined()
      }
    )

    it('hält bei zwei Konflikten an verschiedenen Karten beide eigenen Fassungen', async () => {
      const { canvas } = setup(doc(node('a'), node('b')))
      canvas.apply(patch('a', { text: 'mein A' }))
      const first = node('a', { text: 'fremd A' })
      canvas.receive(state(doc(first, node('b')), 'h2'))
      canvas.apply(patch('b', { text: 'mein B' }))
      canvas.receive(state(doc(first, node('b', { text: 'fremd B' })), 'h3'))
      canvas.restoreOverwritten()
      expect(find(canvas.doc.value, 'a')?.text).toBe('mein A')
      expect(find(canvas.doc.value, 'b')?.text).toBe('mein B')
      expect(canvas.notice.value).toBeUndefined()
    })

    it('holt nur erreichbare Karten zurück und behält die übrigen bis zur Rückkehr', () => {
      const { canvas } = setup(doc(node('a'), node('b')))
      canvas.apply(patch('a', { text: 'mein A' }))
      canvas.apply(patch('b', { text: 'mein B' }))
      const first = node('a', { text: 'fremd A' })
      const second = node('b', { text: 'fremd B' })
      canvas.receive(state(doc(first, second), 'h2'))
      canvas.receive(state(doc(second), 'ohne'))
      canvas.restoreOverwritten()
      expect(canvas.doc.value?.nodes.map((n) => n.text)).toEqual(['mein B'])
      expect(canvas.notice.value).toMatchObject({ kind: 'overwritten', conflicts: [{ id: 'a' }] })
      canvas.receive(state(doc(first, second), 'wieder'))
      canvas.restoreOverwritten()
      expect(find(canvas.doc.value, 'a')?.text).toBe('mein A')
      expect(find(canvas.doc.value, 'b')?.text).toBe('mein B')
      expect(canvas.notice.value).toBeUndefined()
    })

    it('behält bei weiteren Kollisionen je Feld die jüngste eigene Fassung', () => {
      const { canvas } = setup(doc(node('a')))
      canvas.apply(patch('a', { text: 'zuerst', x: 5 }))
      canvas.receive(state(doc(node('a', { text: 'fremd', x: 10 })), 'h2'))
      canvas.apply(patch('a', { text: 'danach' }))
      canvas.receive(state(doc(node('a', { text: 'erneut', x: 10, y: 7 })), 'h3'))
      canvas.restoreOverwritten()
      expect(find(canvas.doc.value, 'a')).toMatchObject({ text: 'danach', x: 5, y: 7 })
      expect(canvas.notice.value).toBeUndefined()
    })

    it('K8 lässt die Rückholung nach Schreibfehler und fremdem Ersatz erreichbar', async () => {
      const { canvas, results, written } = setup(doc(node('a')))
      canvas.apply(patch('a', { text: 'mein' }))
      results.push({ kind: 'failed', reason: 'locked', entry: 'a.canvas' })
      expect(await canvas.flush()).toBe(false)
      expect(canvas.notice.value?.kind).toBe('saveFailed')
      canvas.receive(state(doc(node('a', { text: 'fremd' })), 'h2'))
      expect(canvas.dirty.value).toBe(false)
      expect(canvas.notice.value?.kind).toBe('overwritten')
      canvas.restoreOverwritten()
      expect(await canvas.flush()).toBe(true)
      expect(find(written(1), 'a')?.text).toBe('mein')
      expect(canvas.notice.value).toBeUndefined()
    })

    it('K8 lässt die Rückholung weitere Karten und Verbindungen mit derselben ID unverändert speichern', async () => {
      const { canvas, written } = setup(doc(node('a'), node('b')))
      canvas.apply(patch('a', { text: 'mein' }))
      const first = node('a', { text: 'fremd' })
      const later = [node('b', { text: 'B1' }), node('a', { text: 'A2' }), node('b', { text: 'B2' })]
      const edges = ['K1', 'K2'].map((label) => ({ id: 'kante', fromNode: 'a', toNode: 'b', label }))
      canvas.receive(state({ nodes: [first, ...later], edges }, 'h2'))
      expect(canvas.notice.value?.kind).toBe('overwritten')
      canvas.restoreOverwritten()
      expect(await canvas.flush()).toBe(true)
      expect(written(0)).toEqual({ nodes: [{ ...first, text: 'mein' }, ...later], edges })
    })

    it('tut nichts ohne diesen Hinweis', () => {
      const { canvas } = setup(doc(node('a')))
      canvas.restoreOverwritten()
      expect(canvas.dirty.value).toBe(false)
    })
  })

  describe('Bearbeiten ruht', () => {
    it('canEdit gilt nur im Stand edit und ohne ruhendes Speichern', async () => {
      const { canvas } = setup()
      expect(canvas.canEdit.value).toBe(false)
      canvas.receive(state(doc(node('a')), 'h1'))
      expect(canvas.canEdit.value).toBe(true)
      canvas.receive({ kind: 'text', text: '{"nodes":[{"id":"a"', hash: 'h2' })
      expect(canvas.canEdit.value).toBe(false)
      canvas.receive(state(doc(node('a')), 'h3'))
      expect(canvas.canEdit.value).toBe(true)
      canvas.receive({ kind: 'unavailable', reason: 'missing' })
      expect(canvas.canEdit.value).toBe(false)
    })

    it('apply, Rückgängig und Wiederholen tun bei ungültiger oder gelöschter Datei nichts', () => {
      const { canvas } = setup(doc(node('a')))
      canvas.apply(patch('a', { x: 10 }))
      canvas.undo()
      canvas.receive({ kind: 'text', text: '{"nodes":[{"id":"a"', hash: 'h2' })
      canvas.apply(patch('a', { x: 20 }))
      canvas.redo()
      expect(find(canvas.doc.value, 'a')?.x).toBe(0)
      canvas.receive(state(doc(node('a')), 'h3'))
      canvas.receive({ kind: 'unavailable', reason: 'missing' })
      canvas.apply(patch('a', { x: 30 }))
      expect(find(canvas.doc.value, 'a')?.x).toBe(0)
    })
  })

  it('tut nach dispose nichts mehr', async () => {
    const { canvas, calls, advance } = setup(doc(node('a')))
    canvas.apply(patch('a', { x: 10 }))
    canvas.dispose()
    await advance(2000)
    canvas.receive(state(doc(node('b')), 'h2'))
    canvas.apply(patch('a', { x: 20 }))
    expect(find(canvas.doc.value, 'a')?.x).toBe(10)
    expect(calls).toEqual([])
  })
})
