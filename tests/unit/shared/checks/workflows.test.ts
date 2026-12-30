/** Aus Checks werden Workflows (checks/04): gültig für die Modellprüfung, mit einer Fassung aus ihrem ganzen Inhalt. */
import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import type { CheckDefinition } from '@src/shared/checks/model'
import { checkWorkflows } from '@src/shared/checks/workflows'
import { triggerOf } from '@src/shared/workflows/triggers'
import { validateWorkflow } from '@src/shared/workflows/validation'

const sha = (text: string) => createHash('sha256').update(text).digest('hex')
const base = { on: [], required: false }
const script = (name: string, more: object = {}): CheckDefinition => ({
  ...{ ...base, name, title: name, run: `${name}.mjs`, timeoutMs: 60_000 },
  ...more
})
const group = (name: string, checks: string[]): CheckDefinition => ({ ...base, name, title: name, checks })
const ALL = [group('alles', ['schnell', 'tests']), group('schnell', ['lint', 'format']), script('lint')]
const REST = [script('format'), script('tests')]

function versions(checks: readonly CheckDefinition[], texts: Record<string, string> = {}) {
  const names = ['lint', 'format', 'tests']
  const scripts = new Map(names.map((name) => [`${name}.mjs`, sha(texts[name] ?? name)]))
  const made = checkWorkflows(checks, scripts, sha)
  return { made, of: Object.fromEntries(made.map(({ check, definition }) => [check.name, definition.version])) }
}
const changed = (a: Record<string, string>, b: Record<string, string>) =>
  Object.keys(a)
    .filter((name) => a[name] !== b[name])
    .toSorted()

describe('checkWorkflows', () => {
  it('jeder Workflow besteht die Modellprüfung, auch eine Gruppe in einer Gruppe', () => {
    const { made } = versions([...ALL, ...REST])
    expect(made.map(({ definition }) => definition.id)).toEqual(
      ['alles', 'schnell', 'lint', 'format', 'tests'].map((name) => `checks:${name}`)
    )
    for (const { definition } of made) expect(validateWorkflow(definition).findings, definition.id).toEqual([])
  })

  it('ein Skript bekommt Exit-Code, Zeitgrenze und erwarteten Inhalt mit', () => {
    const [made] = versions([script('lint', { timeoutMs: 300_000 })]).made
    expect(made?.definition.nodes[1]).toMatchObject({
      kind: 'service',
      settings: { action: { target: 'lint.mjs', exitCode: 'output', timeoutMs: 300_000, sha256: sha('lint') } }
    })
  })

  it('ein Befehl läuft als Befehl der Runtime, und ein anderer Befehl ist eine andere Fassung', () => {
    const command = (text: string): CheckDefinition => ({
      ...base,
      name: 'lint',
      title: 'Lint',
      command: text,
      timeoutMs: 1000
    })
    const { made, of } = versions([command('npm run lint')])
    expect(validateWorkflow(made[0]!.definition).findings).toEqual([])
    expect(made[0]?.definition.nodes[1]).toMatchObject({ kind: 'service', name: 'npm run lint' })
    expect(made[0]?.definition.nodes[1]?.settings?.['action']).toEqual({
      ...{ kind: 'command', target: 'npm run lint', exitCode: 'output', timeoutMs: 1000 }
    })
    expect(versions([command('npm test')]).of).not.toEqual(of)
  })

  it('jeder Check gibt genau einen Wert zurück: `passed`, vom Skript, aus der Gruppe oder vom Menschen', () => {
    const human: CheckDefinition = { ...base, name: 'sicht', title: 'Sicht', confirm: 'Passt das Bild?' }
    const { made } = versions([group('alles', ['lint', 'sicht']), script('lint'), human])
    for (const { definition } of made) {
      expect(validateWorkflow(definition).findings, definition.id).toEqual([])
      expect(definition.settings?.['result'], definition.id).toMatchObject([{ name: 'passed' }])
    }
    expect(made[2]?.definition.nodes[1]).toMatchObject({ kind: 'human', settings: { reason: 'Passt das Bild?' } })
  })

  it('`on` wird der Auslöser am Start: jedes Ereignis, und geprüft wird genau sein Commit', () => {
    const triggerFor = (on: string[]) => {
      const [made] = versions([script('lint', { on })]).made
      expect(validateWorkflow(made!.definition).findings).toEqual([])
      return triggerOf(made!.definition)
    }
    const opened = { kind: 'event', event: 'pull-requests.opened', pullCommit: true }
    const ready = 'pull-requests.ready-for-review'
    expect(triggerFor(['opened'])).toEqual(opened)
    expect(triggerFor(['opened', 'ready-for-review'])).toEqual({ ...opened, also: [ready] })
    expect(triggerFor(['ready-for-review'])).toEqual({ ...opened, event: ready })
    expect(triggerFor([])).toEqual({ kind: 'manual' })
  })

  it('derselbe Inhalt gibt dieselbe Fassung', () => {
    expect(versions([...ALL, ...REST]).of).toEqual(versions([...ALL, ...REST]).of)
  })

  it('ein geändertes Skript ändert den Check und jede Gruppe darüber, sonst nichts', () => {
    const before = versions([...ALL, ...REST]).of
    const after = versions([...ALL, ...REST], { lint: 'anders' }).of
    expect(changed(before, after)).toEqual(['alles', 'lint', 'schnell'])
  })

  it('Kategorie, Labels und Quelldateien ordnen nur ein und lassen die Fassung, wie sie ist', () => {
    const tags = { category: 'test', labels: ['handy'], covers: ['src/**'] }
    expect(versions([script('lint', tags)]).of).toEqual(versions([script('lint')]).of)
  })

  it('auch Auslöser, Pflicht, Titel und Zeitgrenze gehören zur Fassung', () => {
    const before = versions([script('lint')]).of
    for (const more of [{ on: ['opened'] }, { required: true }, { title: 'L' }, { timeoutMs: 1000 }])
      expect(versions([script('lint', more)]).of, JSON.stringify(more)).not.toEqual(before)
  })
})
