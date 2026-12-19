// Ticket 10: Freigaben für Dateikopien respektieren Ablehnung, Einmalrecht und Widerruf; Zielwechsel, fremde
// Pfade, eine neue Fassung, eine andere Session und ein Neustart verlangen eine neue Entscheidung.
import { describe, expect, it, vi } from 'vitest'
import { createFileGrants } from '@src/main/interaction-frame/file-grants'
import { createGuestCopies } from '@src/main/interaction-frame/guest-copies'
import type { InteractionFileCopies } from '@src/main/ports/interaction-packages'
import type { Interaction } from '@src/shared/interactions/interaction'
import { opened, otherSession } from '../../shared/interactions/interactions.testutil'

const page = {
  requestKey: 'seite',
  content: {
    type: 'custom',
    package: 'fragen',
    question: {
      id: 'wahl',
      options: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' }
      ]
    },
    files: [
      { id: 'plan', path: 'docs/plan.md', purpose: 'Plan zeigen' },
      { id: 'fremd', path: 'link/geheim.md', purpose: 'Notizen' }
    ]
  }
}

/** Kopien im Speicher: `targets` ist, was `locate` je Pfad sagt; jede Kopie wird gezählt. */
function fakeCopies() {
  const targets = new Map<string, string | { reason: 'outside' | 'missing' }>([
    ['docs/plan.md', 'env-1/docs/plan.md#1:1'],
    ['link/geheim.md', { reason: 'outside' }]
  ])
  const copied: { instance: string; fileId: string; target: string }[] = []
  const copies: Pick<InteractionFileCopies, 'locate' | 'copy'> = {
    locate: async (_workdir, path) => targets.get(path) ?? { reason: 'missing' },
    copy: async ({ instance, fileId, target }) => {
      copied.push({ instance, fileId, target })
      return { root: `/kopien/${instance}` }
    }
  }
  return { copies, targets, copied }
}

const decisionOf = async (grants: ReturnType<typeof createFileGrants>, interaction: Interaction, id = 'plan') =>
  (await grants.items(interaction)).find((item) => item.id === id)?.decision

