/** Der Code der Ansichten (oberflaechen-architektur/22): einmal laden, Fehlschläge nicht merken, `eager` vorab. */
import { describe, expect, it, vi } from 'vitest'
import { breaksView, isBlank, loadedView, loadEagerViews, loadView } from '@src/renderer/src/frame/view-loading'

describe('view-loading', () => {
  it('lädt für mehrere Plätze zugleich nur einmal und hat die Komponente danach sofort', async () => {
    const component = {}
    const load = vi.fn(async () => ({ default: component }))
    expect(loadedView(load)).toBeUndefined()
    expect(await Promise.all([loadView(load), loadView(load)])).toEqual([component, component])
    expect(load).toHaveBeenCalledTimes(1)
    expect(loadedView(load)).toBe(component)
  })

  it('merkt sich keinen Fehlschlag: Der nächste Aufruf lädt neu', async () => {
    const component = {}
    const load = vi.fn(async () => ({ default: component })).mockRejectedValueOnce(new Error('weg'))
    await expect(loadView(load)).rejects.toThrow('weg')
    expect(loadedView(load)).toBeUndefined()
    expect(await loadView(load)).toBe(component)
  })

  it('auch nicht den eines Laders, der gleich wirft, statt abzulehnen', async () => {
    const component = {}
    const load = vi
      .fn(async () => ({ default: component }))
      .mockImplementationOnce(() => {
        throw new Error('gleich weg')
      })
    await expect(loadView(load)).rejects.toThrow('gleich weg')
    expect(await loadView(load)).toBe(component)
  })

  it('ein Modul ohne default ist ein Fehlschlag', async () => {
    const load = async () => ({}) as { default: object }
    await expect(loadView(load)).rejects.toThrow('default')
    expect(loadedView(load)).toBeUndefined()
  })

  it('lädt vorab nur, was eager ist, und ein Fehlschlag dort bleibt still', async () => {
    const [eager, late] = [vi.fn(async () => ({ default: {} })), vi.fn(async () => ({ default: {} }))]
    const broken = vi.fn(async () => Promise.reject(new Error('weg')))
    loadEagerViews([
      { load: eager, spec: { eager: true } },
      { load: late, spec: {} },
      { load: broken, spec: { eager: true } }
    ])
    await vi.waitFor(() => expect(loadedView(eager)).toBeDefined())
    expect(broken).toHaveBeenCalledTimes(1)
    expect(late).not.toHaveBeenCalled()
  })

  it('nur Fehler aus Aufbau und Zeichnen lassen eine Ansicht ausfallen, auch mit den Nummern der gepackten App', () => {
    for (const info of ['setup function', 'render function', 'component update'])
      expect([info, breaksView(info)]).toEqual([info, true])
    for (const info of ['native event handler', 'watcher callback', 'mounted hook'])
      expect([info, breaksView(info)]).toEqual([info, false])
    const packed = (id: number | string) => breaksView(`https://vuejs.org/error-reference/#runtime-${id}`)
    expect([0, 1, 15].map(packed)).toEqual([true, true, true])
    expect([5, 10, 11, 'm'].map(packed)).toEqual([false, false, false, false])
  })

  it('ohne Bild ist ein Platz, in dem nur Kommentare und leere Texte stehen', () => {
    const [element, text, comment] = [1, 3, 8].map((nodeType) => (textContent: string) => ({ nodeType, textContent }))
    expect(isBlank([])).toBe(true)
    expect(isBlank([text!(''), comment!('v-if'), text!(' \n ')])).toBe(true)
    expect(isBlank([comment!(''), element!('')])).toBe(false)
    expect(isBlank([comment!(''), text!('leer')])).toBe(false)
  })
})
