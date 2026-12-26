// Der Skill factory bleibt in jedem Zug im Kontext und wird von mehreren Sitzungen gelesen: Größe je Datei, Form der Eval-Fälle,
// und dass Beispiele und Befehle zu dem passen, was scripts/leitstand und scripts/factory wirklich kennen.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { factory } from '@scripts/factory/befehle.ts'
import { leitstand } from '@scripts/leitstand/befehle.ts'
import { misnamedInDepartment, misnamedInRun } from '@scripts/leitstand/feldnamen.ts'
import { departmentSchema, readStrict, runSchema } from '@scripts/leitstand/schema.ts'

const read = (file: string): string =>
  readFileSync(join('.claude', 'skills', 'factory', file), 'utf8').replaceAll('\r\n', '\n')
const files = readdirSync(join('.claude', 'skills', 'factory')).toSorted()
const texts = files.filter((file) => file.endsWith('.md'))

/** Höchstens so viele Zeichen. Die Grenzen ändert nur der Nutzer (`improve.md`). */
const LIMITS: Readonly<Record<string, number>> = {
  'SKILL.md': 11_500,
  'departments.md': 11_000,
  'improve.md': 3_000,
  'run-files.md': 7_000,
  'shared-rules.md': 5_500,
  'start.md': 5_000,
  'writer-rules.md': 2_500
}
/** Wächst mit jeder Änderung und wird je Lauf gekürzt. */
const GROWING = ['learned.md']

describe('Dateien', () => {
  it('haben jede eine Grenze', () => {
    expect(texts).toEqual([...Object.keys(LIMITS), ...GROWING].toSorted())
  })

  it.each(Object.entries(LIMITS))('%s bleibt unter %i Zeichen', (file, limit) => {
    expect(read(file).length).toBeLessThanOrEqual(limit)
  })

  it('nennt SKILL.md alle direkt, und kein Verweis geht ins Leere', () => {
    const linked = (file: string): string[] => [...read(file).matchAll(/\]\(([^)#]+)\)/g)].map(([, to = '']) => to)
    expect(files.filter((file) => file !== 'SKILL.md' && !linked('SKILL.md').includes(file))).toEqual([])
    const dead = texts.flatMap((file) => linked(file).filter((to) => !existsSync(join('.claude/skills/factory', to))))
    expect(dead).toEqual([])
  })
})

describe('Beispiele und Befehle', () => {
  const [run, department] = [...read('run-files.md').matchAll(/```json\n([\s\S]*?)```/g)].map(
    ([, json = '']): unknown => JSON.parse(json)
  )

  it('liest der Leitstand ohne Einwand', () => {
    const lead = readStrict(runSchema, run, 'lauf.json')
    expect('ok' in lead ? misnamedInRun(lead.ok) : lead.problems).toEqual([])
    const own = readStrict(departmentSchema, department, 'bau.json')
    expect('ok' in own ? misnamedInDepartment(department, 'bau.json') : own.problems).toEqual([])
  })

  it('gibt es alle', async () => {
    const all = texts
      .filter((file) => !GROWING.includes(file))
      .map(read)
      .join('\n')
    const named = (tool: string): string[] => [
      ...new Set([...all.matchAll(new RegExp(`npm run ${tool} -- ([a-z]+)`, 'g'))].map(([, name = '']) => name))
    ]
    for (const name of named('leitstand')) expect((await leitstand([name, '--hilfe'], '.')).exitCode, name).toBe(0)
    const { out } = await factory(['hilfe'], '.')
    expect(named('factory').toSorted()).toEqual(['liefern', 'schnitt'])
    for (const name of named('factory')) expect(out).toContain(`  ${name} `)
  })
})

describe('evals.json', () => {
  interface Case {
    id: string
    role: string
    situation: string
    expect: string[]
  }
  const { skill, how, cases } = JSON.parse(read('evals.json')) as { skill: string; how: string; cases: Case[] }
  const ROLES = ['art-director', 'build', 'merge', 'review', 'improvement', 'release']

  it('nennt Skill und Verfahren, und jede Kennung nur einmal', () => {
    expect({ skill, how }).toEqual({ skill: 'factory', how: expect.stringMatching(/\S/) })
    const ids = cases.map(({ id }) => id)
    expect(ids).toEqual([...new Set(ids)])
  })

  it.each(cases.map((one) => [one.id, one] as const))('%s hat Rolle, Lage und Erwartung, kurz', (_, one) => {
    expect(Object.keys(one)).toEqual(['id', 'role', 'situation', 'expect'])
    expect(one.id).toMatch(/^[a-z]+(?:-[a-z0-9]+)*$/)
    expect(ROLES).toContain(one.role)
    expect(one.situation).toMatch(/\S/)
    expect(one.expect.length).toBeGreaterThan(0)
    for (const line of one.expect) expect(line).toMatch(/\S/)
    expect(JSON.stringify(one).length).toBeLessThanOrEqual(700)
  })
})
