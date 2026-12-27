/** Wo die Karten der Berichte im Verlauf stehen (remote-control/143). */
import { describe, expect, it } from 'vitest'
import { withPages } from '@src/main/remote-control/page-cards'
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

function placed(createdAt: number, turns: object[] = [first, second], part = {}) {
  const item = { entry: { cwd: '/shop', conversation: { history: turns } } } as unknown as Parameters<
    typeof withPages
  >[1]
  const entries = chatHistory(item as Parameters<typeof chatHistory>[0], text)
  const history = { from: 0, entries, ...part }
  return { entries, at: withPages(history, item, [{ createdAt, page }], text).pages?.map((one) => one.at) }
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
