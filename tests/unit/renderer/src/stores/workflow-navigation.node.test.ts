import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultConfig } from '@src/shared/workflow/config'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import { feature, snapshot, ticket } from '../../../builders'
import { gameEpics, gameFeatures } from '../../../game-repo.testutil'

const titles = {
  inbox: 'Eingang',
  clarify: 'Klären',
  ready: 'Bereit',
  build: 'Bauen',
  verify: 'Nachprüfen',
  closed: 'Geschlossen'
}

let workflow: ReturnType<typeof useWorkflowStateStore>

beforeEach(() => {
  setActivePinia(createPinia())
  workflow = useWorkflowStateStore()
  workflow.config = { ...defaultConfig(titles, 'a', 'b', 'c'), epics: gameEpics }
  workflow.snapshot = snapshot({ features: gameFeatures })
})

describe('Epic öffnen (workflow-board/49)', () => {
  it('zeigt die Seite des Epics ohne die Suche der Übersicht und kehrt nach oben zurück', () => {
    useWorkflowNavigationStore().showFeatures()
    useWorkflowNavigationStore().featureQuery = 'gamepad'
    useWorkflowNavigationStore().showEpic('welt')
    expect(workflow.view).toBe('features')
    expect(workflow.epicId).toBe('welt')
    expect(useWorkflowNavigationStore().backEpic).toEqual({ id: 'welt', title: 'Welt' })
    expect(useWorkflowNavigationStore().featureQuery).toBe('')

    useWorkflowNavigationStore().featureQuery = 'dorf'
    useWorkflowNavigationStore().showFeatures()
    expect(workflow.epicId).toBeUndefined()
    expect(useWorkflowNavigationStore().featureQuery).toBe('')
  })

  it('behält die Suche der Übersicht beim Weg ins Board und zurück, wenn kein Epic im Spiel ist', () => {
    useWorkflowNavigationStore().showFeatures()
    useWorkflowNavigationStore().featureQuery = 'gamepad'
    useWorkflowNavigationStore().showBoard('gamepad')
    useWorkflowNavigationStore().showFeatures()
    expect(useWorkflowNavigationStore().featureQuery).toBe('gamepad')
  })

  it('führt ein aus dem Epic geöffnetes Feature mit „zurück“ ins Epic', () => {
    useWorkflowNavigationStore().showEpic('steuerung')
    useWorkflowNavigationStore().showBoard('gamepad')
    expect(workflow.view).toBe('board')
    expect(useWorkflowNavigationStore().backEpic).toEqual({ id: 'steuerung', title: 'Steuerung' })
    useWorkflowNavigationStore().showParent()
    expect(workflow.view).toBe('features')
    expect(workflow.epicId).toBe('steuerung')
    // Alt+← noch einmal: eine Ebene hoch ins Feature Backlog.
    useWorkflowNavigationStore().showParent()
    expect(workflow.epicId).toBeUndefined()
    expect(workflow.view).toBe('features')
  })

  it('führt aus der Übersicht oder der Suche geöffnet, und für ein Feature eines anderen Epics, ins Feature Backlog', () => {
    useWorkflowNavigationStore().showFeatures()
    useWorkflowNavigationStore().showBoard('gamepad')
    expect(useWorkflowNavigationStore().backEpic).toBeUndefined()
    useWorkflowNavigationStore().showEpic('welt')
    // Etwa aus einer Session zum Ticket eines Features außerhalb des Epics.
    useWorkflowNavigationStore().showBoard('kamera')
    expect(workflow.epicId).toBeUndefined()
    useWorkflowNavigationStore().showParent()
    expect(workflow.view).toBe('features')
  })

  it('nennt auf dem Board kein Epic mehr, wenn das Feature inzwischen zu einem anderen gehört oder keines mehr hat (workflow-board/50)', () => {
    useWorkflowNavigationStore().showEpic('welt')
    useWorkflowNavigationStore().showBoard('dorf')
    expect(useWorkflowNavigationStore().backEpic).toEqual({ id: 'welt', title: 'Welt' })
    workflow.snapshot = snapshot({
      features: gameFeatures.map((one) => (one.id === 'dorf' ? { ...one, epic: 'farm' } : one))
    })
    expect(useWorkflowNavigationStore().backEpic).toBeUndefined()
    useWorkflowNavigationStore().showParent()
    expect(workflow.view).toBe('features')
    expect(workflow.epicId).toBeUndefined()
  })

  it('nennt ein Epic ohne Eintrag bei seiner ID', () => {
    useWorkflowNavigationStore().showEpic('aussenwelt')
    expect(useWorkflowNavigationStore().backEpic).toEqual({ id: 'aussenwelt', title: 'aussenwelt' })
  })

  it('springt still nach oben, wenn das Epic verschwindet, im Board wie auf der Seite des Epics', async () => {
    useWorkflowNavigationStore().showEpic('welt')
    useWorkflowNavigationStore().featureQuery = 'x'
    workflow.config = { ...workflow.config!, epics: gameEpics.filter(({ id }) => id !== 'welt') }
    // Seine Features tragen `epic: welt` weiter: Das Epic bleibt, nur ohne Eintrag.
    await nextTick()
    expect(useWorkflowNavigationStore().backEpic).toEqual({ id: 'welt', title: 'welt' })

    workflow.snapshot = snapshot({ features: gameFeatures.filter(({ epic }) => epic !== 'welt') })
    await nextTick()
    expect(workflow.epicId).toBeUndefined()
    expect(workflow.view).toBe('features')
    expect(useWorkflowNavigationStore().featureQuery).toBe('')
  })

  it('wartet mit dem Urteil, bis Stand und Konfiguration gelesen sind', async () => {
    const pinia = createPinia()
    const fresh = useWorkflowStateStore(pinia)
    useWorkflowNavigationStore(pinia).showEpic('welt')
    fresh.snapshot = snapshot({ features: gameFeatures })
    await nextTick()
    expect(fresh.epicId).toBe('welt')
    expect(useWorkflowNavigationStore(pinia).backEpic).toBeUndefined()
  })

  it('merkt sich das Epic nicht über „Alle Sessions“ hinaus', () => {
    useWorkflowNavigationStore().showEpic('welt')
    useWorkflowNavigationStore().close()
    expect(workflow.epicId).toBeUndefined()
  })

  it('geht von der Übersicht aus nirgends hin, vom Board ohne Epic ins Feature Backlog', () => {
    useWorkflowNavigationStore().showFeatures()
    useWorkflowNavigationStore().showParent()
    expect(workflow.view).toBe('features')
    workflow.snapshot = snapshot({ features: [feature({ id: 'solo' })] })
    useWorkflowNavigationStore().showBoard('solo')
    useWorkflowNavigationStore().showParent()
    expect(workflow.view).toBe('features')
  })
})

