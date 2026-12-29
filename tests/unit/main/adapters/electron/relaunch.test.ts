/** Neu starten mit oder ohne Erweiterungen (erweiterungen/12, Q23): dieselben Argumente, der Schalter je nach Wahl. */
import { describe, expect, it, vi } from 'vitest'

const { relaunch, once, spawn, readlink } = vi.hoisted(() => ({
  relaunch: vi.fn(),
  once: vi.fn((_event: string, _listener: () => void) => {}),
  spawn: vi.fn((_shell: string, _args: string[], _options: { env: NodeJS.ProcessEnv }) => ({
    once: vi.fn(),
    unref: vi.fn()
  })),
  readlink: vi.fn()
}))
vi.mock('node:child_process', async (original) => ({
  ...(await original<typeof import('node:child_process')>()),
  spawn
}))
vi.mock('node:fs', async (original) => ({
  ...(await original<typeof import('node:fs')>()),
  readlinkSync: readlink
}))
vi.mock('@src/main/adapters/electron/app-shell', () => ({ electronAppShell: { info: () => ({ logs: '/tmp' }) } }))
vi.mock('electron', () => ({ app: { relaunch, once } }))

import { relaunchApp, relaunchArgs, scheduleAppImageRestart } from '@src/main/adapters/electron/relaunch'

describe('Neustart mit oder ohne Erweiterungen (erweiterungen/12)', () => {
  it('setzt --safe-mode für den abgesicherten Start und nimmt ihn für den normalen weg', () => {
    expect(relaunchArgs(['/app/minimap', '--inspect'], true)).toEqual(['--inspect', '--safe-mode'])
    expect(relaunchArgs(['/app/minimap', '--safe-mode', '--inspect'], false)).toEqual(['--inspect'])
    expect(relaunchArgs(['/app/minimap', '--safe-mode'], true)).toEqual(['--safe-mode'])
  })

  it('merkt den Start bei Electron vor', () => {
    relaunchApp(true, 'win32')
    expect(relaunch).toHaveBeenCalledWith({ args: expect.arrayContaining(['--safe-mode']) })
  })
})

it.each([
  ['/alt.AppImage', String(process.ppid)],
  ['/alt.AppImage (deleted)', String(process.ppid)],
  ['/andere.AppImage', '']
])('entfernt alte AppRun-Pfade und wartet nur auf die eigene entpackende Laufzeit (%s)', (parent, pid) => {
  const mount = '/tmp/alte App'
  vi.stubEnv('APPIMAGE_EXTRACT_AND_RUN', '1')
  vi.stubEnv('APPIMAGE', '/alt.AppImage')
  vi.stubEnv('APPDIR', mount)
  vi.stubEnv('PATH', `${mount}:${mount}/usr/sbin:/bin:${mount}2/bin`)
  vi.stubEnv('XDG_DATA_DIRS', `${mount}/usr/share/:/usr/share/:/usr/share/`)
  vi.stubEnv('LD_LIBRARY_PATH', `/lib:${mount}/usr/lib`)
  vi.stubEnv('GSETTINGS_SCHEMA_DIR', `${mount}/usr/share/glib-2.0/schemas`)
  readlink.mockReturnValue(parent)
  try {
    scheduleAppImageRestart('/neu.AppImage', [])
    once.mock.lastCall?.[1]()
    const call = spawn.mock.lastCall
    if (!call) throw new Error('Kein Helfer gestartet')
    expect(call[1][5]).toBe(pid)
    expect(call[1][8]).toBe('/neu.AppImage')
    const { env } = call[2]
    expect(env).toMatchObject({
      APPIMAGE_EXTRACT_AND_RUN: '1',
      PATH: `/bin:${mount}2/bin`,
      XDG_DATA_DIRS: '/usr/share/',
      LD_LIBRARY_PATH: '/lib'
    })
    expect(env).not.toHaveProperty('GSETTINGS_SCHEMA_DIR')
    expect(env).not.toHaveProperty('APPDIR')
    expect(process.env['APPDIR']).toBe(mount)
  } finally {
    vi.unstubAllEnvs()
  }
})

it.each([
  { parent: '/alt.AppImage (deleted)', flag: false, extract: true },
  { parent: '/bin/bash', flag: true, extract: true },
  { parent: '/bin/bash', flag: false, extract: false }
])(
  'behält den Entpackmodus auch nach Verbrauch des Schalters bei (Elternprozess $parent, Schalter $flag)',
  ({ parent, flag, extract }) => {
    const argv = process.argv
    const option = '--appimage-extract-and-run'
    vi.stubEnv('APPIMAGE_EXTRACT_AND_RUN', undefined)
    vi.stubEnv('APPIMAGE', '/alt.AppImage')
    readlink.mockReturnValue(parent)
    try {
      process.argv = ['/app/minimap', ...(flag ? [option] : [])]
      // Ein erfolgreicher Paketwechsel startet ohne die alten Anwendungsargumente.
      scheduleAppImageRestart('/neu.AppImage')
      once.mock.lastCall?.[1]()
      const call = spawn.mock.lastCall
      if (!call) throw new Error('Kein Helfer gestartet')
      expect(call[1][5]).toBe(parent.startsWith('/alt.') ? String(process.ppid) : '')
      expect(call[2].env['APPIMAGE_EXTRACT_AND_RUN']).toBe(extract ? '1' : undefined)
      expect(call[1].slice(8)).toEqual(['/neu.AppImage'])
    } finally {
      process.argv = argv
      vi.unstubAllEnvs()
    }
  }
)
