// Ein Lauf von Hand ohne Trace, um seine Mehrzeit zu messen (testing/112): electron-e2e.yml reicht die Eingabe
// `trace` an electron-e2e-plattform.yml durch, die nur bei `aus` MINIMAP_E2E_TRACE=0 setzt.
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import * as v from 'valibot'
import { expect, it } from 'vitest'

const read = (name: string): unknown =>
  parse(readFileSync(new URL(`../../../.github/workflows/${name}`, import.meta.url), 'utf8'))

const caller = v.parse(
  v.object({
    on: v.object({
      workflow_dispatch: v.object({
        inputs: v.object({ trace: v.object({ default: v.string(), options: v.array(v.string()) }) })
      })
    }),
    concurrency: v.object({ group: v.string() }),
    jobs: v.record(v.string(), v.object({ with: v.optional(v.record(v.string(), v.unknown())) }))
  }),
  read('electron-e2e.yml')
)
const platform = v.parse(
  v.object({
    on: v.object({
      workflow_call: v.object({ inputs: v.object({ trace: v.object({ default: v.string(), type: v.string() }) }) })
    }),
    jobs: v.object({ electron: v.object({ env: v.record(v.string(), v.string()) }) })
  }),
  read('electron-e2e-plattform.yml')
)

it('bietet von Hand an und aus an, Vorgabe an', () => {
  expect(caller.on.workflow_dispatch.inputs.trace).toMatchObject({ default: 'an', options: ['an', 'aus'] })
})

it('reicht nur `aus` durch; nachts, im Pull Request und aus anderen Aufrufern bleibt der Trace an', () => {
  for (const system of ['linux', 'windows', 'macos'])
    expect(caller.jobs[system]?.with?.['trace'], system).toBe("${{ inputs.trace == 'aus' && 'aus' || 'an' }}")
  expect(platform.on.workflow_call.inputs.trace).toEqual({ type: 'string', default: 'an' })
  // Leer heißt an (tests/e2e/support/trace.mjs).
  expect(platform.jobs.electron.env['MINIMAP_E2E_TRACE']).toBe("${{ inputs.trace == 'aus' && '0' || '' }}")
})

it('lässt einen Lauf mit und einen ohne Trace nebeneinander laufen', () => {
  expect(caller.concurrency.group.endsWith("${{ inputs.trace && format('-{0}', inputs.trace) || '' }}")).toBe(true)
})
