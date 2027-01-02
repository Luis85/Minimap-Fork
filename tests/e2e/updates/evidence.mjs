/** Nur für rote Paketproben. Kein Profil kopieren. Hauptprotokoll und Signale können Pfade,
 * Meldungen oder Stapelspuren enthalten, deshalb nur die für die Diagnose nötigen Felder übernehmen. */
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const signals = new Set(
  `
  local original checksum interrupt interrupted retry retry-started loading ready install confirmed arrived old-ended updated
  reject-ready reject-install rejected return-pid verify-return returned abort-ready abort-install abort-installer aborted
  first-start second-start hold-installer installer-running during-install stop-installer installer-ended
  defer-cli-ready defer-cli-quit defer-ready defer-quit recheck-ready recheck-quit normal-ready normal-quit normal-updated
  abort-after-swap aborted-after-swap after-swap reinstalled
  slow-dispose stop-apps error safe-start safe-entered safe-returned
`
    .trim()
    .split(/\s+/)
)

function trace(folder) {
  const events = []
  for (const name of readdirSync(folder)) {
    if (!signals.has(name) && !/^app-pid-\d{1,10}$/.test(name)) continue
    const path = join(folder, name)
    const stat = lstatSync(path)
    if (!stat.isFile()) continue
    const raw = stat.size <= 16384 ? readFileSync(path, 'utf8') : ''
    const value = /^(?:ok|\d{1,10}|\d{1,4}\.\d{1,4}\.\d{1,4})$/.test(raw) ? raw : undefined
    const frame = name === 'error' ? /update-probe\.mjs:\d+:\d+/.exec(raw)?.[0] : undefined
    events.push({ name, at: stat.mtime.toISOString(), value, frame })
  }
  return events.sort((a, b) => a.at.localeCompare(b.at))
}

const operations = new Set([
  'app.start',
  'app.quit',
  'app.relaunch',
  'updates.state',
  'updates.processes',
  'updates.unverified',
  'updates.failed',
  'updates.deferred',
  'updates.install',
  'updates.sessionEnd',
  'updates.wait',
  'updates.notice',
  'menu.check-updates'
])
const reasons = new Set([
  'offline',
  'no-release',
  'unreachable',
  'rate-limited',
  'incomplete',
  'checksum',
  'invalid',
  'install',
  'busy',
  'unknown',
  'timeout',
  'unreadable',
  'failed'
])

function diagnostic(line) {
  try {
    const { at, level, operation, status, reason, manual, restart, version } = JSON.parse(line)
    if (!operations.has(operation)) return
    const record = { operation }
    if (typeof at === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(at)) record.at = at
    if (['error', 'warn', 'info', 'debug'].includes(level)) record.level = level
    if (['off', 'idle', 'checking', 'available', 'downloading', 'ready', 'notice', 'cached', 'failed'].includes(status))
      record.status = status
    if (reasons.has(reason)) record.reason = reason
    if (typeof manual === 'boolean') record.manual = manual
    if (typeof restart === 'boolean') record.restart = restart
    if (typeof version === 'string' && /^\d+\.\d+\.\d+$/.test(version)) record.version = version
    return JSON.stringify(record)
  } catch {
    // Ein abgebrochener Schreibvorgang entwertet nicht das übrige Protokoll.
    return undefined
  }
}

export function preserveEvidence(
  folder,
  profile,
  output = join(process.env.RUNNER_TEMP || tmpdir(), 'update-evidence')
) {
  mkdirSync(output, { recursive: true })
  writeFileSync(join(output, 'signals.json'), JSON.stringify(trace(folder), null, 2))
  for (const name of ['main.log', 'main.previous.log']) {
    const file = join(profile, 'logs', name)
    const stat = lstatSync(file, { throwIfNoEntry: false })
    if (!stat?.isFile() || stat.size > 2 * 1024 * 1024) continue
    const safe = readFileSync(file, 'utf8').split('\n').map(diagnostic).filter(Boolean)
    if (safe.length) writeFileSync(join(output, name), safe.join('\n') + '\n')
  }
}

export async function cleanup(action) {
  try {
    await action()
  } catch (error) {
    const code = error instanceof Error && 'code' in error && typeof error.code === 'string' ? error.code : ''
    const reason = ['ENOENT', 'EACCES', 'EBUSY', 'EPERM', 'ENOTEMPTY'].includes(code) ? code : 'Fehler'
    console.warn('Update-Probe, Aufräumen fehlgeschlagen:', reason)
  }
}
