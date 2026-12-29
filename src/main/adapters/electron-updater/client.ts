/** Übersetzt den v7-Updater in den Port. Nur ein geprüfter und vollständig geladener Stand darf zur Installation. */
import type { AppUpdater } from 'electron-updater'
import * as v from 'valibot'
import type { UpdateReason, UpdateRelease } from '../../../shared/updates/types'
import { isReleaseVersion } from '../../../shared/releases/version'
import { compareVersions } from '../../../shared/util/semver'
import type { Updater } from '../../ports/updater'
import { updateFailure } from './errors'

interface Client extends Pick<AppUpdater, 'crossOriginHeaders' | 'requestHeaders'> {
  autoDownload: boolean
  autoRunAppAfterInstall: boolean
  autoInstallEvent: 'manual' | 'onQuit' | 'onNextLaunch'
  allowDowngrade: boolean
  allowPrerelease: boolean
  checkForUpdates(): Promise<{ isUpdateAvailable: boolean; updateInfo: unknown } | null>
  downloadUpdate(): Promise<{ updateFile: string }>
  installAsync?(silent: boolean, restart: boolean): Promise<boolean>
  on(event: 'error', handler: (error: Error) => void): void
}

interface Options {
  restartImage?: () => void
  expected?: { remember(version: string): void; clear(): void }
  current: string
  mode: UpdateRelease['mode']
  load(): Promise<Client>
  windowsProcesses(options?: { closing: true; timeout: number }): ReturnType<Updater['windowsProcesses']>
}

const info = v.object({
  version: v.string(),
  releaseDate: v.union([v.string(), v.date()]),
  releaseNotes: v.nullish(v.string())
})

function releaseOf(data: unknown, current: string, mode: UpdateRelease['mode'], prerelease: boolean) {
  const result = v.safeParse(info, data)
  if (!result.success || !isReleaseVersion(result.output.version)) return { reason: 'invalid' } as const
  const { version, releaseDate, releaseNotes } = result.output
  if (compareVersions(version, current) <= 0 || (!prerelease && version.includes('-'))) return { value: null }
  return {
    value: {
      version,
      mode,
      date: typeof releaseDate === 'string' ? releaseDate : releaseDate.toISOString(),
      notes: releaseNotes ?? '',
      url: 'https://github.com/MichaelKayos/Minimap/releases/tag/v' + version
    }
  }
}

// Nach dem Abbau der Terminals muss auch die letzte eigene Konsole verschwinden.
// Beide Messungen zusammen bleiben innerhalb der bisherigen 15 Sekunden.
async function atQuit(measure: Options['windowsProcesses'], cancelled: () => boolean) {
  const deadline = performance.now() + 15_000
  const active = await measure({ closing: true, timeout: 15_000 })
  if (active?.length !== 1 || active[0]?.toLowerCase() !== 'openconsole.exe' || cancelled()) return active
  await new Promise<void>((done) => setTimeout(done, 250))
  const remaining = Math.floor(deadline - performance.now())
  if (remaining <= 0 || cancelled()) return undefined
  return measure({ closing: true, timeout: remaining })
}

export function updateClient({ current, mode, load, windowsProcesses, expected, restartImage }: Options): Updater {
  let client: Client | undefined
  let available: UpdateRelease | undefined
  let ready = false
  let errorReason: UpdateReason | undefined
  let busy = false

  const configure = async () => {
    const next = await load()
    next.autoInstallEvent = 'manual'
    // GitHub leitet Downloads weiter. v7 verlangt eine ausdrückliche Auswahl der eigenen Kopfzeilen.
    next.crossOriginHeaders = () => []
    // Auch beim Ursprung keine dauerhafte Kennung aus dem Benutzerprofil mitsenden.
    next.requestHeaders = { 'x-user-staging-id': '00000000-0000-0000-0000-000000000000' }
    next.autoRunAppAfterInstall = false
    next.autoDownload = false
    next.allowDowngrade = false
    // installAsync meldet etwa eine geänderte Datei als Ereignis und liefert false zurück.
    next.on('error', (error) => {
      errorReason = updateFailure(error, 'install')
    })
    return next
  }

  return {
    windowsProcesses,
    async check(prerelease) {
      if (busy) return { reason: 'busy' }
      busy = true
      available = undefined
      ready = false
      try {
        client ??= await configure()
        client.allowPrerelease = prerelease
        const update = await client.checkForUpdates()
        if (!update) return { reason: 'unreachable' }
        if (!update.isUpdateAvailable) return { value: null }
        const result = releaseOf(update.updateInfo, current, mode, prerelease)
        if ('value' in result) available = result.value ?? undefined
        return result
      } catch (error) {
        return { reason: updateFailure(error, 'unreachable') }
      } finally {
        busy = false
      }
    },
    async download(version) {
      if (busy) return { reason: 'busy' }
      if (!client || mode !== 'download' || available?.version !== version) return { reason: 'invalid' }
      busy = true
      ready = false
      try {
        // v7 prüft auch den Cache und entfernt fehlerhafte Dateien vor der Rückgabe.
        const result = await client.downloadUpdate()
        if (!result.updateFile) return { reason: 'incomplete' }
        ready = true
        return { value: true }
      } catch (error) {
        return { reason: updateFailure(error, 'incomplete') }
      } finally {
        busy = false
      }
    },
    async install(restart, cancelled) {
      if (busy) return { reason: 'busy' }
      if (!ready || !available || !client?.installAsync) return { reason: 'install' }
      busy = true
      try {
        if (!restart) {
          const running = await atQuit(windowsProcesses, cancelled)
          if (!running) return { reason: 'unknown' }
          if (running.length) return { reason: 'busy' }
        }
        if (cancelled()) return { reason: 'unknown' }
        errorReason = undefined
        ready = false
        // installAsync übergibt das Paket. Nur die App selbst löst das Beenden aus.
        expected?.remember(available.version)
        // v7 startet das AppImage sonst sofort, während dieses Profil noch gesperrt ist.
        if (!(await client.installAsync(true, restart && !restartImage))) {
          expected?.clear()
          return { reason: errorReason ?? 'install' }
        }
        if (restart) restartImage?.()
        return { value: true }
      } catch (error) {
        expected?.clear()
        return { reason: updateFailure(error, 'install') }
      } finally {
        busy = false
      }
    }
  }
}
