/** Bibliothek und Produktmodell für die Probe des Datenordners, so geschrieben, wie die App es tut. */
import * as v from 'valibot'
import { checkoutState } from '../../src/shared/git/checkout-ids'
import { CHECKOUT_STATES, UPSTREAM_STATES } from '../../src/shared/git/checkout-facts'
import { createEcsModel } from '../../src/main/studio'
import { createWorkflowLibrary } from '../../src/main/workflows'
import { absolutePath } from '../../src/shared/brands'
import { memoryFiles } from '../fakes/memory-files'
import { SECRET_NAME, type DataFolderWorld } from './data-folder-world'
import { done, workflow } from '../support/autopilot-world'

/** Die Dateien einer Bibliothek mit einem Workflow und dem Produktmodell, wie die App sie schreibt. */
export async function projectFiles(): Promise<Record<string, string>> {
  const files = memoryFiles({})
  const root = absolutePath('/projekt')
  const library = createWorkflowLibrary(files, root)
  const trigger = { trigger: { kind: 'event', event: 'ticket.moved', where: { to: 'done' } } }
  const draft = done(await library.create({ file: `${SECRET_NAME}.bpmn`, definition: workflow(SECRET_NAME, trigger) }))
  done(await library.publish({ file: draft.file, revision: draft.revision, version: '1' }))
  const model = createEcsModel(files, { activeRule: () => undefined, selectRule: () => ({ ok: true }) as never })
  await model.setGap(root, { expected: null, gap: 20 })
  return Object.fromEntries([...files.contents()].map(([path, data]) => [path, new TextDecoder().decode(data)]))
}

/** Der Stand des Produktmodells, wie ihn der Besitzer liest; die Änderung braucht ihn. */
export async function modelStand({ environment, files }: DataFolderWorld) {
  const { dataFolder: _rule, ...raw } = files
  const read = await createEcsModel(raw, {
    activeRule: () => undefined,
    selectRule: () => ({ ok: true }) as never
  }).read(environment)
  return 'reason' in read ? null : read.expected
}

export const CHECKOUT = v.parse(checkoutState, {
  checkout: 'c'.repeat(64),
  branch: SECRET_NAME,
  head: null,
  status: CHECKOUT_STATES[0],
  upstream: UPSTREAM_STATES[0]
})
