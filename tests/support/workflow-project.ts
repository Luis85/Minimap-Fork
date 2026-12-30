/**
 * Ein Projekt mit einem Workflow für die Operationen `workflows.*` (workflow-board/73): ein Entwurf, seine Fassung `1`
 * und ein Skill-Ordner dieses Workflows, geschrieben mit der echten Bibliothek.
 */
import { memoryFiles } from '../fakes/memory-files'
import { createProjectSkills, createWorkflowLibrary } from '../../src/main/workflows'
import { absolutePath } from '../../src/shared/brands'
import { done, workflow } from './autopilot-world'

export async function workflowProject(name: string) {
  const files = memoryFiles({})
  const root = absolutePath('/projekt')
  const library = createWorkflowLibrary(files, root)
  const draft = done(await library.create({ file: `${name}.bpmn`, definition: workflow(name) }))
  const published = done(await library.publish({ file: draft.file, revision: draft.revision, version: '1' }))
  const skills = createProjectSkills(files, root)
  const of = { id: draft.definition.id, version: '1', language: 'de' as const }
  const state = done(await skills.status(of))
  await skills.write({ ...of, replace: false, targets: state.targets.filter(({ target }) => target === 'agents') })
  const texts = Object.fromEntries([...files.contents()].map(([path, data]) => [path, new TextDecoder().decode(data)]))
  return {
    id: draft.definition.id,
    name,
    draft: draft.file,
    published: published.file,
    revision: draft.revision,
    publishedRevision: published.revision,
    definition: draft.definition,
    /** Der Text des Entwurfs. */
    xml: texts[`.minimap/workflows/${draft.file}`] ?? '',
    /** Der Ordner des Skills. */
    skill: state.name,
    files: texts
  }
}
