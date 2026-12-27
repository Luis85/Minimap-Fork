// Zertifikat und Schlüssel von Remote Control kann nur das Konto des Nutzers lesen (agenten-zugriff/63, A26).
import { chmod, mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { identity } from '@src/main/adapters/remote-control/identity'
import { windowsAccess } from '@tests/support/windows-access'

let root: string
let folder: string
const mode = async (path: string) => (await stat(path)).mode & 0o777

/** Erzeugt ein Zertifikat und legt es ab, wie der Server beim ersten Start. */
async function kept() {
  const made = await identity(folder, ['127.0.0.1'])
  expect(await made?.keep?.()).toEqual({ ok: true })
  return join(folder, 'local.pem')
}

beforeEach(async () => {
  // Neben dem echten Ordner: Unter Windows zählt, was er vom Heimverzeichnis erbt.
  root = await mkdtemp(join(homedir(), '.minimap-remote-test-'))
  folder = join(root, 'remote')
})
afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

it.skipIf(process.platform === 'win32')('legt den Schlüssel mit 0600 im Ordner 0700 an', async () => {
  const file = await kept()
  expect([await mode(file), await mode(folder)]).toEqual([0o600, 0o700])
})

it.skipIf(process.platform === 'win32')('nimmt anderen den Zugriff auf Ordner und Schlüssel von früher', async () => {
  const file = await kept()
  await chmod(folder, 0o755)
  await chmod(file, 0o644)
  expect((await identity(folder, ['127.0.0.1']))?.replaces).toBeUndefined()
  expect([await mode(file), await mode(folder)]).toEqual([0o600, 0o700])
  // Ein hinterlegter Schlüssel ist mit dem Ordner zu; seine eigenen Rechte bleiben die des Nutzers.
  await chmod(folder, 0o755)
  await writeFile(join(folder, 'cert.pem'), '')
  await identity(folder, ['127.0.0.1'])
  expect(await mode(folder)).toBe(0o700)
})

it.runIf(process.platform === 'win32')('Ordner und Schlüssel ohne Eintrag für „Jeder“ und „Benutzer“', async () => {
  await mkdir(folder)
  const file = await kept()
  for (const path of [folder, file]) {
    const { rows, open } = await windowsAccess(path)
    expect(rows, path).not.toEqual([])
    expect(open, path).toEqual([])
  }
})
