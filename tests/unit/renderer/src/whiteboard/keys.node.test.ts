import { describe, expect, it } from 'vitest'
import { whiteboardKey } from '@src/renderer/src/whiteboard/keys'

const key = (key: string, more: Partial<Parameters<typeof whiteboardKey>[0]> = {}) =>
  whiteboardKey({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...more })

describe('Whiteboard: Tasten', () => {
  it('Buchstaben wählen das Werkzeug, auch groß', () => {
    expect(key('l')).toEqual({ kind: 'tool', tool: 'laser' })
    expect(key('p')).toEqual({ kind: 'tool', tool: 'pen' })
    expect(key('A')).toEqual({ kind: 'tool', tool: 'arrow' })
  })

  it('Esc schließt, Strg+Z und Cmd+Z nehmen zurück', () => {
    expect(key('Escape')).toEqual({ kind: 'close' })
    expect(key('z', { ctrlKey: true })).toEqual({ kind: 'undo' })
    expect(key('z', { metaKey: true })).toEqual({ kind: 'undo' })
  })

  it('andere Tasten und Kürzel der App gehören dem Whiteboard nicht', () => {
    expect(key('z')).toBeUndefined()
    expect(key('x')).toBeUndefined()
    expect(key('p', { ctrlKey: true })).toBeUndefined()
    expect(key('a', { metaKey: true })).toBeUndefined()
    expect(key('p', { altKey: true })).toBeUndefined()
    expect(key('z', { ctrlKey: true, shiftKey: true })).toBeUndefined()
  })
})
