// Der Projekt-Workflow .minimap/workflows/pr-lebenszyklus.bpmn: Stufen eines PRs, je ein Skill, Entscheidungen bei Menschen.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readBpmn } from '../../../../../src/shared/workflows/bpmn'
import { validateWorkflow } from '../../../../../src/shared/workflows/validation'

function definition() {
  const read = readBpmn(readFileSync(join(process.cwd(), '.minimap', 'workflows', 'pr-lebenszyklus.bpmn'), 'utf8'))
  if ('reason' in read) throw new Error(read.reason)
  return read.definition
}

describe('Projekt-Workflow PR-Lebenszyklus', () => {
  it('ist ein Entwurf und besteht die Modellprüfung ohne Befund', () => {
    expect(definition().version).toBeUndefined()
    expect(validateWorkflow(definition()).findings).toEqual([])
  })

  it('führt mit je einem Skill durch die Stufen bis zum Merge', () => {
    const skills = definition().nodes.flatMap((n) =>
      typeof n.settings?.['skill'] === 'string' ? [n.settings['skill']] : []
    )
    expect(skills).toEqual([
      'start-pr',
      'ready-for-orchestrator',
      'implement-feature',
      'ready-for-feedback-pr',
      'prepare-pr-review',
      'prove-pr-done'
    ])
  })

  it('verzweigt nur an Ergebnissen von Menschen', () => {
    const { nodes, flows } = definition()
    const humans = nodes.filter((n) => n.kind === 'human')
    expect(humans.map((n) => n.name)).toEqual(['Entwurf abnehmen', 'Stand ansehen', 'Urteil freigeben', 'Mergen'])
    const decided = flows.flatMap((f) => (f.condition ? [f.condition.split('.')[0]] : []))
    expect(decided).toEqual(['entwurf_abnehmen', 'stand_pruefen', 'urteil'])
    expect(decided.every((id) => humans.some((n) => n.id === id))).toBe(true)
  })
})
