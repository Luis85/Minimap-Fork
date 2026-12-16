// Der Workflow pakete.yml (release-workflow/02, 06): Arten des Laufs, Prüfungen vor einer Beta, Bedingungen der
// Bau-Jobs, Rechte und der Release-Entwurf. Ob GitHub ihn so ausführt, zeigt erst ein Lauf von Hand.
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'

const step = v.object({
  name: v.optional(v.string()),
  if: v.optional(v.string()),
  run: v.optional(v.string()),
  uses: v.optional(v.string()),
  with: v.optional(v.record(v.string(), v.unknown()))
})
const job = v.object({
  needs: v.optional(v.union([v.string(), v.array(v.string())])),
  if: v.optional(v.string()),
  uses: v.optional(v.string()),
  permissions: v.optional(v.record(v.string(), v.string())),
  env: v.optional(v.record(v.string(), v.string())),
  steps: v.optional(v.array(step), [])
})
const workflow = v.object({
  on: v.record(v.string(), v.unknown()),
  permissions: v.record(v.string(), v.string()),
  jobs: v.record(v.string(), job)
})
const choice = v.object({
  workflow_dispatch: v.object({
    inputs: v.object({ art: v.object({ default: v.string(), options: v.array(v.string()) }) })
  })
})

function read(name: string) {
  return parse(readFileSync(new URL(`../../../.github/workflows/${name}`, import.meta.url), 'utf8'))
}

const pakete = v.parse(workflow, read('pakete.yml'))
const { jobs } = pakete
const builds = ['windows', 'macos', 'linux'] as const
const needsOf = (needs: string | string[] | undefined) => (typeof needs === 'string' ? [needs] : (needs ?? []))

describe('Arten des Laufs', () => {
  it('startet nur von Hand, als Test-Build oder Beta-Release, Test-Build als Vorgabe', () => {
    expect(Object.keys(pakete.on)).toEqual(['workflow_dispatch'])
    const { art } = v.parse(choice, pakete.on).workflow_dispatch.inputs
    expect(art).toEqual({ default: 'Test-Build', options: ['Test-Build', 'Beta-Release'] })
  })

  it('reicht die Art an ci-version.mjs und prüft nur bei einer Beta, dass der Commit in main liegt', () => {
    const steps = jobs['version']?.steps ?? []
    expect(steps.find(({ run }) => run?.includes('ci-version.mjs'))?.run).toContain('"$ART"')
    const main = steps.find(({ run }) => run?.includes('merge-base --is-ancestor'))
    expect(main?.if).toBe("steps.v.outputs.kind == 'beta'")
    expect(main?.run).toContain('origin/main')
    expect(steps[0]?.with?.['fetch-depth']).toBe(0)
  })
})

describe('Prüfungen vor einer Beta (Entscheidung 23)', () => {
  it('ruft checks.yml und electron-e2e.yml nur bei einer Beta auf', () => {
    expect(jobs['pruefungen']).toMatchObject({ uses: './.github/workflows/checks.yml', needs: 'version' })
    expect(jobs['e2e']).toMatchObject({ uses: './.github/workflows/electron-e2e.yml', needs: 'version' })
    for (const name of ['pruefungen', 'e2e']) expect(jobs[name]?.if, name).toBe("needs.version.outputs.kind == 'beta'")
  })

  it.each(['checks.yml', 'electron-e2e.yml'])('%s lässt sich aufrufen', (name) => {
    expect(v.parse(v.object({ on: v.record(v.string(), v.unknown()) }), read(name)).on).toHaveProperty('workflow_call')
  })

  it('baut beim Test-Build trotz übersprungener Prüfungen, bei einer Beta erst nach beiden grün', () => {
    for (const system of builds) {
      expect(needsOf(jobs[system]?.needs), system).toEqual(['version', 'pruefungen', 'e2e'])
      const condition = jobs[system]?.if ?? ''
      expect(condition, system).toMatch(/^!cancelled\(\) && needs\.version\.result == 'success'/)
      expect(condition, system).toContain("needs.version.outputs.kind == 'ci' ||")
      expect(condition, system).toContain("needs.pruefungen.result == 'success' && needs.e2e.result == 'success'")
    }
  })

  it('sammelt nur, wenn alle drei Plattformen grün sind', () => {
    expect(needsOf(jobs['sammeln']?.needs)).toEqual(['version', ...builds])
    for (const system of builds) expect(jobs['sammeln']?.if).toContain(`needs.${system}.result == 'success'`)
  })
})

describe('Release-Entwurf (Entscheidungen 14, 16 und 18)', () => {
  const release = jobs['release']
  const runs = (release?.steps ?? []).flatMap(({ run }) => (run ? [run] : []))

  it('legt nur bei einer Beta nach dem Sammeln einen Entwurf als Pre-release am Commit an', () => {
    expect(needsOf(release?.needs)).toEqual(['version', 'sammeln'])
    expect(release?.if).toBe(
      "${{ !cancelled() && needs.version.outputs.kind == 'beta' && needs.sammeln.result == 'success' }}"
    )
    const create = runs.find((run) => run.startsWith('gh release create'))
    for (const part of ['"v$VERSION"', '--draft', '--prerelease', '--target "$COMMIT"', '--title "$TITLE"'])
      expect(create, part).toContain(part)
    expect(release?.env).toMatchObject({ COMMIT: '${{ github.sha }}', REPO: '${{ github.repository }}' })
  })

  it('bricht vor allem anderen ab, wenn es den Tag oder ein Release dazu schon gibt', () => {
    const check = runs.findIndex((run) => run.includes('git/ref/tags/v$VERSION'))
    expect(check).toBeGreaterThanOrEqual(0)
    expect(runs[check]).toContain('gh release list')
    expect(runs.findIndex((run) => run.startsWith('gh release create'))).toBeGreaterThan(check)
  })

  it('bescheinigt die Herkunft aller Pakete mit einer auf einen Commit festgelegten Action', () => {
    const attest = release?.steps.find(({ uses }) => uses?.startsWith('actions/attest-build-provenance@'))
    expect(attest?.uses).toMatch(/@[0-9a-f]{40}$/)
    expect(attest?.with).toEqual({ 'subject-path': 'artifacts/release/Minimap-*' })
  })

  it('gibt nur diesem Job Schreibrechte', () => {
    expect(pakete.permissions).toEqual({ contents: 'read' })
    expect(release?.permissions).toEqual({ contents: 'write', attestations: 'write', 'id-token': 'write' })
    for (const [name, { permissions }] of Object.entries(jobs))
      if (name !== 'release') expect(permissions, name).toBeUndefined()
  })
})

describe('Sicherheit der Schritte', () => {
  const steps = Object.values(jobs).flatMap(({ steps: all }) => all)

  it('legt jede Action auf einen Commit-SHA fest', () => {
    for (const { uses } of steps) if (uses) expect(uses).toMatch(/@[0-9a-f]{40}$/)
  })

  it('setzt keinen Ausdruck in einen run-Schritt, Werte kommen über env', () => {
    for (const { run } of steps) if (run) expect(run).not.toContain('${{')
  })
})
