/** Jede Art von Frage ist als Zeilen lesbar (remote-control/431): Kein Satz des Agenten fällt still weg. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { outlineOf } from '@src/shared/interactions/outline'
import { QUICK_TYPE_NAMES } from '@src/shared/interactions/quick/index'

type Content = Record<string, unknown> & { type: string }
const examples = (name: string): [string, Content][] => {
  const file = JSON.parse(readFileSync(`fixtures/agent-driven-interactions/quick/${name}.json`, 'utf8')) as object
  return Object.entries(file).flatMap(([part, value]) => {
    const content = (value as { content?: Content } | null)?.content
    return content ? [[`${name}/${part}`, content] as [string, Content]] : []
  })
}
/** Diese beantwortet niemand als Frage. */
const OWN_WAY = ['quiz', 'report', 'architecture']
const all = [...QUICK_TYPE_NAMES, 'compose-data', 'compare', 'api-kinds']
  .filter((name) => !OWN_WAY.includes(name))
  .flatMap(examples)

/** Sätze sind Texte mit Leerzeichen; Kennungen und Werte haben keine. */
const sentencesIn = (value: unknown, key = ''): string[] => {
  if (typeof value === 'string') return /\s/.test(value.trim()) && key !== 'html' ? [value.trim()] : []
  if (typeof value !== 'object' || !value) return []
  return Object.entries(value).flatMap(([name, part]) => sentencesIn(part, Array.isArray(value) ? key : name))
}

describe('Zeilen einer Frage', () => {
  it('kennt Beispiele zu jeder Art, die eine Antwort hat', () => {
    const seen = new Set(all.map(([, { type }]) => type))
    expect(QUICK_TYPE_NAMES.filter((name) => !seen.has(name) && !OWN_WAY.includes(name))).toEqual([])
  })

  it.each(all)('%s: nennt jeden Satz', (_name, content) => {
    const lines = outlineOf(content).map(({ text }) => text)
    expect(sentencesIn(content).filter((one) => !lines.includes(one))).toEqual([])
    expect(lines.length).toBeGreaterThan(0)
  })

  it('stellt Einzelheiten unter ihren Punkt und wiederholt die Überschrift nicht', () => {
    const options = [{ id: 'a', label: 'Montag', description: 'Alle sind da' }]
    expect(outlineOf({ type: 'x', question: 'Wann?', options }, ['Wann?'])).toEqual([
      { text: 'Montag', depth: 0 },
      { text: 'Alle sind da', depth: 1 }
    ])
  })
})
