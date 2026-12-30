/** Der Bauschritt, der Hover- und Druckzustände aus der Handyseite nimmt (remote-control/259). */
import { expect, it, vi } from 'vitest'
import { isPointerState, stillStyles } from '../../../scripts/phone/still-styles'

it.each([
  ['.a:hover', true],
  ['button:is(:hover, :active):not(:disabled)', true],
  [String.raw`.hover\:bg-elevated:hover`, true],
  [String.raw`:is(:where(.group):active .group-active\:bg-accented)`, true],
  [String.raw`.hover\:bg-elevated`, false],
  ['.a:not(:hover)', false],
  ['.a:focus-visible', false],
  ['.a:active-view-transition', false]
])('%s', (selector, expected) => {
  expect(isPointerState(selector)).toBe(expected)
})

it('nimmt aus einer Liste nur die betroffenen und sonst die ganze Regel', () => {
  const rule = (...selectors: string[]) => ({ selectors, remove: vi.fn() })
  const mixed = rule('.a:hover', '.a:focus-visible')
  stillStyles.Rule(mixed)
  expect(mixed.selectors).toEqual(['.a:focus-visible'])
  expect(mixed.remove).not.toHaveBeenCalled()
  const only = rule('.a:hover', '.a:active')
  stillStyles.Rule(only)
  expect(only.remove).toHaveBeenCalledOnce()
})
