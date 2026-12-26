/** Ein Vorhaben mit echtem Git für die Tests von `.claude/skills/factory/factory.mjs`: ein Remote und mehrere Klone. */
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const SCRIPT = join(process.cwd(), '.claude', 'skills', 'factory', 'factory.mjs')
export const COORDINATION = 'factory/7/koordination'
export const HEAD = 'feature/kasse'

/** Kein Einfluss der Einstellungen des Rechners; die Identität kommt aus der Umgebung. */
const env = {
  ...process.env,
  ...{ GIT_CONFIG_GLOBAL: join(tmpdir(), 'gibt-es-nicht'), GIT_CONFIG_NOSYSTEM: '1' },
  ...{ GIT_AUTHOR_NAME: 'Kim', GIT_AUTHOR_EMAIL: 'kim@example.com' },
  ...{ GIT_COMMITTER_NAME: 'Kim', GIT_COMMITTER_EMAIL: 'kim@example.com' }
}

export interface Ran {
  code: number | null
  out: string
  err: string
}

export const packageFile = (file: string, head: Record<string, string> = {}): string => {
  const nr = file.slice(0, 2)
  const fields = { paket: nr, titel: `Titel ${nr}`, branch: `pr-7/${file}`, braucht: '[]', status: 'offen', worker: '' }
  const lines = Object.entries({ ...fields, commit: '', ...head }).map(([key, value]) => `${key}: ${value}`)
  const parts = '**Ziel:** Kasse\n\n**Umfang:**\n\n- kasse/01\n\n**Fertig, wenn:** Tests grün'
  return `---\n${lines.join('\n')}\n---\n\n# Paket\n\n${parts}\n\n## Von der Leitung\n\n(leer)\n\n## Bearbeitung\n\n**Stand:**\n`
}

export function undertaking() {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'minimap-factory-')))
  const remote = join(root, 'kasse', 'laden.git')
  const git = (cwd: string, ...args: string[]): string =>
    execFileSync('git', args, { cwd, encoding: 'utf8', env, stdio: 'pipe' }).trim()
  const write = (folder: string, files: Record<string, string>) => {
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(dirname(join(folder, name)), { recursive: true })
      writeFileSync(join(folder, name), text)
    }
  }
  const clone = (name: string, ...options: string[]): string => {
    git(root, 'clone', '-q', ...options, pathToFileURL(remote).href, name)
    return join(root, name)
  }
  const run = (cwd: string, ...args: string[]): Ran => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8', env })
    return { code: status, out: stdout, err: stderr }
  }
  const launch = (cut: boolean, cwd: string, args: string[]): Promise<Ran> =>
    new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [SCRIPT, ...args], { cwd, env })
      if (cut) child.stdout.destroy()
      const ran: Ran = { code: null, out: '', err: '' }
      child.stdout.on('data', (part) => (ran.out += String(part)))
      child.stderr.on('data', (part) => (ran.err += String(part)))
      child.on('error', reject)
      child.on('close', (code) => resolve({ ...ran, code }))
    })

  const start = (cwd: string, ...args: string[]) => launch(false, cwd, args)
  /** Wie `start`, aber niemand liest die Ausgabe, wie nach `| head -1`. */
  const startCut = (cwd: string, ...args: string[]) => launch(true, cwd, args)

  git(root, 'init', '-q', '--bare', '-b', 'main', remote)
  const lead = join(root, 'leitung')
  git(root, 'clone', '-q', pathToFileURL(remote).href, lead)
  for (const name of ['eins', 'zwei', 'drei']) {
    write(lead, { 'app.txt': `${name}\n` })
    git(lead, 'add', '-A')
    git(lead, 'commit', '-q', '-m', name)
  }
  git(lead, 'push', '-q', 'origin', 'HEAD:refs/heads/main', `HEAD:refs/heads/${HEAD}`)

  const folder = (at: string, who: string) => join(at, '.claude', 'worktrees', `factory-7-${who}`)
  const create = (...more: string[]) =>
    run(lead, 'anlegen', '7', '--head', HEAD, '--repo', 'kasse/laden', '--titel', 'Kasse "neu"', ...more)
  /** Legt an und sichert Pakete: Dateiname ohne Endung auf abweichende Felder im Kopf. */
  const plan = (packages: Record<string, Record<string, string>>): Ran => {
    create()
    const files = Object.entries(packages).map(([file, head]) => [`pakete/${file}.md`, packageFile(file, head)])
    write(folder(lead, 'leitung'), Object.fromEntries(files))
    return run(lead, 'sichern', '7', '-m', 'Pakete')
  }
  return {
    ...{ root, remote, lead, git, write, clone, run, start, startCut, folder, create, plan },
    /** Der Inhalt einer Datei auf dem Remote. */
    show: (file: string, branch = COORDINATION) => git(remote, 'show', `${branch}:${file}`),
    remove: () => rmSync(root, { recursive: true, force: true, maxRetries: 5 })
  }
}
