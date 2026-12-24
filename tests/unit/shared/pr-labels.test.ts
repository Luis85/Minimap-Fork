import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fastlaneLooks, isDone, isFastlane, priorityOf, projectLabels, withFastlane } from '@src/shared/pr-labels'

it('liest die Namen aus der Datei des Projekts', () => {
  expect(projectLabels(readFileSync('.minimap/pr-labels.json', 'utf8'))).toContain('ready-for-dev')
})

it.each(['', '{', '{"name":"x"}', '[{"color":"x"}]', '[{"name":7}]'])('nimmt aus %j keine Labels', (text) => {
  expect(projectLabels(text)).toEqual([])
})

it.each([
  [0, ['ui', 'P0']],
  [1, ['priority:p1']],
  [3, ['Priority:P3']],
  [1, ['P2', 'priority:P1', 'P3']],
  [4, []],
  [4, ['P4', 'priority: P1', 'xP1', 'P1-later']]
])('liest die Priorität %i aus %j (workflows/86)', (priority, names) => {
  expect(priorityOf(names)).toBe(priority)
})

it('erkennt die Abnahme unabhängig von Groß- und Kleinschreibung', () => {
  expect(isDone(['ui', 'Done'])).toBe(true)
  expect(isDone(['done-soon'])).toBe(false)
})

describe('Fastlane (workflows/87)', () => {
  it('erkennt das Label unabhängig von Groß- und Kleinschreibung, aber kein ähnliches', () => {
    expect(isFastlane(['ui', 'fastlane'])).toBe(true)
    expect(isFastlane(['Fastlane'])).toBe(true)
    expect(isFastlane(['fastlane-later', 'fast'])).toBe(false)
    expect(isFastlane([])).toBe(false)
  })

  it('setzt und entfernt nur dieses Label', () => {
    expect(withFastlane(['ui'], true)).toEqual(['ui', 'fastlane'])
    expect(withFastlane(['Fastlane', 'ui'], true)).toEqual(['ui', 'fastlane'])
    expect(withFastlane(['Fastlane', 'ui'], false)).toEqual(['ui'])
  })

  it('liest das Aussehen aus der Datei des Projekts', () => {
    const looks = fastlaneLooks(readFileSync('.minimap/pr-labels.json', 'utf8'))
    expect(looks.color).toMatch(/^[0-9A-F]{6}$/)
    expect(looks.description).toContain('Vorrang')
  })

  it('lässt weg, was fehlt oder GitHub nicht annähme', () => {
    expect(fastlaneLooks('{')).toEqual({})
    expect(fastlaneLooks('[{"name":"ui","color":"ffffff"}]')).toEqual({})
    const broken = JSON.stringify([{ name: 'fastlane', color: '#fff', description: 'x'.repeat(101) }])
    expect(fastlaneLooks(broken)).toEqual({})
  })
})
