import { describe, expect, it } from 'vitest'
import { defaultConfig } from '@src/shared/workflow/config'
import type { WorkflowConfig } from '@src/shared/workflow/model'
import { moved, placed, shifted, withEpicOrder, withFeatureOrder } from '@src/shared/workflow/priority-moves'
import { feature } from '../../builders'

const titles = { inbox: 'E', clarify: 'K', ready: 'B', build: 'A', verify: 'N', closed: 'G' }
const epic = (id: string, features: string[] = []) => ({ id, title: id, description: '', features })

function config(): WorkflowConfig {
  return {
    ...defaultConfig(titles, 'a', 'b', 'c'),
    epics: [epic('welt', ['karte', 'dorf']), epic('farm', ['tiere']), epic('leer')],
    looseFeatures: ['notizen', 'ideen']
  }
}

/** Alles außer der einen Liste, die sich ändern darf. */
function rest(next: WorkflowConfig, list: 'epics' | 'loose' | string) {
  return {
    ...next,
    epics: list === 'epics' ? [] : next.epics.map((one) => (one.id === list ? { ...one, features: [] } : one)),
    looseFeatures: list === 'loose' ? [] : next.looseFeatures
  }
}

describe('moved und shifted: eine ID an eine neue Stelle', () => {
  it('setzt die ID an die Stelle und hält sie in den Grenzen', () => {
    expect(moved(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b'])
    expect(moved(['a', 'b', 'c'], 'a', 9)).toEqual(['b', 'c', 'a'])
    expect(moved(['a', 'b', 'c'], 'b', -3)).toEqual(['b', 'a', 'c'])
  })

  it('schiebt eine Stelle nach oben oder unten; am Rand und ohne die ID bleibt alles', () => {
    expect(shifted(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c'])
    expect(shifted(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b'])
    expect(shifted(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c'])
    expect(shifted(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c'])
    expect(shifted(['a', 'b'], 'x', 1)).toEqual(['a', 'b'])
  })
})

describe('placed: die gezeigte Folge in die ganze Liste, Ausgeblendete bleiben an ihrem Platz', () => {
  it('ersetzt nur die Plätze der gezeigten IDs', () => {
    expect(placed(['a', 'x', 'b', 'c'], ['c', 'a', 'b'])).toEqual(['c', 'x', 'a', 'b'])
  })

  it('ohne Ausgeblendete ist es die gezeigte Folge', () => {
    expect(placed(['a', 'b'], ['b', 'a'])).toEqual(['b', 'a'])
  })
})

describe('withEpicOrder: schreibt nur die Liste epics', () => {
  it('ordnet die Einträge neu und behält Titel, Beschreibung und Features', () => {
    const before = config()
    const next = withEpicOrder(before, ['farm', 'welt', 'leer'])
    expect(next.epics.map(({ id }) => id)).toEqual(['farm', 'welt', 'leer'])
    expect(next.epics[1]).toEqual(before.epics[0])
    expect(rest(next, 'epics')).toEqual(rest(before, 'epics'))
  })

  it('übergeht unbekannte IDs und hängt nicht genannte Einträge in alter Folge an', () => {
    const next = withEpicOrder(config(), ['leer', 'fremd'])
    expect(next.epics.map(({ id }) => id)).toEqual(['leer', 'welt', 'farm'])
  })
})

describe('withFeatureOrder: schreibt genau die Liste eines Epics oder looseFeatures', () => {
  const features = [
    feature({ id: 'dorf', title: 'Dorf', epic: 'welt' }),
    feature({ id: 'karte', title: 'Karte', epic: 'welt' }),
    feature({ id: 'alt', title: 'Alt', epic: 'welt', sunset: true }),
    feature({ id: 'wege', title: 'Wege', epic: 'welt' }),
    feature({ id: 'tiere', title: 'Tiere', epic: 'farm' }),
    feature({ id: 'ideen', title: 'Ideen' }),
    feature({ id: 'notizen', title: 'Notizen' }),
    feature({ id: 'fremd', title: 'Fremd', epic: 'aussen' })
  ]

  it('setzt die Features des Epics in die gezeigte Folge; Ausgeblendete behalten ihren Platz', () => {
    const before = config()
    // Vorher: karte, dorf, dann nicht gelistet alt (eingestellt, ausgeblendet), wege.
    const result = withFeatureOrder(before, features, 'welt', ['wege', 'karte', 'dorf'])
    if ('reason' in result) throw new Error(result.reason)
    expect(result.config.epics[0]!.features).toEqual(['wege', 'karte', 'alt', 'dorf'])
    expect(rest(result.config, 'welt')).toEqual(rest(before, 'welt'))
  })

  it('schreibt für Features ohne Epic nur looseFeatures', () => {
    const before = config()
    const result = withFeatureOrder(before, features, '', ['ideen', 'notizen'])
    if ('reason' in result) throw new Error(result.reason)
    expect(result.config.looseFeatures).toEqual(['ideen', 'notizen'])
    expect(rest(result.config, 'loose')).toEqual(rest(before, 'loose'))
  })

  it('übergeht gezeigte IDs, die nicht in die Liste gehören', () => {
    const result = withFeatureOrder(config(), features, 'farm', ['ideen', 'tiere'])
    if ('reason' in result) throw new Error(result.reason)
    expect(result.config.epics[1]!.features).toEqual(['tiere'])
  })

  it('lehnt ein Epic ohne Eintrag ab: Es hat keine Liste', () => {
    expect(withFeatureOrder(config(), features, 'aussen', ['fremd'])).toEqual({ reason: 'unlisted' })
  })
})
