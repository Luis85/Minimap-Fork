/** Wo die Karten der Berichte im Verlauf stehen (remote-control/143). */
import { describe, expect, it } from 'vitest'
import { withPages } from '@src/main/device-sessions/page-cards'
import { chatHistory } from '@src/shared/remote/chat-history'
import { catalogueTexts } from '@src/shared/prompts/text-of'

const text = catalogueTexts('de')
const say = (sequence: number, words: string) => ({ kind: 'text-delta', sequence, text: words })
const use = (sequence: number) => ({
  ...{ kind: 'tool', sequence },
  tool: { actionId: `a${sequence}`, action: 'command', target: 'ls', status: 'completed', provenance: 'provider' }
})
const turn = (prompt: string, events: object[], observed?: Record<number, number>) => ({
  ...{ commandId: prompt, prompt, events, observed }
})
/** Nach „A“ legte der Agent den Bericht an, danach schrieb er „B“. */
const first = turn('eins', [say(1, 'A'), use(2), say(3, 'B')], { 1: 100, 2: 110, 3: 300 })
const second = turn('zwei', [say(4, 'C')], { 4: 500 })
const page = { id: 'stand', title: 'Stand', purpose: 'report' as const, project: 'shop', changedMs: 0 }

const itemOf = (history: object[], phase = 'free') =>
  ({ entry: { cwd: '/shop', conversation: { history, snapshot: { phase } } } }) as unknown as Parameters<
    typeof withPages
  >[1]

function placed(createdAt: number, turns: object[] = [first, second], part = {}) {
  const item = itemOf(turns)
  const entries = chatHistory(item as Parameters<typeof chatHistory>[0], text)
  const history = { from: 0, entries, ...part }
  return {
    entries,
    at: withPages(history, item, [{ createdAt, savedAt: [createdAt], page }], text).pages?.map((one) => one.at)
  }
}

describe('Karten im Verlauf', () => {
  it('stehen nach dem Eintrag, vor dem der Agent weiterschrieb', () => {
    const { entries, at } = placed(200)
    expect(entries.map((entry) => (entry.kind === 'tool' ? entry.name : entry.text))).toEqual([
      ...['eins', 'A', 'Befehl', 'B'],
      ...['zwei', 'C']
    ])
    expect(at).toEqual([3])
  })

  it('stehen am Ende des Auftrags, wenn danach nichts mehr kam', () => {
    expect(placed(400).at).toEqual([4])
    expect(placed(900).at).toEqual([6])
  })

  it('stehen nach einem Auftrag ohne Zeiten an seinem Ende', () => {
    expect(placed(50, [turn('alt', [say(1, 'A')]), second]).at).toEqual([2])
  })

  it('zählen das Geerbte eines Zweigs mit', () => {
    const { entries } = placed(200)
    expect(placed(200, undefined, { own: 4, entries: [...entries.slice(0, 4), ...entries] }).at).toEqual([7])
  })

  it('fehlen auf einer Seite des Verlaufs, zu der sie nicht gehören', () => {
    const { entries } = placed(200)
    expect(placed(200, undefined, { from: 4, entries: entries.slice(4) }).at).toBeUndefined()
  })
})

describe('Zeichen am Ende eines Auftrags (remote-control/254)', () => {
  const other = { ...page, id: 'zweite', title: 'Zweite' }
  function made(pages: { savedAt: number[]; page: typeof page }[], turns = [first, second], phase?: string, part = {}) {
    const item = itemOf(turns, phase)
    const entries = chatHistory(item as Parameters<typeof chatHistory>[0], text)
    const chatPages = pages.map((one) => ({ createdAt: one.savedAt[0]!, ...one }))
    return withPages({ from: 0, entries, ...part }, item, chatPages, text).made
  }

  it('steht am Ende des Auftrags, der die Seite anlegte', () => {
    expect(made([{ savedAt: [200], page }])).toEqual([{ at: 4, pages: [page] }])
  })

  it('steht auch dort, wo sie später neu wurde, je Auftrag einmal, mit demselben Stand', () => {
    expect(made([{ savedAt: [200, 250, 600, 700], page }])).toEqual([
      { at: 4, pages: [page] },
      { at: 6, pages: [page] }
    ])
  })

  it('nennt mehrere Seiten eines Auftrags zusammen', () => {
    expect(
      made([
        { savedAt: [200], page },
        { savedAt: [250], page: other }
      ])
    ).toEqual([{ at: 4, pages: [page, other] }])
  })

  it('fehlt, solange der Auftrag noch läuft, und bleibt an den fertigen', () => {
    expect(made([{ savedAt: [200, 600], page }], undefined, 'active')).toEqual([{ at: 4, pages: [page] }])
  })

  it('bleibt am Ende eines Auftrags ohne Antwort erreichbar', () => {
    expect(made([{ savedAt: [200], page }], [turn('eins', [use(1)], { 1: 100 })])).toEqual([{ at: 2, pages: [page] }])
  })

  it('zählt bei einem Zweig nur Eigenes und zählt das Geerbte mit', () => {
    const { entries } = placed(200)
    const inherited = { own: 4, entries: [...entries.slice(0, 4), ...entries] }
    expect(made([{ savedAt: [200], page }], undefined, undefined, inherited)).toEqual([{ at: 8, pages: [page] }])
  })
})
