// Die Skripte unter `.claude/` starten wirklich (STATIK-N1): Kein Typcheck und kein Import eines Tests sah, dass
// `pr-record.mjs` einen Export unter altem Namen verlangte. Dazu die Probe, ob jeder Import aus scripts/ und src/ noch etwas findet.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { rolldown } from 'rolldown'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FIELDS, parseRecordFile } from '../../../scripts/lib/pr-record.mjs'

const root = join(process.cwd(), '.claude')
const PROCESSES = 30_000

let folder = ''
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'minimap-skill-skripte-'))
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

const node = (args: string[], env = {}): string =>
  execFileSync(process.execPath, args, { cwd: folder, encoding: 'utf8', env: { ...process.env, ...env } })

describe('claim-pr/pr-record.mjs als Prozess', () => {
  const script = join(root, 'skills', 'claim-pr', 'pr-record.mjs')

  it('--fields nennt die Felder für gh', { timeout: PROCESSES }, () => {
    expect(node([script, '--fields'])).toBe(FIELDS)
  })

  it('--new legt eine Akte an, --set liest und ändert sie', { timeout: PROCESSES }, () => {
    const file = node([script, '--new', '--title', 'Probe', '--branch', 'feature/probe', '--dir', folder]).trim()
    const created = parseRecordFile(readFileSync(file, 'utf8'))?.meta
    expect(file.startsWith(folder)).toBe(true)
    expect(created).toMatchObject({ title: 'Probe', branch: 'feature/probe', stage: 'ideation' })

    const id = String(created?.id)
    expect(node([script, '--set', '--id', id, '--stage', 'design', '--dir', folder]).trim()).toBe(file)
    expect(parseRecordFile(readFileSync(file, 'utf8'))?.meta).toMatchObject({ id, title: 'Probe', stage: 'design' })
  })
})

// Der Bündler sieht nur feste Pfade; context.mjs setzt seine Pfade nach src/main zusammen, darum hier ein echter Lauf.
it('idea/context.mjs öffnet die Arbeitsstände mit den Modulen aus src/main', { timeout: PROCESSES }, () => {
  const url = pathToFileURL(join(root, 'skills', 'idea', 'context.mjs')).href
  const program = `import { withContexts } from ${JSON.stringify(url)}
    await withContexts(async (contexts) => process.stdout.write(typeof contexts))`
  expect(node(['--input-type=module', '-e', program], { MINIMAP_IDEA_PROFILE: folder })).toBe('object')
})

/** Alle Skripte unter `.claude/`, ohne die Worktrees anderer Sessions und ohne Typdateien. */
function scripts(): string[] {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'worktrees')
    .flatMap(({ name }) =>
      readdirSync(join(root, name), { recursive: true, encoding: 'utf8' }).map((entry) => join(root, name, entry))
    )
    .filter((path) => /\.[cm]?[jt]s$/.test(path) && !/\.d\.[cm]?ts$/.test(path))
}

const BROKEN = new Set(['MISSING_EXPORT', 'IMPORT_IS_UNDEFINED', 'UNRESOLVED_IMPORT'])

/** Was beim Verbinden der Module von `input` fehlt, sonst leer. Führt nichts aus und schreibt nichts. */
async function brokenImports(input: string): Promise<string[]> {
  const found: string[] = []
  const bundle = await rolldown({
    input,
    platform: 'node',
    external: (id) => !/^(\.|\/|[a-z]:[\\/])/i.test(id),
    onLog: (_level, log) => void (BROKEN.has(log.code ?? '') && found.push(log.message)),
    plugins: [
      {
        // Ein Ablauf für Claude Code endet mit `return` auf oberster Ebene; das ist nur in seiner Hülle gültig.
        name: 'workflow-return',
        transform: (code, id) => (/[\\/]workflows[\\/]/.test(id) ? code.replaceAll(/^return\b/gm, 'void') : null)
      }
    ]
  })
  try {
    await bundle.generate()
  } catch (error) {
    found.push(String(error))
  } finally {
    await bundle.close()
  }
  return found.map((message) => `${input}: ${message}`)
}

describe('Importe der Skripte unter .claude/', () => {
  it('jeder Name und jede Datei ist vorhanden', { timeout: PROCESSES }, async () => {
    const files = scripts()
    expect(files.length).toBeGreaterThan(0)
    expect((await Promise.all(files.map(brokenImports))).flat()).toEqual([])
  })

  it('meldet einen fehlenden Export, auch über den Namensraum, und eine fehlende Datei', async () => {
    mkdirSync(join(folder, 'lib'))
    writeFileSync(join(folder, 'lib', 'a.mjs'), 'export const neu = 1\n')
    const probe = async (code: string): Promise<string> => {
      const file = join(folder, 'probe.mjs')
      writeFileSync(file, code)
      return (await brokenImports(file)).join('\n')
    }
    expect(await probe("import { neu } from './lib/a.mjs'\nconsole.log(neu)")).toBe('')
    expect(await probe("import { alt } from './lib/a.mjs'\nconsole.log(alt)")).toContain('alt')
    expect(await probe("import * as a from './lib/a.mjs'\nconsole.log(a.alt)")).toContain('alt')
    expect(await probe("import { neu } from './lib/b.mjs'\nconsole.log(neu)")).toContain('b.mjs')
  })
})
