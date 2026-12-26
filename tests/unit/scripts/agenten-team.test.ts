// Die Agenten des Projekts passen zusammen: lesbare Profile, erreichbare Ziele, vorhandene Skills.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const ORDNER = '.minimap/agents'
const profile = readdirSync(ORDNER)
  .filter((datei) => datei.endsWith('.md'))
  .map((datei) => {
    const text = readFileSync(`${ORDNER}/${datei}`, 'utf8')
    const kopf = parse(/^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '') as { id: string; allowed_targets: string[] }
    return { datei, text, ...kopf }
  })

describe('Agenten des Projekts', () => {
  it('heißen wie ihre Datei und erreichen nur Agenten, die es gibt', () => {
    const ids = new Set(profile.map(({ id }) => `agent:${id}`))
    expect(profile.filter(({ id, datei }) => datei !== `${id}.md`)).toEqual([])
    const ziele = profile.flatMap(({ allowed_targets }) => allowed_targets.filter((ziel) => ziel.startsWith('agent:')))
    expect(ziele.filter((ziel) => !ids.has(ziel))).toEqual([])
  })
  it('nennen nur Skills, die es gibt', () => {
    const pfade = profile.flatMap(({ text }) => text.match(/\.claude\/skills\/[\w-]+\/SKILL\.md/g) ?? [])
    expect(pfade.length).toBeGreaterThan(0)
    expect(pfade.filter((pfad) => !existsSync(pfad))).toEqual([])
  })
})
