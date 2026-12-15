import { it, expect, vi } from 'vitest'
import { absolutePath, sessionIdFrom } from '@src/shared/brands'
import { ticket } from '@tests/unit/builders'
import { memoryAppData } from '@tests/fakes/app-data'
import { config } from '../autopilot/start-ticket-world'
import { createAutomaticReview } from '@src/main/app/automatic-review'
import type { NativeSessions } from '@src/main/sessions'

const root = absolutePath('/demo')
const build = ticket({ stage: 'build', hash: '1' })
const ready = { ...build, stage: 'verify', hash: '2', comments: 'Urteil des Umsetzers' }
const report = {
  sessionId: sessionIdFrom('00000000-0000-4000-8000-000000000001')!,
  verdict: { date: '2026-12-15', verdict: 'accept', reason: 'OK' },
  observations: ['Dialog'],
  unchecked: []
} as const
type Input = Parameters<NativeSessions['review']>[1]
function setup() {
  const { appData } = memoryAppData()
  const review = vi.fn<NativeSessions['review']>(async (_root, input) => ({
    value: { ...report, revision: input.revision, observations: ['Dialog'], unchecked: [] }
  }))
  const material = vi.fn(async () => ({ brief: 'Auftrag', revision: 'a'.repeat(40), head: 'a'.repeat(40) }))
  const finding = vi.fn()
  const make = () => createAutomaticReview({ appData, review, material, notify: vi.fn(), finding })
  const service = make()
  const observe = (item = ready) => service.observe(root, [item], config)
  return { service, make, review, material, observe, finding }
}

it.each(['accept', 'return'] as const)('zählt nur eine tatsächlich beanstandete Fassung (%s)', async (verdict) => {
  const { service, review, observe, finding } = setup()
  service.set(root, true)
  await observe(build)
  review.mockImplementationOnce(async (_root, input) => ({
    value: {
      ...report,
      revision: input.revision,
      observations: ['Dialog'],
      unchecked: [],
      verdict: { ...report.verdict, verdict }
    }
  }))
  await observe()
  await observe()
  expect(finding).toHaveBeenCalledTimes(verdict === 'return' ? 1 : 0)
})
it('startet weder ohne Freigabe noch bei einem bereits prüfbaren Ticket', async () => {
  const { service, observe, review } = setup()
  await observe(build)
  await observe()
  expect(service.set(root, true)).toBe(true)
  await observe()
  await observe({ ...build, stage: 'ready' })
  await observe()
  expect(review).not.toHaveBeenCalled()
})
it('prüft einen Übergang genau einmal über parallele Meldungen und Neustart hinweg', async () => {
  const { service, observe, review, make } = setup()
  service.set(root, true)
  await observe(build)
  await Promise.all([observe(), observe()])
  expect(review).toHaveBeenCalledTimes(1)
  expect(review.mock.calls[0]?.[1].brief).not.toContain(ready.comments)
  const restarted = make()
  await restarted.observe(root, [build], config)
  await restarted.observe(root, [ready], config)
  expect(await restarted.read(root, ready.path, 'fremd')).toMatchObject({ state: 'stale', report: null })
  expect(await restarted.read(root, ready.path)).toMatchObject({ enabled: true, state: 'complete', report })
  expect(review).toHaveBeenCalledTimes(1)
  expect((await restarted.read(absolutePath('/other'), ready.path)).enabled).toBe(false)
})
it('bricht die Session auch bei einer Änderung außerhalb des Tickets ab', async () => {
  const { service, observe, review, material } = setup()
  service.set(root, true)
  await observe(build)
  review.mockImplementationOnce(
    (_root, input) =>
      new Promise((resolve) => {
        input.signal.addEventListener('abort', () => resolve({ reason: 'unavailable' }), { once: true })
      })
  )
  const finished = observe()
  await vi.waitFor(() => expect(review).toHaveBeenCalledOnce())
  const input = review.mock.calls[0]![1]
  expect(input.allowed()).toBe(true)
  material.mockResolvedValue({ brief: 'Neu', revision: 'b'.repeat(40), head: 'b'.repeat(40) })
  service.recheck(root)
  await vi.waitFor(() => expect(input.signal.aborted).toBe(true))
  expect(input.allowed()).toBe(false)
  await finished
  expect((await service.read(root, ready.path)).report).toBeNull()
})
it.each(['Widerruf', 'Fassung', 'Abbruch', 'ungeprüft'])('vermeidet eine Bestätigung bei %s', async (reason) => {
  const { service, observe, review, material } = setup()
  service.set(root, true)
  await observe(build)
  review.mockImplementationOnce(async (_root, input: Input) => {
    expect(input.allowed()).toBe(true)
    if (reason === 'Widerruf') {
      service.set(root, false)
      expect(input.signal.aborted).toBe(true)
      expect(input.allowed()).toBe(false)
    }
    if (reason === 'Fassung')
      material.mockResolvedValue({ brief: 'Neu', revision: 'b'.repeat(40), head: 'b'.repeat(40) })
    if (reason === 'Abbruch') return { reason: 'unavailable' }
    return {
      value: {
        ...report,
        revision: input.revision,
        observations: ['Dialog'],
        unchecked: reason === 'ungeprüft' ? ['Test'] : []
      }
    }
  })
  await observe()
  const state = await service.read(root, ready.path)
  expect(state.state).not.toBe('complete')
  if (reason === 'ungeprüft') expect(state.report?.unchecked).toEqual(['Test'])
})
