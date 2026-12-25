/**
 * Ein Wegwerf-Repository für `npm run factory`. Der Befehl läuft als echter Prozess über seinen Einstieg, mit echtem Git;
 * nur die schweren Programme (Vitest, tsc, oxlint, fallow, npm) ersetzt je eine Attrappe, die ihr Ende aus einer Datei liest.
 */
import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { delimiter, dirname, join, resolve } from 'node:path'
import { gitIn, tempFolder } from './leitstand/leitstand.testutil.ts'

/** Wie eine Attrappe endet: mit Exit-Code oder dadurch, dass das System sie wegnimmt. */
export interface Ending {
  exit?: number
  out?: string
  killed?: boolean
  /** Schreibt so nebenbei in den Arbeitsbaum, wie jemand, der während der Prüfung weiterarbeitet. */
  writes?: string
}

/** Die Programme aus node_modules und dem Projekt, die eine Prüfung startet, mit dem Namen ihrer Attrappe. */
const PROGRAMS = {
  vitest: 'node_modules/vitest/vitest.mjs',
  oxlint: 'node_modules/oxlint/bin/oxlint',
  eslint: 'node_modules/eslint/bin/eslint.js',
  tsc: 'node_modules/typescript/bin/tsc',
  'vue-tsc': 'node_modules/vue-tsc/bin/vue-tsc.js',
  npm: 'node_modules/npm/bin/npm-cli.js',
  quality: 'scripts/quality/quality.mjs'
} as const
export type Program = keyof typeof PROGRAMS

/** Endungen je Programm; `vitest --project lint` hat als `regeln` eine eigene, `--listFilesOnly` antwortet mit `liste`. */
export type Endings = Partial<Record<Program | 'regeln', Ending>> & { liste?: string[] }

const attrappe = (name: string): string => `
const fs = require('node:fs'), path = require('node:path')
const args = process.argv.slice(2)
fs.appendFileSync(process.env.ATTRAPPEN_LOG, JSON.stringify([${JSON.stringify(name)}, ...args]) + '\\n')
const endings = JSON.parse(process.env.ATTRAPPEN)
if (args.includes('--listFilesOnly')) {
  for (const file of endings.liste ?? []) console.log(path.join(fs.realpathSync(process.cwd()), file).split(path.sep).join('/'))
} else {
  const { exit = 0, out = '', killed, writes } = endings[args.join(' ').includes('--project lint') ? 'regeln' : ${JSON.stringify(name)}] ?? {}
  fs.writeSync(1, out)
  if (writes) fs.writeFileSync(writes, '')
  if (killed) process.kill(process.pid, 'SIGKILL')
  else process.exitCode = exit
}
`

const ENTRY = resolve('scripts/factory/factory.mjs')

export function shop() {
  const root = tempFolder()
  const log = join(tempFolder(), 'aufrufe.jsonl')
  const bin = tempFolder()
  writeFileSync(log, '')
  const git = (...args: string[]): string => gitIn(root, ...args).trim()
  const write = (file: string, text: string): void => {
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), text)
  }
  /** Schreibt die Dateien und committet alles; gibt den vollen Hash zurück. */
  const commit = (files: Record<string, string>, message = 'kasse/04: gebaut'): string => {
    for (const [file, text] of Object.entries(files)) write(file, text)
    git('add', '-A')
    git('commit', '-q', '--allow-empty', '-m', message)
    return git('rev-parse', 'HEAD')
  }
  git('init', '-q', '-b', 'main')
  git('config', 'core.autocrlf', 'false')
  for (const [name, file] of Object.entries(PROGRAMS)) {
    // `.mjs` kennt kein `require`: Die Attrappe liegt daneben.
    if (file.endsWith('.mjs')) {
      write(file, `import './attrappe.cjs'\n`)
      write(join(dirname(file), 'attrappe.cjs'), attrappe(name))
    } else write(file, attrappe(name))
  }
  const base = commit(
    { '.gitignore': 'node_modules/\n', 'package.json': '{}\n', 'src/kasse.ts': 'export const x = 1\n' },
    'Anfang'
  )
  return {
    root,
    base,
    git,
    write,
    commit,
    /** Ein Programm, das die Attrappe für `gh` ist: Es antwortet je Pfad mit JSON, sonst mit Exit 1. Nur unter POSIX. */
    gh(answers: Record<string, unknown>): void {
      const program = `#!${process.execPath}\nconst answers = ${JSON.stringify(answers)}
const path = process.argv.at(-1)
const key = Object.keys(answers).find((one) => path.startsWith(one))
if (key) console.log(JSON.stringify(answers[key]))
else process.exitCode = 1\n`
      writeFileSync(join(bin, 'gh'), program)
      chmodSync(join(bin, 'gh'), 0o755)
    },
    /** Was die Attrappen bekamen, je Aufruf Name und Argumente. */
    calls: (): string[][] =>
      readFileSync(log, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line)),
    has: (file: string): boolean => existsSync(join(root, file)),
    factory(args: string[], endings: Endings = {}, env: Record<string, string> = {}) {
      const { status, stdout, stderr } = spawnSync(process.execPath, [ENTRY, ...args], {
        cwd: root,
        encoding: 'utf8',
        env: {
          ...process.env,
          PATH: `${bin}${delimiter}${process.env['PATH'] ?? ''}`,
          npm_execpath: join(root, PROGRAMS.npm),
          ATTRAPPEN: JSON.stringify(endings),
          ATTRAPPEN_LOG: log,
          MINIMAP_WARTESCHLANGE: 'aus',
          MINIMAP_KLEINER_RECHNER: '0',
          CI: '',
          ...env
        }
      })
      return { exit: status, out: stdout, err: stderr, json: () => JSON.parse(stdout) }
    }
  }
}
export type Shop = ReturnType<typeof shop>
