import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { emptyBoard, withStroke } from '@src/shared/whiteboard/board'
import { useWhiteboardStore } from '@src/renderer/src/stores/whiteboard'

const drawn = withStroke(emptyBoard, { tool: 'pen', points: [0, 0, 9, 9], color: '#fff' })

beforeEach(() => setActivePinia(createPinia()))
afterEach(() => document.body.replaceChildren())

describe('Store der Whiteboards', () => {
  it('beginnt mit dem Laserpointer und sperrt die App nur mit Stift und Pfeil', () => {
    const store = useWhiteboardStore()
    expect([store.shown, store.blocking]).toEqual([false, false])
    store.toggle()
    expect([store.tool, store.blocking]).toEqual(['laser', false])
    store.tool = 'arrow'
    expect([store.shown, store.blocking]).toEqual([true, true])
    store.toggle()
    expect([store.shown, store.blocking]).toEqual([false, false])
    store.toggle()
    expect(store.tool).toBe('laser')
  })

  it('jede Seite hat ihre Zeichnung, auch nach Aus- und Einschalten', () => {
    const store = useWhiteboardStore()
    store.toggle()
    store.draw('a', drawn)
    store.close()
    store.toggle()
    expect(store.boardOf('a')).toBe(drawn)
    expect(store.boardOf('b')).toBeUndefined()
  })

  it('gibt den Fokus dorthin zurück, wo er beim Einschalten stand; Verschwundenes lässt es', () => {
    const store = useWhiteboardStore()
    const before = document.body.appendChild(document.createElement('button'))
    const other = document.body.appendChild(document.createElement('button'))
    before.focus()
    store.toggle()
    other.focus()
    store.returnFocus()
    expect(document.activeElement).toBe(before)
    other.focus()
    before.remove()
    store.returnFocus()
    expect(document.activeElement).toBe(other)
  })
})
