import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { headingIds } from '../../src/shared/markdown-address'

// Die Coding-Guidelines liest jeder Agent, bevor er Code ändert. Darum bleibt die Seite kurz, und was sie nennt, gibt
// es: Links samt Anker, Pfade, Befehle, Skills und die Namen der Vorbilder in der verlinkten Datei derselben Zeile.

const PAGE = readFileSync('docs/coding-guidelines.md', 'utf8')
const MAX_LINES = 150

const scripts = (JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> }).scripts

const linksIn = (text: string): string[] => [...text.matchAll(/\]\(([^)\s]+)\)/g)].map(([, target = '']) => target)
const fileOf = (link: string): string => join('docs', link.split('#')[0] ?? '')

/** Gibt es die Überschrift zum Anker? Die Kennungen bildet dieselbe Funktion wie in der Vorschau der App. */
function hasHeading(file: string, anchor: string): boolean {
  const id = headingIds()
  const titles = [...readFileSync(file, 'utf8').matchAll(/^#{1,6} (.+)$/gm)].map(([, title = '']) => id(title.trim()))
  return titles.includes(decodeURIComponent(anchor))
}

function linkWorks(link: string): boolean {
  const file = fileOf(link)
  const anchor = link.split('#')[1]
  return existsSync(file) && (!anchor || hasHeading(file, anchor))
}

/** Ein Name in Code-Schrift: Befehl, Muster (`*Result`), Pfad ab der Wurzel, Skill oder Export der verlinkten Datei. */
function nameExists(name: string, line: string): boolean {
  const command = /^npm run ([\w:-]+)/.exec(name)?.[1]
  if (command) return command in scripts
  if (name.startsWith('*')) return true
  if (name.includes('/')) return existsSync(name)
  if (name.includes('-')) return existsSync(`.claude/skills/${name}/SKILL.md`)
  return linksIn(line).some(
    (link) =>
      existsSync(fileOf(link)) &&
      new RegExp(`export (?:const|function|type|interface) ${name}\\b`).test(readFileSync(fileOf(link), 'utf8'))
  )
}

/** Was die Seite nennt und es nicht gibt, je mit Zeile. */
function deadMentions(text: string): string[] {
  return text.split(/\r?\n/).flatMap((line, index) => {
    const names = [...line.matchAll(/`([^`]+)`/g)].map(([, name = '']) => name)
    const dead = [
      ...linksIn(line).filter((link) => !linkWorks(link)),
      ...names.filter((name) => !nameExists(name, line))
    ]
    return dead.map((mention) => `Zeile ${index + 1}: ${mention}`)
  })
}

describe('Coding-Guidelines', () => {
  it('nennt nur Links, Pfade, Befehle, Skills und Namen, die es gibt', () => {
    expect(linksIn(PAGE).length).toBeGreaterThan(0)
    expect(deadMentions(PAGE)).toEqual([])
  })

  it(`bleibt unter ${MAX_LINES} Zeilen`, () => {
    expect(PAGE.trimEnd().split('\n').length).toBeLessThan(MAX_LINES)
  })

  it('meldet, was ins Leere zeigt', () => {
    const text = [
      '[Rezepte](howto/fehlt.md)',
      '[Ziel](architecture.md#gibt-es-nicht)',
      '`tests/fehlt/` und `npm run fehlt -- <x>`',
      'Skill `fehlt-ganz`',
      '`fehltHier` in [brands.ts](../src/shared/brands.ts)'
    ].join('\n')
    expect(deadMentions(text)).toEqual([
      'Zeile 1: howto/fehlt.md',
      'Zeile 2: architecture.md#gibt-es-nicht',
      'Zeile 3: tests/fehlt/',
      'Zeile 3: npm run fehlt -- <x>',
      'Zeile 4: fehlt-ganz',
      'Zeile 5: fehltHier'
    ])
  })
})
