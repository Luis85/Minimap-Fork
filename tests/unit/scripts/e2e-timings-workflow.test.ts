// Der Nachtlauf zieht tests/e2e/timings.json nach (.github/workflows/electron-e2e.yml, Job `timings`, testing/109).
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import * as v from 'valibot'
import { expect, it } from 'vitest'

const step = v.object({
  name: v.optional(v.string()),
  id: v.optional(v.string()),
  if: v.optional(v.string()),
  run: v.optional(v.string()),
  uses: v.optional(v.string()),
  with: v.optional(v.record(v.string(), v.union([v.string(), v.boolean()]))),
  env: v.optional(v.record(v.string(), v.string()))
})
const workflow = v.object({
  permissions: v.record(v.string(), v.string()),
  jobs: v.object({
    linux: v.object({}),
    timings: v.object({
      needs: v.string(),
      if: v.string(),
      permissions: v.record(v.string(), v.string()),
      steps: v.array(step)
    })
  })
})

const file = new URL('../../../.github/workflows/electron-e2e.yml', import.meta.url)
const { permissions, jobs } = v.parse(workflow, parse(readFileSync(file, 'utf8')))
const timings = jobs.timings
const run = timings.steps.map(({ run: script }) => script ?? '').join('\n')

it('läuft nur nachts, nach dem grünen Linux-Strang', () => {
  expect(timings.needs).toBe('linux')
  expect(timings.if).toBe("github.event_name == 'schedule'")
})

it('darf als einziger Job schreiben und Pull Requests anlegen', () => {
  expect(permissions).toEqual({ contents: 'read' })
  expect(timings.permissions).toEqual({ contents: 'write', 'pull-requests': 'write' })
})

it('braucht nur Node, kein npm ci: Das Skript nutzt allein Node selbst', () => {
  const actions = timings.steps.flatMap(({ uses }) => (uses ? [uses.replace(/@.*/, '')] : []))
  expect(actions).toEqual(['actions/checkout', 'actions/setup-node', 'actions/download-artifact'])
  expect(run).not.toContain('npm ci')
})

it('liest die Berichte der drei Linux-Teile aus ihren Diagnose-Artefakten, ohne die weiteren Stufen', () => {
  const download = timings.steps.find(({ uses }) => uses?.startsWith('actions/download-artifact@'))
  expect(download?.with?.['pattern']).toBe('electron-e2e-diagnostics-linux-[0-9]')
  expect(run).toMatch(/node scripts\/measure\/e2e-timings\.mjs \S+ --write/)
})

it('schlägt die Zeiten nur über der Schwelle vor, auf festem Branch und ohne zweiten offenen Pull Request', () => {
  const propose = timings.steps.find(({ if: condition }) => condition?.includes('outputs.propose'))
  expect(propose?.if).toBe("steps.timings.outputs.propose == 'true'")
  expect(propose?.env?.['GH_TOKEN']).toBe('${{ github.token }}')
  expect(propose?.run).toContain('git push --force origin bot/e2e-timings')
  expect(propose?.run).toContain('gh pr list --head bot/e2e-timings --state open')
  expect(propose?.run).toContain('gh pr create')
  expect(propose?.run).toContain('git add tests/e2e/timings.json')
})
