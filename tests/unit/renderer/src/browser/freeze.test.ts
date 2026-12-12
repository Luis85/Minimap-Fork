import { describe, expect, it } from 'vitest'
import { createFreezer, type FreezeEffects } from '@src/renderer/src/browser/freeze'

function effects(answer: Awaited<ReturnType<FreezeEffects['freeze']>> = { frozenId: 'f1', jpeg: new Uint8Array([1]) }) {
  const log: string[] = []
  let release: (() => void) | undefined
  const gate = { hold: false }
  const fx: FreezeEffects = {
    freeze: (tabId) => {
      log.push(`freeze ${tabId}`)
      return gate.hold
        ? new Promise((done) => {
            release = () => done(answer)
          })
        : Promise.resolve(answer)
    },
    hide: (tabId, frozenId) => void log.push(`hide ${tabId} ${frozenId}`),
    thaw: (tabId) => void log.push(`thaw ${tabId}`),
    conceal: (tabId) => void log.push(`conceal ${tabId}`),
    reveal: (tabId) => void log.push(`reveal ${tabId}`),
    show: (image) => void log.push(image ? 'bild' : 'bild weg'),
    frame: async () => void log.push('frame')
  }
  return { fx, log, gate, release: () => release?.() }
}

describe('Einfrieren unter einer Fläche der App', () => {
  it('friert ein, malt das Bild, verbirgt; taut auf und nimmt das Bild zwei Frames später weg', async () => {
    const { fx, log } = effects()
    const freezer = createFreezer(fx)
    await freezer.cover('t1')
    expect(log).toEqual(['freeze t1', 'bild', 'frame', 'hide t1 f1'])
    await freezer.uncover()
    expect(log.slice(4)).toEqual(['thaw t1', 'frame', 'frame', 'bild weg'])
  })

  it('verbirgt die View ohne Bild, wenn die Aufnahme abgewiesen wird, und setzt sie danach zurück', async () => {
    const { fx, log } = effects({ reason: 'busy' })
    const freezer = createFreezer(fx)
    await freezer.cover('t1')
    await freezer.uncover()
    expect(log).toEqual(['freeze t1', 'conceal t1', 'reveal t1'])
  })

  it('taut gleich wieder auf, wenn die Fläche vor der Aufnahme schließt', async () => {
    const { fx, log, gate, release } = effects()
    gate.hold = true
    const freezer = createFreezer(fx)
    const covering = freezer.cover('t1')
    await freezer.uncover()
    release()
    await covering
    expect(log).toEqual(['freeze t1', 'thaw t1'])
    expect(freezer.covered).toBe(false)
  })

  it('friert nur einmal ein, solange die Fläche liegt', async () => {
    const { fx, log } = effects()
    const freezer = createFreezer(fx)
    await freezer.cover('t1')
    await freezer.cover('t1')
    expect(log.filter((entry) => entry.startsWith('freeze'))).toHaveLength(1)
  })
})
