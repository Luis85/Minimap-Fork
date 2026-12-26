/** Wann der Rahmen einer Ansicht den Fokus gibt (oberflaechen-architektur/22), ohne Komponente. */
import { afterEach, describe, expect, it } from 'vitest'
import { dialogEnded, focusLost, takesFocusFrom, wantsFocus } from '@src/renderer/src/frame/view-focus'

afterEach(() => document.body.replaceChildren())

function stage() {
  document.body.innerHTML = '<button id="a"></button><button id="b"></button><div id="content"><input></div>'
  const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
  return { a: find('#a'), b: find('#b'), content: find('#content'), inside: find('input') }
}

describe('view-focus', () => {
  it('gibt den Fokus, solange er steht, wo er beim Zeigen stand, oder niemand ihn hat', () => {
    const { a, b, content } = stage()
    expect(takesFocusFrom({ active: a, content, covered: false }, a)).toBe(true)
    expect(takesFocusFrom({ active: document.body, content, covered: false }, a)).toBe(true)
    expect(takesFocusFrom({ active: b, content, covered: false }, a)).toBe(false)
  })

  it('nicht unter einem Overlay und nicht, wenn er schon in der Ansicht steht', () => {
    const { a, content, inside } = stage()
    expect(wantsFocus({ active: a, content, covered: true })).toBe(false)
    expect(wantsFocus({ active: inside, content, covered: false })).toBe(false)
    expect(focusLost(null)).toBe(true)
    expect(focusLost(inside)).toBe(false)
  })

  it('auf der Hülle selbst steht er noch nicht in der Ansicht', () => {
    const { a, content } = stage()
    expect(wantsFocus({ active: content, content, covered: false })).toBe(true)
    expect(takesFocusFrom({ active: content, content, covered: false }, a)).toBe(true)
  })

  it('ein Dialog endet erst, wenn nichts mehr offen ist; ein Menü ist keiner', () => {
    expect(dialogEnded(undefined, { kind: 'dialog' })).toBe(true)
    expect(dialogEnded(undefined, { kind: 'search' })).toBe(true)
    expect(dialogEnded({ kind: 'dialog' }, { kind: 'dialog' })).toBe(false)
    expect(dialogEnded(undefined, { kind: 'menu' })).toBe(false)
    expect(dialogEnded(undefined, undefined)).toBe(false)
  })
})
