/**
 * Zwei der drei Regeln für ein Register von Erteilungen (E136, app-rahmen/143), über echten Dateien: Es liegt nur im Profil,
 * und unlesbar heißt nichts erteilt. Der Kern prüft damit seine Register, eine Kern-Erweiterung ihres.
 */
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { GRANT_REGISTERS, type GrantRegisterName } from './registers'

export interface RegisterWorld {
  grant(profile: string): Promise<void>
  takesEffect(profile: string): Promise<boolean>
}

// Jeder Fall schreibt auf die Platte; unter Last dauert das mehrere Sekunden.
vi.setConfig({ testTimeout: 20_000 })

export function describeRegister(name: GrantRegisterName, worldOf: (project: AbsolutePath) => RegisterWorld): void {
  let root = ''
  const folder = (part: string) => {
    const path = join(root, part)
    mkdirSync(path, { recursive: true })
    return path
  }
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'grant-registers-'))
  })
  afterEach(() => rmSync(root, { recursive: true, force: true }))

  describe(name, () => {
    const { file } = GRANT_REGISTERS[name]

    it('liegt nur im Profil: Eine gleichnamige Datei im Projekt bleibt ohne Wirkung', async () => {
      const [profile, empty, project] = [folder('profil'), folder('leer'), folder('projekt')]
      const world = worldOf(absolutePath(project))
      await world.grant(profile)
      expect(existsSync(join(profile, file))).toBe(true)
      for (const place of ['', '.minimap', '.scratch']) {
        const copy = join(project, place, file)
        mkdirSync(dirname(copy), { recursive: true })
        copyFileSync(join(profile, file), copy)
      }
      expect(await world.takesEffect(empty)).toBe(false)
      expect(await world.takesEffect(profile)).toBe(true)
    })

    it.each<[string, (path: string) => void]>([
      ['kein JSON', (path) => writeFileSync(path, '{')],
      ['leer', (path) => writeFileSync(path, '')],
      [
        'JSON in falscher Form',
        (path) =>
          writeFileSync(path, JSON.stringify({ version: 1, format: 1, projects: 3, entries: 3, jobs: 3, grants: 3 }))
      ],
      ['neuere Fassung', (path) => writeFileSync(path, JSON.stringify({ version: 99 }))],
      ['nicht lesbar', (path) => (rmSync(path), mkdirSync(path))]
    ])('unlesbar heißt nichts erteilt: %s', async (_damage, damage) => {
      const profile = folder('profil')
      const world = worldOf(absolutePath(folder('projekt')))
      await world.grant(profile)
      damage(join(profile, file))
      expect(await world.takesEffect(profile)).toBe(false)
    })
  })
}
