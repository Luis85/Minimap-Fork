import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'

const workflow = v.object({
  jobs: v.record(
    v.string(),
    v.object({
      needs: v.optional(v.unknown()),
      'runs-on': v.optional(v.unknown()),
      strategy: v.optional(v.object({ matrix: v.unknown() })),
      steps: v.optional(v.array(v.object({ run: v.optional(v.string()) })), [])
    })
  )
})

describe('Electron-E2E in CI', () => {
  it('führt die Fake-Stufe in drei Teilen und die weiteren Stufen je System einmal aus', () => {
    const file = new URL('../../../.github/workflows/electron-e2e.yml', import.meta.url)
    const { jobs } = v.parse(workflow, parse(readFileSync(file, 'utf8')))
    const invocations = Object.entries(jobs).flatMap(([job, { steps }]) =>
      steps.filter(({ run }) => run?.startsWith('node tests/e2e/run.mjs')).map(({ run }) => [job, run])
    )

    expect(invocations).toEqual([
      ['electron', 'node tests/e2e/run.mjs --screenshots --shard=${{ matrix.shard }}/3'],
      ['electron-stages', 'node tests/e2e/run.mjs --stage=real'],
      ['electron-stages', 'node tests/e2e/run.mjs --stage=sprache'],
      ['electron-stages', 'node tests/e2e/run.mjs --stage=englisch']
    ])
    expect(jobs['electron']?.strategy?.matrix).toMatchObject({
      platform: ['macos', 'windows'],
      shard: [1, 2, 3]
    })
    expect(jobs['electron-stages']?.strategy?.matrix).toEqual({
      include: [
        { platform: 'macos', runner: 'macos-15' },
        { platform: 'windows', runner: 'windows-2025' }
      ]
    })
    expect(jobs['electron-stages']).toMatchObject({
      needs: ['schnellpruefung', 'electron'],
      'runs-on': '${{ matrix.runner }}'
    })
  })
})
