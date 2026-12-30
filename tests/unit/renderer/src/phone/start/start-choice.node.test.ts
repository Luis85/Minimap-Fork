import { describe, expect, it } from 'vitest'
import { chosen, deviations } from '@src/renderer/src/phone/start/start-choice'
import type { RemoteOffer, RemoteProvider } from '@src/shared/remote'

const ready = (part: Partial<RemoteProvider> = {}): RemoteProvider => ({
  id: 'claude',
  state: 'ready',
  models: [{ id: 'm', efforts: ['low', 'high'], defaultEffort: 'low' }],
  profiles: ['read-only', 'approval'],
  ...part
})
const offer = (...providers: RemoteProvider[]): RemoteOffer => ({ worktree: false, providers })

describe('Auswahl für eine neue Session', () => {
  it('beginnt beim ersten bereiten Anbieter mit seiner Vorgabe', () => {
    const out = ready({ id: 'codex', state: 'signed-out', models: [], profiles: [] })
    expect(chosen(offer(out, ready()))).toEqual({
      provider: 'claude',
      model: 'm',
      effort: 'low',
      profile: 'approval',
      folder: 'main'
    })
    expect(chosen(offer(out))).toBeUndefined()
  })

  it('beginnt mit „Erst fragen“, wo der Rechner es anbietet, und behält „Nur lesen“', () => {
    const asking = offer(ready({ profiles: ['read-only', 'ask-first'] }))
    expect(chosen(asking)).toMatchObject({ profile: 'ask-first' })
    expect(chosen(asking, { profile: 'read-only' })).toMatchObject({ profile: 'read-only' })
  })

  it('wählt „Alles erlauben“ nie von selbst', () => {
    const all = offer(ready({ profiles: ['read-only', 'ask-first', 'allow-all'] }))
    expect(chosen(all)).toMatchObject({ profile: 'ask-first' })
    expect(chosen(all, { profile: 'allow-all' })).toMatchObject({ profile: 'allow-all' })
  })

  it('weicht bei einer Fortsetzung auf keinen anderen Anbieter aus', () => {
    const out = ready({ id: 'codex', state: 'signed-out', models: [], profiles: [] })
    expect(chosen(offer(ready(), out), { provider: 'codex' }, true)).toBeUndefined()
    expect(chosen(offer(ready()), { provider: 'gemini' }, true)).toBeUndefined()
    expect(chosen(offer(ready(), out), { provider: 'claude' }, true)).toMatchObject({ provider: 'claude' })
  })

  it('behält, was noch angeboten ist, und ersetzt den Rest', () => {
    const wanted = { provider: 'claude', model: 'm', effort: 'high', folder: 'worktree' } as const
    expect(chosen(offer(ready()), wanted)).toMatchObject({ effort: 'high', folder: 'main' })
    expect(chosen(offer(ready()), { ...wanted, effort: null })).toMatchObject({ effort: null })
    expect(chosen(offer(ready()), { ...wanted, effort: 'max' })).toMatchObject({ effort: 'low' })
    expect(chosen(offer(ready()), { ...wanted, model: 'weg' })).toMatchObject({ model: 'm', effort: 'low' })
    expect(chosen(offer(ready({ profiles: ['read-only'] })), wanted)).toMatchObject({ profile: 'read-only' })
  })
})

describe('Abweichung von der Vorgabe', () => {
  const both = offer(
    ready({
      models: [
        { id: 'm', efforts: ['low', 'high'], defaultEffort: 'low' },
        { id: 'n', efforts: ['high', 'max'], defaultEffort: 'max' }
      ]
    })
  )
  const usual = chosen(both)!

  it('nennt nur, was jemand anders wählte', () => {
    expect(deviations(both, usual, usual)).toEqual({ model: false, effort: false, profile: false })
    expect(deviations(both, { ...usual, profile: 'read-only' }, usual)).toMatchObject({ profile: true, effort: false })
    expect(deviations(both, { ...usual, effort: 'high' }, usual)).toMatchObject({ model: false, effort: true })
  })

  it('zählt den Aufwand, den ein anderes Modell mitbringt, nicht mit', () => {
    const other = { ...usual, model: 'n', effort: 'max' }
    expect(deviations(both, other, usual)).toEqual({ model: true, effort: false, profile: false })
    expect(deviations(both, { ...other, effort: 'high' }, usual)).toMatchObject({ effort: true })
  })
})
