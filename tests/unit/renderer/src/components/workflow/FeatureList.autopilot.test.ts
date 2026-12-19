import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defaultConfig } from '@src/shared/workflow/config'
import type { Feature, FeatureAutopilotResult, WorkflowConfig, WorkflowConfigState } from '@src/shared/workflow/model'
import { mountWithApp } from '@tests/unit/mount'
import { feature as buildFeature, snapshot } from '@tests/unit/builders'
import { gameEpics, gameFeatures, gameTickets } from '@tests/unit/game-repo.testutil'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { useWorkflowNavigationStore } from '@src/renderer/src/stores/workflow-navigation'
import FeatureList from '@src/renderer/src/components/workflow/FeatureList.vue'

/** Der Schalter „Autopilot“ neben Feature-Zeile und Epic-Karte (workflow-board/62, Q116). */

const titles = {
  inbox: 'Eingang',
  clarify: 'Kl\u00e4ren',
  ready: 'Bereit',
  build: 'Bauen',
  verify: 'Nachpr\u00fcfen',
  closed: 'Geschlossen'
}
const base: WorkflowConfig = { ...defaultConfig(titles, 'a', 'b', 'c'), epics: gameEpics, looseFeatures: [] }
const configState = { config: base, source: 'repo', hash: 'h' } as WorkflowConfigState

/** Acker an, die eingestellte Brache (auch an) zählt am Epic nicht; Darstellung hat nur eingestellte Features. */
const features: Feature[] = [
  ...gameFeatures.map((one) => ({
    ...one,
    autopilot: one.id === 'acker',
    sunset: one.epic === 'darstellung'
  })),
  buildFeature({ id: 'brache', path: '.scratch/brache', title: 'Brache', epic: 'farm', sunset: true, autopilot: true })
]
const farm = ['acker', 'tiere', 'handel', 'ernte']
const saved = (ids: readonly string[]): FeatureAutopilotResult[] =>
  ids.map((id) => ({ feature: id, result: { kind: 'saved' } }))

const mounted: VueWrapper[] = []
afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
})

async function mountList() {
  const result = mountWithApp(FeatureList, { attach: true, props: { environmentPath: 'C:/a' } })
  mounted.push(result.wrapper)
  const workflow = useWorkflowStateStore()
  workflow.useConfigState(configState)
  workflow.snapshot = snapshot({ features, tickets: gameTickets })
  result.api.workflow.setFeatureAutopilot.mockImplementation((input) =>
    Promise.resolve(saved('features' in input ? input.features : []))
  )
  useWorkflowNavigationStore().showFeatures()
  await flushPromises()
  return { ...result, workflow }
}

/** Der Schalter, dessen zugänglicher Name mit „Autopilot <Name>“ beginnt. */
function switchOf(wrapper: VueWrapper, name: string) {
  const found = wrapper
    .findAll('[role="switch"]')
    .find((one) => one.attributes('aria-label')?.startsWith(`Autopilot ${name}`))
  if (!found) throw new Error(`Kein Schalter für ${name}`)
  return found
}
const checked = (wrapper: VueWrapper, name: string) => switchOf(wrapper, name).attributes('aria-checked')

describe('Schalter „Autopilot“ am Epic', () => {
  it('steht neben jeder Epic-Karte, nicht in ihr; bei einigen eingeschalteten mit „n/m“', async () => {
    const { wrapper } = await mountList()
    const farmSwitch = switchOf(wrapper, 'Farm und Wirtschaft')
    expect(farmSwitch.element.closest('.epic-card')).toBeNull()
    expect(farmSwitch.element.closest('.epic-row')?.querySelector('[data-epic="farm"]')).not.toBeNull()
    expect(farmSwitch.attributes('aria-checked')).toBe('false')
    expect(farmSwitch.get('.detail').text()).toBe('1/4')
    expect(farmSwitch.text()).toContain('Autopilot')
    expect(switchOf(wrapper, 'Welt').find('.detail').exists()).toBe(false)
  })

  it('schaltet bei einigen eingeschalteten mit einem Klick alle an, ohne eingestellte', async () => {
    const { wrapper, api } = await mountList()
    await switchOf(wrapper, 'Farm und Wirtschaft').trigger('click')
    expect(api.workflow.setFeatureAutopilot).toHaveBeenCalledWith({ autopilot: true, features: farm })
    await flushPromises()
    expect(checked(wrapper, 'Farm und Wirtschaft')).toBe('true')
    expect(switchOf(wrapper, 'Farm und Wirtschaft').find('.detail').exists()).toBe(false)
  })

  it('ist an, wenn alle an sind; ein Klick schaltet alle aus', async () => {
    const { wrapper, api, workflow } = await mountList()
    workflow.snapshot = snapshot({
      features: features.map((one) => (one.epic === 'farm' ? { ...one, autopilot: true } : one)),
      tickets: gameTickets
    })
    await flushPromises()
    expect(checked(wrapper, 'Farm und Wirtschaft')).toBe('true')
    await switchOf(wrapper, 'Farm und Wirtschaft').trigger('click')
    expect(api.workflow.setFeatureAutopilot).toHaveBeenCalledWith({ autopilot: false, features: farm })
  })

  it('ist gesperrt für ein Epic ohne Features und eines mit nur eingestellten', async () => {
    const { wrapper } = await mountList()
    expect(switchOf(wrapper, 'Später').attributes('disabled')).toBeDefined()
    expect(switchOf(wrapper, 'Darstellung').attributes('disabled')).toBeDefined()
    expect(switchOf(wrapper, 'Welt').attributes('disabled')).toBeUndefined()
  })
})

