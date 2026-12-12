import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parse, stringify } from 'yaml'

// Messaufbau im eigenen Buildordner. Die reguläre Konfiguration bleibt unverändert.
const windows = process.platform === 'win32'
const target = windows ? 'win' : 'mac'
const buildDir = 'artifacts/mcp20'
const name = windows ? 'minimap-inbox.exe' : 'minimap-inbox'
const output = join(buildDir, name)
const seaConfig = join(buildDir, 'sea.json')
const builderConfig = join(buildDir, 'electron-builder.yml')
const runtime = resolve(process.argv[2] || process.execPath)
const entry = join(buildDir, 'probe.cjs')
const request = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: '2025-11-25',
    capabilities: {},
    clientInfo: { name: 'probe', version: '1' }
  }
}
const response = {
  jsonrpc: '2.0',
  id: 1,
  result: {
    protocolVersion: '2025-11-25',
    capabilities: {},
    serverInfo: { name: 'minimap-inbox', version: '0.0.0' }
  }
}

function run(exe, args) {
  const result = spawnSync(exe, args, { stdio: 'inherit', windowsHide: true })
  if (result.status !== 0) {
    console.error(exe, result.error?.code || result.status)
    process.exit(1)
  }
}

if (!process.argv.includes('--measure-only')) {
  mkdirSync(buildDir, { recursive: true })
  // Bewusst nur genau eine bekannte JSON-RPC-Nachricht prüfen, kein produktiver Server.
  writeFileSync(
    entry,
    `
  const { isSea } = require('node:sea')
  if (!isSea() || process.env.PATH || process.argv[2] !== 'inbox' ||
      process.argv[3] !== '--environment' || process.argv[4] !== process.cwd()) process.exit(2)
  require('node:readline').createInterface({ input: process.stdin }).once('line', line => {
    if (line !== ${JSON.stringify(JSON.stringify(request))}) process.exit(3)
    process.stdout.write(${JSON.stringify(JSON.stringify(response) + '\n')})
  })
`
  )
  writeFileSync(
    seaConfig,
    JSON.stringify({
      main: entry,
      output,
      disableExperimentalSEAWarning: true,
      execArgvExtension: 'none'
    })
  )
  run(runtime, ['--build-sea', seaConfig])
  if (!windows) run('/usr/bin/codesign', ['--force', '--sign', '-', output])
  const config = parse(readFileSync('electron-builder.yml', 'utf8'))
  const options = config[target].fileOptions
  options.extraResources ??= []
  options.extraResources.push({ from: output, to: 'bin/' + name })
  config.directories.output = buildDir + '/Paket mit Leerzeichen'
  writeFileSync(builderConfig, stringify(config))
  run(process.execPath, [
    'node_modules/electron-builder/cli.js',
    '--config',
    builderConfig,
    '--' + target,
    windows ? '--x64' : '--arm64',
    '--dir',
    '--publish',
    'never'
  ])
}
const app = resolve(buildDir, 'Paket mit Leerzeichen', windows ? 'win-unpacked' : 'mac-arm64/Minimap.app')
run(process.execPath, ['scripts/package/check-' + target + '-package.mjs', app])
const installed = join(app, windows ? 'resources' : 'Contents/Resources', 'bin', name)
const folder = resolve(buildDir, 'Projekt mit Leerzeichen')
mkdirSync(folder, { recursive: true })
const runs = []
for (let i = 0; i < 21; i++) {
  const start = performance.now()
  const result = spawnSync(installed, ['inbox', '--environment', folder], {
    input: JSON.stringify(request) + '\n',
    encoding: 'utf8',
    windowsHide: true,
    timeout: 10000,
    env: { PATH: '', ...(windows ? { SystemRoot: process.env.SystemRoot } : {}) },
    cwd: folder
  })
  runs.push(Math.round(performance.now() - start))
  if (result.status !== 0 || result.stdout !== JSON.stringify(response) + '\n' || result.stderr) {
    console.error(result.error?.code, result.status, result.stdout, result.stderr)
    process.exit(1)
  }
}
const sorted = runs.slice(1).toSorted((a, b) => a - b)
console.log(JSON.stringify({ installed, first: runs[0], runs: runs.slice(1), p50: sorted[9], p95: sorted[18] }))
