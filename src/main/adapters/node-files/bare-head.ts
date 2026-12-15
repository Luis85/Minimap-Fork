import { fileURLToPath } from 'node:url'
import { isAbsolute, join, normalize } from 'node:path'
import { lstat, open, readFile, realpath, unlink } from 'node:fs/promises'
import { isSafeRefName } from '../../../shared/git/ref-name'

async function localBare(url: string) {
  const folder = url.startsWith('file://') ? fileURLToPath(url) : url
  if (!isAbsolute(folder) || /^[\\/]{2}/.test(folder)) return
  const root = await realpath(folder)
  if (normalize(folder) !== root) return
  const config = join(root, 'config')
  if (!(await lstat(config)).isFile() || !/^\s*bare\s*=\s*true\s*$/im.test(await readFile(config, 'utf8'))) return
  for (const name of ['objects', 'refs']) {
    if (!(await lstat(join(root, name))).isDirectory()) return
  }
  const info = await lstat(root, { bigint: true })
  if (info.ino) return { root, id: info.dev + '/' + info.ino }
}

async function hold(path: string) {
  const handle = await open(path, 'wx', 0o600)
  const owner = await handle.stat({ bigint: true })
  return async () => {
    try {
      const now = await lstat(path, { bigint: true })
      if (owner.ino && owner.ino === now.ino && owner.dev === now.dev) await unlink(path)
    } finally {
      await handle.close()
    }
  }
}

/** Nur für lokale, eigenständige Bare-Repositories mit dem üblichen Dateispeicher.
 * Git benötigt dieselbe Sperre, um HEAD umzuhängen. */
export async function bareHead(url: string, lock: boolean) {
  let release = async () => {}
  try {
    const bare = await localBare(url)
    if (!bare) return
    const path = join(bare.root, 'HEAD')
    if (lock) release = await hold(path + '.lock')
    const info = await lstat(path)
    if (info.isFile() && info.size < 4096) {
      const branch = /^ref: refs\/heads\/([^\r\n]+)\r?\n?$/.exec(await readFile(path, 'utf8'))?.[1]
      if (branch && isSafeRefName(branch)) return { branch, id: bare.id, release }
    }
  } catch {
    /* Kein verlässlicher Schutz für diesen Endpunkt. */
  }
  await release()
}