describe('Schalter „Autopilot“ am Feature', () => {
  it('steht neben jeder Zeile und setzt die Markierung nur dieses Features', async () => {
    const { wrapper, api } = await mountList()
    const ideen = switchOf(wrapper, 'Ideen')
    expect(ideen.element.closest('.feature-row')).toBeNull()
    expect(ideen.element.closest('li')?.querySelector('[data-feature="ideen"]')).not.toBeNull()
    expect(ideen.attributes('aria-checked')).toBe('false')
    await ideen.trigger('click')
    expect(api.workflow.setFeatureAutopilot).toHaveBeenCalledWith({ autopilot: true, features: ['ideen'] })
    await flushPromises()
    expect(checked(wrapper, 'Ideen')).toBe('true')
  })

  it('ist im Epic für eingestellte Features gesperrt', async () => {
    const { wrapper } = await mountList()
    useWorkflowNavigationStore().showEpic('farm')
    useWorkflowNavigationStore().showSunset = true
    await flushPromises()
    expect(checked(wrapper, 'Acker')).toBe('true')
    expect(switchOf(wrapper, 'Brache').attributes('disabled')).toBeDefined()
    expect(switchOf(wrapper, 'Tiere').attributes('disabled')).toBeUndefined()
  })

  it('springt zurück und nennt den Grund, wenn das Schreiben scheitert', async () => {
    const { wrapper, api } = await mountList()
    api.workflow.setFeatureAutopilot.mockResolvedValue([
      { feature: 'ideen', result: { kind: 'refused', reason: 'gone' } }
    ])
    await switchOf(wrapper, 'Ideen').trigger('click')
    await flushPromises()
    expect(checked(wrapper, 'Ideen')).toBe('false')
    expect(useNoticesStore().notice?.text).toBe('Dieses Feature gibt es nicht mehr.')
  })

  it('springt zurück, wenn die Anfrage selbst scheitert', async () => {
    const { wrapper, api } = await mountList()
    api.workflow.setFeatureAutopilot.mockRejectedValue(new Error('weg'))
    await switchOf(wrapper, 'Ideen').trigger('click')
    await flushPromises()
    expect(checked(wrapper, 'Ideen')).toBe('false')
    expect(useNoticesStore().notice?.text).toMatch(/^Speichern gescheitert: /)
  })

  it('nennt die Features, wenn am Epic mehrere scheitern', async () => {
    const { wrapper, api } = await mountList()
    api.workflow.setFeatureAutopilot.mockResolvedValue([
      ...saved(['acker', 'tiere']),
      { feature: 'handel', result: { kind: 'changed' } },
      { feature: 'ernte', result: { kind: 'refused', reason: 'outside' } }
    ])
    await switchOf(wrapper, 'Farm und Wirtschaft').trigger('click')
    await flushPromises()
    expect(useNoticesStore().notice?.text).toContain('Bei Handel, Ernte blieb die spec.md unverändert')
    expect(switchOf(wrapper, 'Farm und Wirtschaft').get('.detail').text()).toBe('2/4')
  })

  it('nimmt keinen zweiten Klick, solange das Schreiben läuft', async () => {
    const { wrapper, api } = await mountList()
    let finish: (results: FeatureAutopilotResult[]) => void = () => undefined
    api.workflow.setFeatureAutopilot.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    await switchOf(wrapper, 'Ideen').trigger('click')
    await switchOf(wrapper, 'Ideen').trigger('click')
    expect(api.workflow.setFeatureAutopilot).toHaveBeenCalledTimes(1)
    expect(checked(wrapper, 'Ideen')).toBe('true')
    finish(saved(['ideen']))
    await flushPromises()
    expect(checked(wrapper, 'Ideen')).toBe('true')
  })

  it('folgt nach dem Schreiben dem Stand, den der Dateiwächter bringt, auch einem von außen geänderten', async () => {
    const { wrapper, workflow } = await mountList()
    await switchOf(wrapper, 'Ideen').trigger('click')
    await flushPromises()
    const withIdeen = (autopilot: boolean) =>
      snapshot({
        features: features.map((one) => (one.id === 'ideen' ? { ...one, autopilot } : one)),
        tickets: gameTickets
      })
    workflow.snapshot = withIdeen(true)
    await flushPromises()
    expect(checked(wrapper, 'Ideen')).toBe('true')
    workflow.snapshot = withIdeen(false)
    await flushPromises()
    expect(checked(wrapper, 'Ideen')).toBe('false')
  })

  it('zeigt bis zum neuen Stand den geschriebenen Wert; ein fremder Stand danach gilt', async () => {
    const { wrapper, workflow } = await mountList()
    await switchOf(wrapper, 'Ideen').trigger('click')
    await flushPromises()
    expect(checked(wrapper, 'Ideen')).toBe('true')
    // Ein anderer Stand kommt, ohne die Markierung: Er gilt, der Schalter hält nicht fest.
    workflow.snapshot = snapshot({ features: [...features], tickets: gameTickets })
    await flushPromises()
    expect(checked(wrapper, 'Ideen')).toBe('false')
  })
})
