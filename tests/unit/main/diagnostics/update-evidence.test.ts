import { mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { processLog } from '@src/main/diagnostics'
import { cleanup, preserveEvidence } from '@tests/e2e/updates/evidence.mjs'

it('sichert aus dem echten App-Protokoll nur Update-Diagnosen und aus der Probe nur bekannte Signale', () => {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-evidence-'))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  const profile = join(folder, 'Profil')
  const logs = join(profile, 'logs')
  const output = join(folder, 'evidence')
  const { log } = processLog(logs, undefined, { version: '0.1.1', platform: 'win32' }, false)
  renameSync(join(logs, 'main.log'), join(logs, 'main.previous.log'))
  log.warn('updates.failed', { reason: 'checksum', manual: true, detail: 'privat' })
  log.warn('app.relaunch', { reason: 'timeout', detail: 'privat' })
  log.error('updates.install', new Error('privat'))
  log.info('privat', { reason: 'checksum' })
  writeFileSync(join(profile, 'settings.json'), 'privat')
  writeFileSync(join(logs, 'pairing.log'), 'privat')
  writeFileSync(join(folder, 'Paket.exe'), 'privat')
  writeFileSync(join(folder, 'error'), 'Error: privat\n    at privat/update-probe.mjs:90:10')
  writeFileSync(join(folder, 'reject-ready'), JSON.stringify({ resources: 'privat' }))
  writeFileSync(join(folder, 'app-pid-42'), 'ok')
  preserveEvidence(folder, profile, output)
  expect(readdirSync(output).sort()).toEqual(['main.log', 'main.previous.log', 'signals.json'])
  const read = (file: string) => readFileSync(join(output, file), 'utf8')
  expect(read('main.previous.log')).toContain('app.start')
  expect(read('main.log')).toContain('checksum')
  expect(read('main.log')).toContain('updates.install')
  expect(read('main.log')).toContain('app.relaunch')
  expect(read('main.log')).toContain('timeout')
  expect(read('signals.json')).toContain('update-probe.mjs:90:10')
  expect(read('signals.json')).toContain('app-pid-42')
  expect(read('signals.json')).toContain('reject-ready')
  for (const file of readdirSync(output)) expect(read(file)).not.toContain('privat')
})

it('meldet Aufräumfehler und bewahrt den Fehler des eigentlichen Laufs', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  onTestFinished(() => warn.mockRestore())
  const failure = new Error('Paketprobe')
  const run = async () => {
    try {
      throw failure
    } finally {
      await cleanup(() => Promise.reject(new Error('privat')))
    }
  }
  await expect(run()).rejects.toBe(failure)
  expect(warn).toHaveBeenCalledOnce()
  expect(warn.mock.calls.flat().join(' ')).not.toContain('privat')
})