describe('Freigaben für Dateikopien', () => {
  it('ohne Entscheidung keine Kopie; die Dateien stehen mit Zweck und Zustand ihres Ziels', async () => {
    const { copies, copied } = fakeCopies()
    const grants = createFileGrants(copies)
    const interaction = opened(page)
    expect(await grants.items(interaction)).toEqual([
      { id: 'plan', path: 'docs/plan.md', purpose: 'Plan zeigen', decision: 'ask', target: 'ok' },
      { id: 'fremd', path: 'link/geheim.md', purpose: 'Notizen', decision: 'ask', target: 'outside' }
    ])
    expect(await grants.provide(interaction, 'g1')).toBeUndefined()
    expect(copied).toEqual([])
  })

  it('Ablehnung: nichts wird kopiert, die Ablehnung bleibt sichtbar', async () => {
    const { copies, copied } = fakeCopies()
    const grants = createFileGrants(copies)
    const interaction = opened(page)
    await grants.decide(interaction, 1, 'plan', 'deny')
    expect(await grants.provide(interaction, 'g1')).toBeUndefined()
    expect(copied).toEqual([])
    expect(await decisionOf(grants, interaction)).toBe('deny')
  })

  it('Einmalrecht: genau eine Kopie, auch wenn zwei Gäste gleichzeitig öffnen; danach wird wieder gefragt', async () => {
    const { copies, copied } = fakeCopies()
    const grants = createFileGrants(copies)
    const interaction = opened(page)
    await grants.decide(interaction, 1, 'plan', 'once')
    const roots = await Promise.all([grants.provide(interaction, 'g1'), grants.provide(interaction, 'g2')])
    expect(roots.filter(Boolean)).toHaveLength(1)
    expect(copied).toHaveLength(1)
    expect(await decisionOf(grants, interaction)).toBe('ask')
  })

  it('bis Widerruf: jede Öffnung bekommt die Kopie, nach dem Widerruf keine mehr', async () => {
    const { copies, copied } = fakeCopies()
    const grants = createFileGrants(copies)
    const interaction = opened(page)
    await grants.decide(interaction, 1, 'plan', 'interaction')
    expect(await grants.provide(interaction, 'g1')).toEqual({ root: '/kopien/g1', files: [page.content.files[0]] })
    expect((await grants.provide(interaction, 'g2'))?.root).toBe('/kopien/g2')
    await grants.decide(interaction, 1, 'plan', 'revoke')
    expect(await grants.provide(interaction, 'g3')).toBeUndefined()
    expect(copied.map((one) => one.instance)).toEqual(['g1', 'g2'])
    expect(await decisionOf(grants, interaction)).toBe('ask')
  })

  it('Zielwechsel: eine ersetzte Datei oder ein anderes Ziel verlangt eine neue Entscheidung', async () => {
    const { copies, copied, targets } = fakeCopies()
    const grants = createFileGrants(copies)
    const interaction = opened(page)
    await grants.decide(interaction, 1, 'plan', 'interaction')
    targets.set('docs/plan.md', 'env-1/docs/plan.md#1:2')
    expect(await grants.provide(interaction, 'g1')).toBeUndefined()
    expect(copied).toEqual([])
    targets.set('docs/plan.md', 'env-1/docs/plan.md#1:1')
    expect(await decisionOf(grants, interaction)).toBe('ask')
  })

  it('fremde Pfade: eine Datei außerhalb lässt sich nicht freigeben, eine unbekannte ID auch nicht', async () => {
    const { copies } = fakeCopies()
    const grants = createFileGrants(copies)
    const interaction = opened(page)
    expect(await grants.decide(interaction, 1, 'fremd', 'interaction')).toEqual({
      reason: 'conflict',
      path: '/fileId'
    })
    expect(await grants.decide(interaction, 1, 'erfunden', 'once')).toEqual({
      reason: 'invalid_input',
      path: '/fileId'
    })
    expect(await grants.decide(interaction, 2, 'plan', 'once')).toEqual({ reason: 'conflict', path: '/version' })
  })

  it('eine neue Fassung oder eine andere Session verlangt eine neue Entscheidung', async () => {
    const { copies } = fakeCopies()
    const grants = createFileGrants(copies)
    const interaction = opened(page)
    await grants.decide(interaction, 1, 'plan', 'interaction')
    expect(await decisionOf(grants, { ...interaction, version: 2 })).toBe('ask')
    await grants.decide(interaction, 1, 'plan', 'interaction')
    expect(await decisionOf(grants, { ...interaction, owner: otherSession })).toBe('ask')
  })

  it('Wiederherstellung: nach einem Neustart gibt es keine alte Freigabe', async () => {
    const { copies, copied } = fakeCopies()
    const interaction = opened(page)
    await createFileGrants(copies).decide(interaction, 1, 'plan', 'interaction')
    const restarted = createFileGrants(copies)
    expect(await decisionOf(restarted, interaction)).toBe('ask')
    expect(await restarted.provide(interaction, 'g1')).toBeUndefined()
    expect(copied).toEqual([])
  })
})

describe('Kopien je Gast', () => {
  it('merkt sich Ordner und Typ der Kopien eines Gastes und vergisst sie mit ihm', async () => {
    const { copies, targets } = fakeCopies()
    const grants = createFileGrants(copies)
    const interaction = opened(page)
    const drop = vi.fn(async () => {})
    const guests = createGuestCopies({ read: async () => ({ reason: 'missing' }), drop }, grants)
    await guests.provide(interaction, 'g0')
    expect(guests.of('g0')).toBeUndefined()
    await grants.decide(interaction, 1, 'plan', 'interaction')
    await guests.provide(interaction, 'g1')
    // Eine Endung, die das Schema nicht ausliefert (Markdown), bekommt keinen Typ: Der Gast sieht sie nicht.
    expect(guests.of('g1')).toEqual({ root: '/kopien/g1', types: new Map() })
    targets.set('docs/bild.png', 'env-1/docs/bild.png#1:3')
    const withImage = opened({
      ...page,
      content: { ...page.content, files: [{ id: 'bild', path: 'docs/bild.png', purpose: 'Skizze' }] }
    })
    await grants.decide(withImage, 1, 'bild', 'once')
    await guests.provide(withImage, 'g2')
    expect(guests.of('g2')).toEqual({ root: '/kopien/g2', types: new Map([['bild', 'image/png']]) })
    guests.released('g1')
    expect(guests.of('g1')).toBeUndefined()
    expect(drop).toHaveBeenCalledWith('g1')
  })
})
