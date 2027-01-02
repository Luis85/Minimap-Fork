// Was tests/e2e/playwright.config.mjs für das Protokoll der CI festlegt.
import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllEnvs())

it('schreibt einen gescheiterten Fall sofort ins Protokoll, nicht erst am Ende des Laufs (testarchitektur/127)', async () => {
  vi.stubEnv('MINIMAP_E2E_ROOT', '/nirgends')
  const { default: config } = await import('../../e2e/playwright.config.mjs')
  expect(config.reporter).toContainEqual(['list', { printFailuresInline: true }])
})
