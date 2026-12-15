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
      steps: v.optional(
        v.array(
          v.object({
            run: v.optional(v.string()),
            uses: v.optional(v.string()),
            with: v.optional(v.record(v.string(), v.unknown())),
            if: v.optional(v.unknown())
          })
        ),
        []
      )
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
    const steps = jobs['windows-web']?.steps ?? []
    expect(steps.find(({ uses }) => uses === './.github/actions/setup')?.with).toEqual({ browsers: 'chromium' })
    expect(steps.flatMap(({ run }) => (run?.includes('test:web') ? [run] : []))).toEqual([
      'npm run test:web -- --project=chromium'
    ])
  })
})

describe('Setup sparen (technik/228)', () => {
  const platform = jobsOf('electron-e2e-plattform.yml')

  it('baut die Testbuilds einmal je System; Teile und weitere Stufen laden das Artefakt', () => {
    expect(runs(platform).filter(([, run]) => run.includes('build:e2e'))).toEqual([['build', 'npm run build:e2e']])
    expect(needsOf(platform['electron']?.needs)).toEqual(['build'])
    for (const job of ['electron', 'electron-stages'])
      expect(
        platform[job]?.steps.map(({ uses }) => uses),
        job
      ).toContain('actions/download-artifact@v7')
  })

  it('richtet jeden Job über die gemeinsame Aktion ein, mit npm ci nur dort', () => {
    for (const name of ['checks.yml', 'electron-e2e.yml', 'electron-e2e-plattform.yml', 'schnellpruefung.yml']) {
      const jobs = jobsOf(name)
      // Nur das Paket baut das Addon selbst: check-win-package.mjs vergleicht mit build/Release/.
      const own = runs(jobs).filter(
        ([job, run]) => run.includes('npm ci') || (run.includes('native:job-object') && job !== 'package')
      )
      expect(own).toEqual([])
      for (const [job, { steps, uses }] of Object.entries(jobs))
        if (!uses && job !== 'screenshots')
          expect(
            steps.map((step) => step.uses),
            `${name} ${job}`
          ).toContain('./.github/actions/setup')
    }
  })

  it('legt Electron und die Browser von Playwright in ausdrücklich gesetzte Ordner', () => {
    const action = readFileSync(new URL('../../../.github/actions/setup/action.yml', import.meta.url), 'utf8')
    expect(action).toContain('echo "electron_config_cache=$RUNNER_TEMP/electron-cache" >> "$GITHUB_ENV"')
    expect(action).toContain('echo "PLAYWRIGHT_BROWSERS_PATH=$RUNNER_TEMP/ms-playwright" >> "$GITHUB_ENV"')
  })
})

describe('Entwürfe nur mit Grundprüfungen', () => {
  const ready = "github.event_name != 'pull_request' || !github.event.pull_request.draft"
  const triggers = (name: string) => {
    const file = new URL(`../../../.github/workflows/${name}`, import.meta.url)
    const on = v.object({ pull_request: v.object({ types: v.array(v.string()) }) })
    return v.parse(v.object({ on }), parse(readFileSync(file, 'utf8'))).on.pull_request.types
  }

  it.each(['checks.yml', 'electron-e2e.yml'])('%s: startet neu, sobald der Pull Request bereit ist', (name) => {
    expect(triggers(name)).toEqual(['opened', 'synchronize', 'reopened', 'ready_for_review'])
  })

  it('checks.yml: bei Entwürfen nur Schnellprüfung, ESLint und Unit-Tests unter Linux', () => {
    const jobs = jobsOf('checks.yml')
    expect(jobs['schnellpruefung']?.if).toBeUndefined()
    expect(jobs['entwurf']?.if).toBe("github.event_name == 'pull_request' && github.event.pull_request.draft")
    expect(jobs['entwurf']?.['runs-on']).toBe('ubuntu-24.04')
    expect(runs({ entwurf: jobs['entwurf']! }).map(([, run]) => run)).toEqual(['npm run lint:eslint', 'npm test'])
    for (const [job, { if: condition }] of Object.entries(jobs))
      if (job !== 'schnellpruefung' && job !== 'entwurf') expect(condition, job).toBe(ready)
  })

  it('electron-e2e.yml: bei Entwürfen kein Job', () => {
    for (const [job, { if: condition }] of Object.entries(jobsOf('electron-e2e.yml')))
      expect(condition, job).toBe(ready)
  })
})
