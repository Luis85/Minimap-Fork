import { realpath } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createWorkflowLibrary } from '@src/main/workflows'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { absolutePath } from '@src/shared/brands'
import { readBpmn, writeBpmn } from '@src/shared/workflows/bpmn'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import { validateWorkflow } from '@src/shared/workflows/validation'

// Die Workflows dieses Repos unter .minimap/workflows/, gelesen wie die Bibliothek im Editor.
async function projectLibrary() {
  const root = await realpath(fileURLToPath(new URL('../../../../', import.meta.url)))
  const library = createWorkflowLibrary(environmentFiles, absolutePath(root))
  const listing = await library.list()
  if ('reason' in listing) throw new Error(listing.reason)
  return { listing, library }
}

describe('Projekt-Workflows', () => {
  it('liest jede Datei ohne Problem in die Bibliothek', async () => {
    const { listing } = await projectLibrary()
    expect(listing.problems).toEqual([])
  })

  it('Projekt-Workflow Autopilot besteht die Modellprüfung', async () => {
    const { listing, library } = await projectLibrary()
    expect(listing.items.find((item) => item.id === 'autopilot')).toMatchObject({
      file: 'autopilot.bpmn',
      name: 'Autopilot: Ticket umsetzen',
      version: undefined,
      archived: false
    })
    const doc = await library.open({ file: 'autopilot.bpmn' })
    if ('reason' in doc) throw new Error(doc.reason)
    expect(validateWorkflow(doc.definition).findings).toEqual([])
    const written = writeBpmn(doc.definition)
    if ('reason' in written) throw new Error(written.reason)
    expect(readBpmn(written.text)).toMatchObject({ definition: doc.definition })
  })

  it('Autopilot verzweigt nach rotem oder grünem Check und lässt Urteil und Schließen dem Team', async () => {
    const { library } = await projectLibrary()
    const doc = await library.open({ file: 'autopilot.bpmn' })
    if ('reason' in doc) throw new Error(doc.reason)
    const { nodes, flows } = doc.definition
    const skills = nodes.flatMap((n) => (typeof n.settings?.['skill'] === 'string' ? [n.settings['skill']] : []))
    expect(skills).toEqual(['ready-for-orchestrator', 'implement-ticket'])
    expect(nodes.filter((n) => n.kind === 'human').map((n) => n.name)).toEqual([
      'Review-Urteil abgeben',
      'Ticket schließen'
    ])
    expect(flows.filter((f) => f.sourceId === 'checkGate').map((f) => [f.name, f.condition])).toEqual([
      ['grün', 'polish.checkGreen == true'],
      ['rot', undefined]
    ])
  })

  it('Wertstrom liegt mit allen Phasen startbar vor, Fassung für Fassung gleich dem Entwurf', async () => {
    const { listing, library } = await projectLibrary()
    const drafts = listing.items.filter((item) => item.id.startsWith('wertstrom') && !item.version)
    expect(drafts).toHaveLength(8)
    // Nur diese Angaben setzt das Veröffentlichen selbst.
    const content = (definition: WorkflowDefinition) => ({
      nodes: definition.nodes.map(({ calledFile: _file, ...node }) => node),
      flows: definition.flows
    })
    for (const draft of drafts) {
      const open = await library.open({ file: draft.file })
      const published = await library.version({ id: draft.id, version: '1.0.0' })
      if ('reason' in open || 'reason' in published) throw new Error(draft.id)
      expect(content(published.definition), draft.id).toEqual(content(open.definition))
    }
  })
})
