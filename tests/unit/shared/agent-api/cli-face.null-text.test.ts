/**
 * Ein Feld, das Text oder `null` nimmt, an der CLI (agenten-zugriff/54): Das Flag liest immer Text, `null` gibt nur die
 * Eingabe als JSON. Die Regel hängt am Schema, nicht an einer Operation.
 */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { cliCommands, cliHelp, cliWordsOf, parseCli } from '@src/shared/agent-api/cli-face'
import { defineOperation } from '@src/shared/agent-api/define-operation'

const operation = (id: 'demo.file' | 'demo.sort', input: v.GenericSchema, example?: Record<string, unknown>) =>
  defineOperation({
    id,
    useCase: 'test',
    access: 'view',
    effect: 'read',
    needsApp: true,
    input,
    output: v.object({}),
    reasons: {},
    description: 'Files something.',
    ...(example && { example })
  })

const FILE = v.object({
  title: v.string(),
  feature: v.optional(v.nullable(v.pipe(v.string(), v.maxLength(20)))),
  side: v.optional(v.nullable(v.picklist(['left', 'right']))),
  share: v.optional(v.nullable(v.number())),
  note: v.nullish(v.union([v.literal('none'), v.pipe(v.string(), v.minLength(6))]))
})
const file = operation('demo.file', FILE, { title: 'Neu', feature: 'checkout' })

/** Die gelesene Eingabe, oder die Felder, die nicht passen. */
function read(...argv: string[]) {
  const asked = parseCli([file], ['demo', 'file', ...argv])
  if (asked.kind === 'run') return asked.input
  return 'fields' in asked ? asked.fields : asked.kind
}

describe('Text oder null', () => {
  it.each([
    ['checkout', 'checkout'],
    ['null', 'null'],
    ['', ''],
    ['12', '12'],
    ['"checkout"', '"checkout"'],
    ['{"a":1}', '{"a":1}']
  ])('--feature %j ist der Text %j', (given, text) => {
    expect(read('--title', 'Neu', '--feature', given)).toEqual({ title: 'Neu', feature: text })
    expect(read('--title', 'Neu', `--feature=${given}`)).toEqual({ title: 'Neu', feature: text })
  })

  it('null und Text gehen als JSON-Argument, und ohne das Feld fehlt es in der Eingabe', () => {
    expect(read('{"title":"Neu","feature":null}')).toEqual({ title: 'Neu', feature: null })
    expect(read('{"title":"Neu","feature":"checkout"}')).toEqual({ title: 'Neu', feature: 'checkout' })
    expect(read('--title', 'Neu')).toEqual({ title: 'Neu' })
  })

  it('ein Flag ohne Wert und ein Text gegen das Schema bleiben falsche Eingaben', () => {
    expect(read('--title', 'Neu', '--feature')).toEqual(['--feature'])
    expect(read('--title', 'Neu', '--feature', 'x'.repeat(21))).toEqual(['--feature'])
    expect(read('--title', 'Neu', '--side', 'null')).toEqual(['--side'])
  })

  it('gilt auch für feste Werte und mehrere Arten Text; eine Zahl oder null bleibt JSON', () => {
    expect(read('--title', 'Neu', '--side', 'left')).toEqual({ title: 'Neu', side: 'left' })
    expect(read('--title', 'Neu', '--note', 'none')).toEqual({ title: 'Neu', note: 'none' })
    expect(read('--title', 'Neu', '--note', 'längerer Text')).toEqual({ title: 'Neu', note: 'längerer Text' })
    expect(read('--title', 'Neu', '--share', 'null')).toEqual({ title: 'Neu', share: null })
    expect(read('--title', 'Neu', '--share', '5')).toEqual({ title: 'Neu', share: 5 })
  })
})

describe('Hilfe', () => {
  const helpOf = (one: typeof file, language: 'de' | 'en' = 'de') =>
    cliHelp([one], cliWordsOf(language), cliCommands([one])[0])

  it('nennt das Flag mit Text, die Form samt null und je ein Beispiel', () => {
    const help = helpOf(file)
    expect(help).toContain('[--feature <string>]')
    expect(help).toContain('[--side <left|right>]')
    expect(help).toMatch(/--feature +string \(length \.\.20\) \| null/)
    expect(help).toContain(cliWordsOf('de').nullValue)
    expect(help).toContain('  minimap demo file --title Neu --feature checkout\n')
    expect(help).toContain(`  minimap demo file '{"title":"Neu","feature":null,"side":null,"note":null}'\n`)
    expect(helpOf(file, 'en')).toContain(cliWordsOf('en').nullValue)
  })

  it('jedes gezeigte Beispiel ist ein gültiger Aufruf', () => {
    const shown = [...helpOf(file).matchAll(/^ {2}minimap (.*)$/gm)].map(([, line = '']) => line)
    expect(shown).toHaveLength(2)
    const argvOf = (line: string) =>
      [...line.matchAll(/'([^']*)'|(\S+)/g)].map(([, quoted, bare]) => quoted ?? bare ?? '')
    for (const line of shown) expect(parseCli([file], argvOf(line)), line).toMatchObject({ kind: 'run' })
  })

  it('steht null schon im Beispiel der Operation, zeigt sie es einmal und nie als Text', () => {
    const help = helpOf(operation('demo.file', v.object({ feature: v.nullable(v.string()) }), { feature: null }))
    expect(help.match(/minimap demo file '\{"feature":null\}'/g)).toHaveLength(1)
    expect(help).not.toContain('--feature null')
  })

  it('ohne ein solches Feld steht nichts davon da', () => {
    const help = helpOf(operation('demo.sort', v.object({ share: v.nullable(v.number()) }), { share: 1 }))
    expect(help).not.toContain(cliWordsOf('de').nullValue)
    expect(help).toContain('--share <json>')
  })
})
