import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parse, stringify } from 'yaml'
import { builderArgs, packageFileName } from '../../../scripts/lib/ci-package.mjs'
import { copyUpdateFiles } from '../../../scripts/lib/update-files.mjs'

const platform = process.platform
const sha = 'abcdef01'
const target = '0.1.2'

/** Eine Kopie der Baukonfiguration im temporären Ordner. Kein Umschalter im Produkt. */
export function buildPackages({ folder, profile, project, url }) {
  const config = parse(readFileSync('electron-builder.yml', 'utf8'))
  config.publish = { provider: 'generic', url, useMultipleRangeRequest: false }
  config.releaseInfo = { releaseNotes: '**Testversion**' }
  const entry = 'out/main/update-probe.mjs'
  const setup = 'out/main/probe.json'
  const packages = {}
  copyFileSync(join(import.meta.dirname, 'probe.mjs'), entry)
  try {
    for (const stage of ['local', 'old', 'new']) {
      const version = stage === 'new' ? target : '0.1.1'
      const output = join(folder, stage + '-build')
      const file = join(folder, stage + '.yml')
      config.directories.output = output
      writeFileSync(file, stringify(config))
      writeFileSync(setup, JSON.stringify({ folder, profile, project, stage, target }))
      const args = builderArgs(platform, version, sha).filter(
        (arg) => stage !== 'local' || !arg.includes('minimapRelease')
      )
      execFileSync(
        process.execPath,
        [resolve('node_modules/electron-builder/cli.js'), ...args, '--config', file, '-c.extraMetadata.main=' + entry],
        { stdio: 'inherit' }
      )
      const name = packageFileName(platform, version, sha)
      const dir = join(folder, stage + '-feed')
      mkdirSync(dir)
      packages[stage] = join(dir, name)
      copyFileSync(join(output, name), packages[stage])
      copyUpdateFiles(output, dir, platform, version, name)
      rmSync(output, { recursive: true, force: true })
    }
  } finally {
    rmSync(entry, { force: true })
    rmSync(setup, { force: true })
  }
  return { ...packages, target }
}
