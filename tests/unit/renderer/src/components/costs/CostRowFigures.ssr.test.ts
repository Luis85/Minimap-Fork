import { describe, expect, it } from 'vitest'
import CostRowFigures from '@src/renderer/src/components/costs/CostRowFigures.vue'
import { renderHtml, squeeze } from '../render.testutil'

describe('Zahlen einer Kostenzeile (kosten/06)', () => {
  it('rendert Betrag, „Tokens · % des Ordners“ und den neutralen Balken statisch', async () => {
    const html = squeeze(
      await renderHtml(CostRowFigures, {
        amount: { kind: 'known', usd: 12.5 },
        tokens: 1_234_567,
        share: 0.25,
        shareOf: 'folder'
      })
    ).replace(/\u00a0/g, ' ')
    expect(html).toContain('12,50 $')
    expect(html).toContain('<span class="visually-hidden"> geschätzt</span>')
    expect(html).toContain('1,2 Mio. Tokens · 25 % des Ordners')
    expect(html).toContain('<span class="cost-bar" aria-hidden="true">')
    expect(html).toContain('style="--ratio:0.25;"')
  })

  it('nennt einen unbekannten Preis in Worten und hält den Balken bei null', async () => {
    const html = squeeze(
      await renderHtml(CostRowFigures, { amount: { kind: 'unknown' }, tokens: 10, share: 0, shareOf: 'feature' })
    ).replace(/\u00a0/g, ' ')
    expect(html).toContain('<span class="unknown">Preis unbekannt</span>')
    expect(html).not.toContain('0,00')
    expect(html).toContain('10 Tokens · 0 % des Features')
    expect(html).toContain('style="--ratio:0;"')
  })
})
