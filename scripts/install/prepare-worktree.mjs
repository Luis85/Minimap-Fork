// Bereitet einen neuen Worktree vor, den Minimap für eine Session anlegt (remote-control/156), statt `npm ci`:
//   node scripts/install/prepare-worktree.mjs
// Passt die Installation des Hauptordners, ist er in wenigen Sekunden bereit; sonst läuft `npm ci` wie sonst auch.
import { execFileSync, spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { dirname } from 'node:path'
import { prepareModules } from '../lib/worktree-modules.mjs'

const windows = process.platform === 'win32'
/** @param {string[]} args */
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()

const ready = prepareModules({
  main: realpathSync(dirname(git('rev-parse', '--path-format=absolute', '--git-common-dir'))),
  tree: realpathSync(git('rev-parse', '--show-toplevel')),
  windows,
  install: (cwd) =>
    spawnSync(windows ? 'npm.cmd' : 'npm', ['ci'], { cwd, stdio: 'inherit', shell: windows }).status === 0,
  log: (line) => console.log(line)
})
if (!ready) process.exitCode = 1
