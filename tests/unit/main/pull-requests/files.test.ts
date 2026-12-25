import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { persist, scan } from '@src/main/pull-requests/files'
import { absolutePath } from '@src/shared/brands'
import { fakeGit } from '@tests/fakes/git'

let folder = ''
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-akten-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

// Eine einzelne Klammer beendet den Kopf für `yaml`; was dahinter steht, ginge beim Speichern verloren.
it.each(['notiz: > %5', 'notiz: | %TAG !i! x'])(
  'überschreibt keine Akte, deren Kopf sie nicht ganz versteht (KIT-26): %s',
  async (line) => {
    const root = absolutePath(folder)
    const path = join(folder, '.minimap', 'pull-requests', 'csv.md')
    const text = `---\nschema_version: 3\nid: csv\ntitle: Test\n}\n${line}\neigen: bleibt\n---\nText\n`
    await mkdir(join(path, '..'), { recursive: true })
    await writeFile(path, text)
    const { records } = await scan(environmentFiles, root, fakeGit())
    for (const source of records.values())
      await persist(environmentFiles, root, { ...source.item, stage: 'design' }, source)
    expect(await readFile(path, 'utf8')).toBe(text)
  }
)

/** Legt die Akte mit diesen Zeilen im Kopf an und ändert ihre Stufe wie die App; liefert Ergebnis und Text danach. */
async function changeStage(lines: string) {
  const root = absolutePath(folder)
  const path = join(folder, '.minimap', 'pull-requests', 'csv.md')
  const text = `---\nschema_version: 3\nid: csv\ntitle: Test\n${lines}\n---\nText\n`
  await mkdir(join(path, '..'), { recursive: true })
  await writeFile(path, text)
  const { records, invalid } = await scan(environmentFiles, root, fakeGit())
  const source = records.get('csv')
  if (!source) throw new Error('Akte nicht gelesen')
  const result = await persist(environmentFiles, root, { ...source.item, stage: 'design' }, source)
  return { text, invalid, result, after: await readFile(path, 'utf8') }
}

describe('Akte mit fehlerhaftem Kopf (KIT-27)', () => {
  it.each([
    ['eine einzelne Klammer', '}\nnotiz: x\neigen: bleibt'],
    ['ein zweites Dokument', '--- \nnotiz: x\neigen: bleibt'],
    ['ein Ende des Dokuments', '...\nnotiz: x\neigen: bleibt'],
    ['Text hinter einem Wert', 'notiz: "x" y\neigen: bleibt'],
    ['Marken eines Konflikts', '<<<<<<< HEAD\nnotiz: x\n=======\nnotiz: y\n>>>>>>> main\neigen: bleibt'],
    ['ein offenes Anführungszeichen', 'notiz: "x\neigen: bleibt'],
    ['ein Wert mit zweitem Doppelpunkt', 'notiz: x: y\neigen: bleibt'],
    ['eine verrutschte Zeile', 'notiz:\n    a: x\n  b: y\neigen: bleibt'],
    ['Text, den der Leser ohne Fehler übergeht', '? notiz\n- x\neigen: bleibt']
  ])('zeigt sie, überschreibt sie aber nicht: %s', async (_, lines) => {
    const { text, invalid, result, after } = await changeStage(lines)
    expect(after).toBe(text)
    expect(result).toEqual({ reason: 'invalid' })
    expect(invalid).toBe(0)
  })

  // Hier geht nichts verloren; diese Akten bleiben speicherbar. Beim doppelten Schlüssel gilt wie bisher der letzte.
  it.each([
    ['ein doppelter Schlüssel', 'notiz: x\nnotiz: y\neigen: bleibt', 'notiz: y\neigen: bleibt\n'],
    ['eine Klammer am Ende', 'notiz: x\neigen: bleibt\n}', 'notiz: x\neigen: bleibt\n'],
    ['eine offene Liste', 'notiz: [x, y\neigen: bleibt', 'notiz:\n  - x\n  - y\neigen: bleibt\n'],
    ['ein reserviertes Zeichen', 'notiz: @kim\neigen: bleibt', 'notiz: "@kim"\neigen: bleibt\n'],
    ['ein leeres zweites Dokument', 'notiz: x\neigen: bleibt\n--- ', 'notiz: x\neigen: bleibt\n']
  ])('speichert sie, wenn nichts verloren geht: %s', async (_, lines, kept) => {
    const { result, after } = await changeStage(lines)
    expect(result).toMatchObject({ value: { stage: 'design' } })
    expect(after).toContain(`\n${kept}`)
    expect(after).toContain('\nstage: design\n')
  })
})
