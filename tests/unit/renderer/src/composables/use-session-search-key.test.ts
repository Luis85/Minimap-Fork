import { afterEach, describe, expect, it } from 'vitest'
import { inLeftFrame } from '../../../../../src/renderer/src/composables/use-session-search-key'

describe('inLeftFrame', () => {
  afterEach(() => document.body.replaceChildren())

  function element(html: string, selector: string): Element {
    document.body.innerHTML = html
    const found = document.querySelector(selector)
    if (!found) throw new Error(selector)
    return found
  }

  it('zählt einen Knopf im Ribbon zur Seitenleiste (app-rahmen/65)', () => {
    expect(inLeftFrame(element('<nav id="environment-ribbon"><button>Dateien</button></nav>', 'button'))).toBe(true)
  })

  it('zählt eine Zeile in der Seitenleiste', () => {
    expect(inLeftFrame(element('<aside id="environment-explorer"><li>a</li></aside>', 'li'))).toBe(true)
  })

  it('zählt den Hauptbereich und Ziele ohne Element nicht', () => {
    expect(inLeftFrame(element('<main><input></main>', 'input'))).toBe(false)
    expect(inLeftFrame(null)).toBe(false)
    expect(inLeftFrame(window)).toBe(false)
  })
})
