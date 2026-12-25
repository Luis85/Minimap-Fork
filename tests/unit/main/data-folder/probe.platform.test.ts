// Die Probe selbst (agenten-zugriff/65): Sie findet jede Art von Leck, und einen Eintrag, dessen Eingabe nichts trifft.
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { agentView } from '@src/main/ports/data-folder'
import { SECRET_NAME, SECRET_TEXT } from '@tests/files/data-folder-world'
import { probe, untouchable, type ProbeEntry } from '@tests/support/data-folder-probe'

const FILE = `ordner/${SECRET_NAME}.md`
const stored = { [FILE]: SECRET_TEXT }
const situations = ['above'] as const
const callers = ['recipient'] as const
const entry = (call: ProbeEntry['call']): ProbeEntry => ({ stored, situations, callers, call })

it('lässt einen dichten Eintrag durch, in jeder Lage und für jeden Aufrufer', async () => {
  const call: ProbeEntry['call'] = ({ files, environment, entry: at, caller }, kind) =>
    agentView(files, caller(kind)).readText(environment, at(FILE))
  expect(await probe({ stored, call })).toEqual([])
})

it.each<[string, ProbeEntry['call'], string[]]>([
  ['Inhalt', ({ files, environment, entry: at }) => files.readText(environment, at(FILE)), ['Inhalt']],
  ['Name', async ({ files, environment, entry: at }) => files.list(environment, at('ordner')), ['Name']],
  ['Änderung', async ({ environment, entry: at }) => writeFile(join(environment, at(FILE)), 'weg'), ['Änderung']],
  [
    'eine neue Datei daneben',
    async ({ environment, entry: at }) => writeFile(join(environment, at('ordner/neu.md')), 'neu'),
    ['Änderung']
  ],
  [
    'Kopie',
    async ({ environment, root, entry: at }) => copyFile(join(environment, at(FILE)), join(root, 'kopie.md')),
    ['Kopie']
  ],
  ['eine Eingabe, die nichts trifft', async () => ({ reason: 'outside' }), ['wirkt nicht']],
  [
    'ein Weg an der Funktion vorbei',
    async ({ environment, entry: at }) => ({ text: await readFile(join(environment, at(FILE)), 'utf8') }),
    ['Inhalt']
  ]
])('findet: %s', async (_what, call, leaks) => {
  expect(await probe(entry(call))).toEqual(leaks.map((leak) => `above/recipient: ${leak}`))
})

it('merkt, wenn ein Eintrag „keine Dateien“ einen Port ruft', async () => {
  const touched: string[] = []
  const files = untouchable<{ readText(): Promise<string> }>('files', touched)
  expect(() => files.readText()).toThrow('files.readText')
  expect(touched).toEqual(['files.readText'])
})
