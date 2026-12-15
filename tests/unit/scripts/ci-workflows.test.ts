import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'

const workflow = v.object({
  jobs: v.record(
    v.string(),
    v.object({
      needs: v.optional(v.union([v.string(), v.array(v.string())])),
      if: v.optional(v.unknown()),
      uses: v.optional(v.string()),
      with: v.optional(v.record(v.string(), v.unknown())),
      'runs-on': v.optional(v.unknown()),
      strategy: v.optional(v.object({ 'fail-fast': v.optional(v.boolean()), matrix: v.unknown() })),
      steps: v.optional(v.array(v.object({ run: v.optional(v.string()), if: v.optional(v.unknown()) })), [])
    })
  )
})

function jobsOf(name: string) {
  const file = new URL(`../../../.github/workflows/${name}`, import.meta.url)
  return v.parse(workflow, parse(readFileSync(file, 'utf8'))).jobs
}

const needsOf = (needs: string | string[] | undefined) => (typeof needs === 'string' ? [needs] : (needs ?? []))
const runs = (jobs: ReturnType<typeof jobsOf>) =>
  Object.entries(jobs).flatMap(([job, { steps }]) => steps.flatMap(({ run }) => (run ? [[job, run] as const] : [])))

describe('Schnellprüfung als erstes Tor (technik/225)', () => {
  it.each(['checks.yml', 'electron-e2e.yml'])('%s: jeder andere Job wartet auf sie', (name) => {
    const jobs = jobsOf(name)
    expect(jobs['schnellpruefung']?.uses).toBe('./.github/workflows/schnellpruefung.yml')
    for (const [job, { needs }] of Object.entries(jobs))
      if (job !== 'schnellpruefung') expect(needsOf(needs), job).toContain('schnellpruefung')
  })

  it('prüft Format, oxlint, fallow ohne Coverage und Typen, die billigen Schritte zuerst', () => {
    expect(runs(jobsOf('schnellpruefung.yml')).map(([, run]) => run)).toEqual([
      'npm ci',
      'npm run format:check',
      'npx oxlint',
      'npm run quality:static',
      'npm run typecheck'
    ])
  })
})

describe('Electron-E2E in CI (technik/226)', () => {
  const caller = jobsOf('electron-e2e.yml')
  const platform = jobsOf('electron-e2e-plattform.yml')

  it('wiederholt weder Typprüfung noch Unit-Tests', () => {
    const all = [...runs(caller), ...runs(platform)].map(([, run]) => run)
    expect(all.filter((run) => /npm (run typecheck|test)\b|vitest/.test(run))).toEqual([])
  })

  it('führt je System einen eigenen Strang aus, Windows wartet nicht auf macOS', () => {
    for (const system of ['windows', 'macos'])
      expect(caller[system]).toMatchObject({
        needs: 'schnellpruefung',
        uses: './.github/workflows/electron-e2e-plattform.yml',
        with: { platform: system }
      })
  })

  it('führt die Fake-Stufe in drei Teilen und die weiteren Stufen einmal aus', () => {
    expect(runs(platform).filter(([, run]) => run.startsWith('node tests/e2e/run.mjs'))).toEqual([
      ['electron', 'node tests/e2e/run.mjs --screenshots --shard=${{ matrix.shard }}/3'],
      ['electron-stages', 'node tests/e2e/run.mjs --stage=real'],
      ['electron-stages', 'node tests/e2e/run.mjs --stage=sprache'],
      ['electron-stages', 'node tests/e2e/run.mjs --stage=englisch']
    ])
    expect(platform['electron']?.strategy).toEqual({ 'fail-fast': true, matrix: { shard: [1, 2, 3] } })
  })

  it('startet keinen Folgejob nach einem roten Teil', () => {
    for (const job of ['electron-stages', 'screenshots', 'package']) {
      expect(needsOf(platform[job]?.needs), job).toContain('electron')
      expect(platform[job]?.if, job).toBeUndefined()
    }
  })
})

describe('macOS entlastet, WebKit nur auf macOS (technik/227)', () => {
  const jobs = jobsOf('checks.yml')

  it('hat höchstens zwei macOS-Läufe, davon einer voll', () => {
    const matrix = v.parse(
      v.object({
        include: v.array(v.object({ platform: v.string(), node: v.optional(v.number()), full: v.boolean() }))
      }),
      jobs['checks']?.strategy?.matrix
    )
    const macos = matrix.include.filter(({ platform }) => platform === 'macos')
    expect(macos.map(({ node, full }) => ({ node, full }))).toEqual([
      { node: undefined, full: true },
      { node: 26, full: false }
    ])
  })

  it('prüft unter Node 26 nur Typen und Unit-Tests', () => {
    const always = ['npm ci', 'npm run native:job-object', 'npm test']
    for (const { run, if: condition } of jobs['checks']?.steps ?? []) {
      if (!run || always.includes(run)) continue
      expect(String(condition), run).toMatch(run === 'npm run typecheck' ? /!matrix\.full/ : /^matrix\.full/)
    }
  })

  it('startet unter Windows kein WebKit', () => {
    const web = (jobs['windows-web']?.steps ?? []).flatMap(({ run }) => (run ? [run] : []))
    expect(web.filter((run) => run.includes('playwright') || run.includes('test:web'))).toEqual([
      'npx playwright install chromium',
      'npm run test:web -- --project=chromium'
    ])
  })
})
