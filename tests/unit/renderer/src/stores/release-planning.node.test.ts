/** Die gesammelten Züge der Planungsfläche (releases/07) über dem Stand der Dateien und des Boards. */
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'
import type { ReleaseFile, ReleaseFolderProblem } from '@src/shared/releases/change'
import type { ScopeEntry } from '@src/shared/releases/model'
import { useReleasePlanningStore } from '@src/renderer/src/stores/release-planning'
import { useReleasesStore } from '@src/renderer/src/stores/releases'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { useFakeApi } from '../../../api-module'
import { feature, snapshot } from '../../../builders'
import { createFakeApi, type FakeApi } from '../../../fake-api'
import { numbered, releaseFile } from '../../../release-builders'
import { config } from '../components/workflow/workflow-fixture'

const farm: ScopeEntry = { kind: 'feature', id: 'farm' }
const [first, second] = ['0.1.0.md', '0.2.0.md'] as const
const files = (...scope: ScopeEntry[]) => [releaseFile({ version: '0.1.0', scope }), releaseFile({ version: '0.2.0' })]

let api: FakeApi
let revision = 0
const send = async (next: readonly ReleaseFile[], problem: ReleaseFolderProblem | null = null): Promise<void> => {
  api.emit('releases.state', { revision: ++revision, files: next, problem })
  await nextTick()
}
function showBoard(): void {
  const board = useWorkflowStateStore()
  board.config = config
  board.snapshot = snapshot({ features: [feature({ id: 'farm' })], tickets: [numbered('farm/01')] })
}

beforeEach(() => {
  setActivePinia(createPinia())
  api = useFakeApi(createFakeApi())
  useReleasesStore().watch()
})

describe('useReleasePlanningStore', () => {
  it('nimmt ohne gelesenes Board keinen Zug an', async () => {
    const planning = useReleasePlanningStore()
    await send(files())
    planning.move({ entry: farm, from: null, to: first })
    expect(planning.moves).toEqual([])
  })

  it('nennt die Ziele nach SemVer und lässt ein Release weg, das den Eintrag nach den Zügen schon hat', async () => {
    showBoard()
    const planning = useReleasePlanningStore()
    await send(files())
    expect(planning.targetsOf(farm).map(({ version }) => version)).toEqual(['0.1.0', '0.2.0'])
    planning.move({ entry: farm, from: null, to: first })
    expect(planning.targetsOf(farm)).toEqual([{ fileName: second, version: '0.2.0' }])
    expect(planning.versionsOf(farm)).toEqual(['0.1.0'])
    expect([planning.isUnsaved(first, farm), planning.isUnsaved(second, farm)]).toEqual([true, false])
    planning.move({ entry: farm, from: null, to: first })
    expect(planning.moves).toHaveLength(1)
  })

  it('behält die Züge, solange der Ordner nicht lesbar ist, und lässt sie mit dem neuen Stand fallen', async () => {
    showBoard()
    const planning = useReleasePlanningStore()
    await send(files())
    planning.move({ entry: farm, from: null, to: first })
    const problem: ReleaseFolderProblem = 'unreadable'
    await send([], problem)
    expect(planning.moves).toHaveLength(1)
    await send(files(farm))
    expect(planning.moves).toEqual([])
  })
})