describe('kommt der Wechsel nicht zustande', () => {
  const PATH = '.scratch/a/issues/01-a.md'
  function setup() {
    workflow.snapshot = snapshot({
      features: [feature({ id: 'a' }), feature({ id: 'b' })],
      tickets: [ticket({ feature: 'a', path: PATH }), ticket({ feature: 'b', path: PATH.replace('/a/', '/b/') })]
    })
    const navigation = useWorkflowNavigationStore()
    navigation.openTicket(PATH)
    navigation.query = 'suche'
    const stays = () => {
      expect(workflow).toMatchObject({ view: 'board', featureId: 'a', ticketPath: PATH })
      expect(navigation.query).toBe('suche')
    }
    stays()
    return { navigation, stays }
  }

  it.each([
    { kind: 'board', feature: 'b' },
    { kind: 'features' },
    { kind: 'ticket', path: PATH.replace('/a/', '/b/') }
  ] as const)('„Abbrechen“ lässt Feature, Ticket und Suche, wie sie waren: $kind', async (target) => {
    const { navigation, stays } = setup()
    useLeaveGuardsStore().guardPage(
      async () => false,
      () => true
    )
    expect(await navigation.open(target)).toBe(false)
    stays()
  })

  it('ein Wechsel ohne den Nutzer, der fragen müsste, fragt nicht und sagt es', async () => {
    const { navigation, stays } = setup()
    const guard = vi.fn(async () => true)
    useLeaveGuardsStore().guardPage(guard, () => true)
    const refused = vi.fn()
    expect(await navigation.open({ kind: 'board', feature: 'b' }, { quiet: { mayShow: () => true, refused } })).toBe(
      false
    )
    expect(refused).toHaveBeenCalledOnce()
    expect(guard).not.toHaveBeenCalled()
    stays()
  })

  it('ein Ticket, das es nicht gibt, ist kein Wechsel', async () => {
    const { navigation, stays } = setup()
    expect(await navigation.open({ kind: 'ticket', path: 'fehlt.md' })).toBe(false)
    stays()
  })
})
