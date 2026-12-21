// Die Workflows dieses Projekts unter .minimap/workflows/ öffnen im Editor und bestehen die Modellprüfung.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readBpmn } from '../../../../../src/shared/workflows/bpmn'
import { validateWorkflow } from '../../../../../src/shared/workflows/validation'

const folder = join(process.cwd(), '.minimap', 'workflows')
const files = readdirSync(folder).filter((name) => name.endsWith('.bpmn'))

function definitionOf(name: string) {
  const read = readBpmn(readFileSync(join(folder, name), 'utf8'))
  if ('reason' in read) throw new Error(`${name}: ${read.reason}`)
  return read.definition
}

describe('Projekt-Workflows', () => {
  it.each(files)('%s besteht die Modellprüfung ohne Befund', (name) => {
    expect(validateWorkflow(definitionOf(name)).findings).toEqual([])
  })

  it('Projekt-Workflow PR-Lebenszyklus führt durch alle Stufen bis zum Merge', () => {
    const definition = definitionOf('pr-lebenszyklus.bpmn')
    expect(definition.version).toBeUndefined()
    const prompts = definition.nodes.map((node) => String(node.settings?.['prompt'] ?? '')).join('\n')
    const skills = [
      'start-pr',
      'stage-pr',
      'ready-for-orchestrator',
      'implement-feature',
      'prepare-pr-review',
      'prove-pr-done'
    ]
    for (const skill of skills) expect(prompts).toContain(`\`${skill}`)
    const humans = definition.nodes.filter((node) => node.kind === 'human').map((node) => node.name)
    expect(humans).toEqual(['Entwurf abnehmen', 'Stand ansehen', 'Urteil freigeben', 'Mergen'])
  })
})
