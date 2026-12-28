/** Übersetzt den v7-Updater in den Port. Nur ein geprüfter und vollständig geladener Stand darf zur Installation. */
import { fromHtml } from '../../azure-devops/markdown-text'
import type { AppUpdater } from 'electron-updater'
import * as v from 'valibot'
import type { UpdateReason, UpdateRelease } from '../../../shared/updates/types'
import { isReleaseVersion } from '../../../shared/releases/version'
import { compareVersions } from '../../../shared/util/semver'
import type { Updater } from '../../ports/updater'
import { updateFailure } from './errors'

interface Client extends Pick<AppUpdater, 'crossOriginHeaders'> {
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
  current: string
  mode: UpdateRelease['mode']
  load(): Promise<Client>
  windowsProcesses: Updater['windowsProcesses']
}

const info = v.object({
  version: v.string(),
  releaseDate: v.union([v.string(), v.date()]),
  releaseNotes: v.nullish(v.string())
})

/** Der Atom-Feed von GitHub liefert HTML, ein Manifest kann bereits Markdown enthalten. */
function releaseText(text: string) {
  return /^\s*<(?:p|div|ul|ol|h[1-6]|pre|blockquote|table|details|a|strong)\b/i.test(text) ? fromHtml(text) : text
}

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
      notes: releaseText(releaseNotes ?? ''),
      url: 'https://github.com/MichaelKayos/Minimap/releases/tag/v' + version
    }
  }
}

export function updateClient({ current, mode, load, windowsProcesses }: Options): Updater {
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
      if (!ready || !client?.installAsync) return { reason: 'install' }
      busy = true
      try {
        if (!restart) {
          const running = await windowsProcesses()
          if (!running) return { reason: 'unknown' }
          if (running.length) return { reason: 'busy' }
        }
        if (cancelled()) return { reason: 'unknown' }
        errorReason = undefined
        ready = false
        // installAsync übergibt das Paket. Nur die App selbst löst das Beenden aus.
        if (!(await client.installAsync(true, restart))) return { reason: errorReason ?? 'install' }
        return { value: true }
      } catch (error) {
        return { reason: updateFailure(error, 'install') }
      } finally {
        busy = false
      }
    }
  }
}
