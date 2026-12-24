import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fastlaneLooks, isFastlane, projectLabels, withFastlane } from '@src/shared/pr-labels'

it('liest die Namen aus der Datei des Projekts', () => {
  expect(projectLabels(readFileSync('.minimap/pr-labels.json', 'utf8'))).toContain('ready-for-dev')
})

it.each(['', '{', '{"name":"x"}', '[{"color":"x"}]', '[{"name":7}]'])('nimmt aus %j keine Labels', (text) => {
  expect(projectLabels(text)).toEqual([])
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
