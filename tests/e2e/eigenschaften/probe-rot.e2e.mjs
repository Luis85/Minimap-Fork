// Wegwerf-Probe (testarchitektur/127): ein absichtlich roter Fall, danach einer, der bis zum Abbruch wartet.
import { expect, test } from '../support/harness.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

nordlicht(() => {
  test.describe('Eigenschaft › Probe', () => {
    test('scheitert absichtlich', async () => {
      await test.step('Erster Schritt geht', async () => {
        expect(1).toBe(1)
      })
      await test.step('Zweiter Schritt scheitert absichtlich', async () => {
        expect('ist', 'Absichtlich roter Fall').toBe('soll')
      })
    })

    test('wartet bis zum Abbruch', async () => {
      test.setTimeout(600_000)
      await new Promise((resolve) => setTimeout(resolve, 590_000))
    })
  })
})
