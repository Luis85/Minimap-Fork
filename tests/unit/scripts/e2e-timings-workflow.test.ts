// Der Nachtlauf meldet neue Zeiten für tests/e2e/timings.json als Issue (.github/workflows/e2e-timings.yml, testarchitektur/70).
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
  on: v.record(v.string(), v.unknown()),
  permissions: v.record(v.string(), v.string()),
  jobs: v.object({
    linux: v.object({
      if: v.string(),
      permissions: v.record(v.string(), v.string()),
      outputs: v.record(v.string(), v.string()),
      steps: v.array(step)
    }),
    timings: v.object({
      needs: v.string(),
      if: v.string(),
      permissions: v.record(v.string(), v.string()),
      steps: v.array(step)
    })
  })
})

function read(name: string) {
  return readFileSync(new URL(`../../../.github/workflows/${name}.yml`, import.meta.url), 'utf8')
}
const { on, permissions, jobs } = v.parse(workflow, parse(read('e2e-timings')))
const timings = jobs.timings
const run = timings.steps.map(({ run: script }) => script ?? '').join('\n')

it('hält den aufrufbaren E2E-Lauf schreibfrei und nimmt nur den eigenen Nachtlauf von main an', () => {
  const source = read('electron-e2e')
  expect(source).not.toMatch(/:\s*write\b/)
  const e2e = v.parse(v.object({ name: v.string(), jobs: v.record(v.string(), v.unknown()) }), parse(source))
  expect(e2e.jobs).not.toHaveProperty('timings')
  expect(on).toEqual({ workflow_run: { workflows: [e2e.name], types: ['completed'], branches: ['main'] } })
  expect(jobs.linux.if.split(' && ')).toEqual([
    "github.repository == 'MichaelKayos/Minimap'",
    'github.event.workflow_run.head_repository.full_name == github.repository',
    "github.event.workflow.path == '.github/workflows/electron-e2e.yml'",
    "github.event.workflow_run.event == 'schedule'",
    "github.event.workflow_run.head_branch == 'main'",
    "(github.event.workflow_run.conclusion == 'success' || github.event.workflow_run.conclusion == 'failure')"
  ])
})

it('prüft alle Linux-Teile desselben Versuchs vor dem Job mit Schreibrecht', () => {
  const linux = jobs.linux
  expect(linux.permissions).toEqual({ actions: 'read' })
  expect(linux.steps).toHaveLength(1)
  const check = linux.steps[0]!
  expect(check.id).toBe('result')
  expect(check.env).toEqual({
    GH_TOKEN: '${{ github.token }}',
    RUN: '${{ github.event.workflow_run.id }}',
    ATTEMPT: '${{ github.event.workflow_run.run_attempt }}'
  })
  expect(check.run).toContain(
    'gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/actions/runs/$RUN/attempts/$ATTEMPT/jobs?'
  )
  const named = v.object({ name: v.string() })
  const platform = v.parse(
    v.object({ jobs: v.object({ build: named, 'electron-stages': named, package: named }) }),
    parse(read('electron-e2e-plattform'))
  )
  for (const { name } of Object.values(platform.jobs)) expect(check.run).toContain(`"Linux / ${name}"`)
  for (const shard of [1, 2, 3]) expect(check.run).toContain(`"Linux / Electron (${shard}/3)"`)
  expect(check.run).toContain('- map(select(.conclusion == "success") | .name)) == []')
  expect(check.run).toContain('echo "ready=$ready" >> "$GITHUB_OUTPUT"')
  expect(linux.outputs).toEqual({ ready: '${{ steps.result.outputs.ready }}' })
  expect(timings.needs).toBe('linux')
  expect(timings.if).toBe("needs.linux.outputs.ready == 'true'")
})

it('darf nur Issues schreiben, keine Branches und keine Pull Requests, und checkt ohne Zugangsdaten aus', () => {
  expect(permissions).toEqual({})
  expect(timings.permissions).toEqual({ actions: 'read', contents: 'read', issues: 'write' })
  const checkout = timings.steps.find(({ uses }) => uses?.startsWith('actions/checkout@'))
  expect(checkout?.with).toEqual({ 'persist-credentials': false })
  expect(run).not.toMatch(/git push|gh pr /)
})

it('braucht nur Node, kein npm ci: Die Skripte nutzen allein Node selbst', () => {
  const actions = timings.steps.flatMap(({ uses }) => (uses ? [uses.replace(/@.*/, '')] : []))
  expect(actions).toEqual(['actions/checkout', 'actions/setup-node', 'actions/download-artifact'])
  for (const { uses } of timings.steps) if (uses) expect(uses).toMatch(/@[a-f0-9]{40}$/)
  expect(run).not.toContain('npm ci')
})

it('liest die Berichte der drei Linux-Teile aus ihren Diagnose-Artefakten, ohne die weiteren Stufen', () => {
  const download = timings.steps.find(({ uses }) => uses?.startsWith('actions/download-artifact@'))
  expect(download?.with).toEqual({
    'github-token': '${{ github.token }}',
    'run-id': '${{ github.event.workflow_run.id }}',
    pattern: 'electron-e2e-diagnostics-linux-[0-9]',
    path: '${{ runner.temp }}/e2e-zeiten'
  })
  expect(run).toMatch(/node scripts\/measure\/e2e-timings\.mjs \S+ --write/)
})

it('meldet die Zeiten nur über der Schwelle als Issue, Werte über die Umgebung', () => {
  const report = timings.steps.find(({ if: condition }) => condition?.includes('outputs.propose'))
  expect(report?.if).toBe("steps.timings.outputs.propose == 'true'")
  expect(report?.env).toEqual({
    GH_TOKEN: '${{ github.token }}',
    RUN: '${{ github.event.workflow_run.id }}',
    BISHER: '${{ steps.timings.outputs.before }}',
    NEU: '${{ steps.timings.outputs.after }}',
    SHIFT: '${{ steps.timings.outputs.shift }}'
  })
  expect(report?.run).toBe(
    'node scripts/nachtlauf/zeiten-melden.mjs --run="$RUN" --before="$BISHER" --after="$NEU" --shift="$SHIFT"'
  )
  expect(run).not.toContain('${{')
})
