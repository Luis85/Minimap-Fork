// Belastet den Kanal-Befehl wie der rote Test: je Runde zwei Klone mit je drei Schreibern zugleich.
import { execFileSync, spawn } from 'node:child_process'
import { appendFileSync, existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const seconds = Number(process.argv[2] ?? 60)
const installed = join(process.cwd(), '.claude', 'skills', 'session-channel', 'channel.mjs')
if (process.argv[3] === 'neu') writeFileSync(installed, readFileSync(join(process.cwd(), 'probe', 'neu.mjs')))
const source = installed
const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'probe-')))
const log = join(root, 'fehler.log')
const env = { ...process.env, PROBE_LOG: log, GIT_CONFIG_GLOBAL: join(root, 'x'), GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'K', GIT_AUTHOR_EMAIL: 'k@example.com', GIT_COMMITTER_NAME: 'K', GIT_COMMITTER_EMAIL: 'k@example.com' }
const git = (cwd, ...a) => execFileSync('git', a, { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim()
// Mitschreiber: Scheitert ein Aufruf von git, sofort nachsehen, was mit dem genannten Objekt ist.
const spy = `
function spyOn(args, err, options) {
  const id = /[0-9a-f]{40}/.exec(err)?.[0]
  const place = id && join(git(['rev-parse', '--absolute-git-dir']), 'objects', id.slice(0, 2), id.slice(2))
  const look = () => { let file = 'fehlt'; try { file = 'lesbar ' + readFileSync(place).length } catch (e) { file = e.code } return { file, kennt: run(['cat-file', '-t', id ?? 'HEAD']).out.trim() || 'nein', erneut: run(args, options).ok } }
  const seen = [0, 20, 100, 500].map((ms) => { if (ms) pause(ms); return { ms, ...look() } })
  appendFileSync(process.env.PROBE_LOG, JSON.stringify({ args: args.slice(0, 3), err, seen }) + '\\n')
}
`
let text = readFileSync(source, 'utf8')
text = text.replace('import { existsSync,', 'import { appendFileSync, existsSync,')
text = text.replace("const pause = (ms) =>", spy + "const pause = (ms) =>")
text = text.replace("    if (ok) return out.trim()\n", "    if (ok) return out.trim()\n    spyOn(args, err, options)\n")
if (!text.includes('spyOn(args, err, options)\n')) throw new Error('Mitschreiber fehlt')
const call = (cwd, script, ...a) => new Promise((done) => {
  const child = spawn(process.execPath, [script, ...a], { cwd, env }); let err = ''
  child.stderr.on('data', (d) => (err += d)); child.stdout.resume(); child.on('close', (code) => done({ code, err }))
})
const failed = {}; let runs = 0, bad = 0, round = 0
const end = Date.now() + seconds * 1000
while (Date.now() < end) {
  round += 1; const base = join(root, 'r' + round); const bare = join(base, 'laden.git'); const repo = pathToFileURL(bare).href
  git(root, 'init', '-q', '--bare', '-b', 'main', bare); git(root, 'clone', '-q', repo, join(base, 'l'))
  writeFileSync(join(base, 'l', 'a.txt'), '1\n'); git(join(base, 'l'), 'add', '.'); git(join(base, 'l'), 'commit', '-qm', '1'); git(join(base, 'l'), 'push', '-q', 'origin', 'HEAD:refs/heads/main')
  const roles = [{ id: 'leitung', name: 'L', aufgabe: 'V', leitung: true }, { id: 'c1', name: 'C1', aufgabe: 'B' }, { id: 'c2', name: 'C2', aufgabe: 'B' }]
  writeFileSync(join(base, 'r.json'), JSON.stringify({ vorhaben: 'K', rollen: roles }))
  const made = await call(join(base, 'l'), source, 'einrichten', '--repo', repo, '--branch', 'k', '--rollen', join(base, 'r.json'))
  if (made.code) throw new Error(made.err)
  const clones = []
  for (const role of ['c1', 'c2']) {
    const cwd = join(base, role); git(root, 'clone', '-q', repo, cwd); const script = join(cwd, '.git', 'kanal.mjs'); writeFileSync(script, text)
    const joined = await call(cwd, script, 'anmelden', '--rolle', role, '--repo', repo, '--branch', 'k'); if (joined.code) throw new Error(joined.err)
    clones.push({ cwd, script, role })
  }
  for (let i = 0; i < 3 && Date.now() < end; i += 1) {
    const all = clones.flatMap(({ cwd, script, role }) => [
      call(cwd, script, 'senden', '--rolle', role, '--an', 'leitung', '--art', 'info', '--betreff', 'A', '--text', 'A' + i),
      call(cwd, script, 'senden', '--rolle', role, '--an', 'alle', '--art', 'info', '--betreff', 'B', '--text', 'B' + i),
      call(cwd, script, 'stand', '--rolle', role, '--text', 'Ich baue.')])
    for (const { code, err } of await Promise.all(all)) { runs += 1; if (code) { bad += 1; const key = err.split('\n')[0].replaceAll(/[0-9a-f]{40}/g, '…').slice(0, 140); failed[key] = (failed[key] ?? 0) + 1 } }
  }
}
console.log('Aufrufe', runs, 'gescheitert', bad, JSON.stringify(failed, null, 1))
console.log(existsSync(log) ? readFileSync(log, 'utf8').split('\n').slice(0, 60).join('\n') : 'Kein Aufruf von git scheiterte.')
