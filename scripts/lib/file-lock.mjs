// Eine Sperre über Prozesse hinweg, als Datei: Wer sie anlegen kann (`wx`), hält sie. Die E2E-Teile von
// `npm run test:e2e:parallel` teilen sich so die Zwischenablage des Systems (tests/e2e/support/clipboard.mjs).
import { randomUUID } from 'node:crypto'
import { readFileSync, readdirSync, readlinkSync } from 'node:fs'
import { open, readFile, rename, rm } from 'node:fs/promises'

/**
 * Ob von einem Prozess nur noch der Eintrag da ist, weil sein Elternprozess ihn nicht abgeholt hat. Das sagt nur Linux
 * unter `/proc`, und nur, wenn die Nummern dort die eigenen sind. Es zählt jeder Thread: Der erste kann enden, während
 * andere weiterlaufen.
 * @param {number} pid
 */
function isZombie(pid) {
  try {
    if (readlinkSync('/proc/self') !== String(process.pid)) return false
    const threads = readdirSync(`/proc/${pid}/task`)
    // Der Name davor steht in Klammern und kann selbst welche enthalten.
    const ended = (/** @type {string} */ thread) => {
      const stat = readFileSync(`/proc/${pid}/task/${thread}/stat`, 'utf8')
      return /^\) [ZX] /.test(stat.slice(stat.lastIndexOf(')')))
    }
    return threads.length > 0 && threads.every(ended)
  } catch {
    return false
  }
}

/**
 * Ob der Prozess `pid` noch läuft. `EPERM`: Er läuft, gehört aber einem anderen Nutzer.
 * @param {number} pid
 */
export function processAlive(pid) {
  try {
    process.kill(pid, 0)
    return !isZombie(pid)
  } catch (error) {
    return /** @type {NodeJS.ErrnoException} */ (error).code === 'EPERM' && !isZombie(pid)
  }
}

/**
 * Der Inhalt einer Sperrdatei, oder `undefined`, wenn es sie nicht gibt oder sie unlesbar ist.
 * @param {string} path
 * @returns {Promise<{ pid: number, token: string, at: number } | undefined>}
 */
async function holderOf(path) {
  const text = await readFile(path, 'utf8').catch(() => undefined)
  if (text === undefined) return undefined
  try {
    const { pid, token, at } = JSON.parse(text)
    if (typeof pid === 'number' && typeof token === 'string' && typeof at === 'number') return { pid, token, at }
  } catch {
    // Halb geschrieben oder fremd: wie eine verwaiste Sperre.
  }
  return { pid: -1, token: '', at: 0 }
}

/**
 * Nimmt eine verwaiste Sperre weg: Ihr Prozess läuft nicht mehr, oder sie ist älter als `staleMs`.
 * Umbenennen gelingt nur einem; hat inzwischen ein anderer eine neue angelegt, kommt sie zurück.
 * @param {string} path
 * @param {{ token: string }} stale
 */
async function removeStale(path, stale) {
  const aside = `${path}.${randomUUID()}.alt`
  try {
    await rename(path, aside)
  } catch {
    return
  }
  const moved = await holderOf(aside)
  if (moved && moved.token !== stale.token) await rename(aside, path).catch(() => undefined)
  else await rm(aside, { force: true })
}

/**
 * Wartet, bis die Sperre `path` frei ist, und hält sie dann. Gibt das Freigeben zurück; es löscht
 * die Datei nur, solange sie noch die eigene ist.
 * @param {string} path
 * @param {{ timeoutMs?: number, pollMs?: number, staleMs?: number, isAlive?: (pid: number) => boolean, now?: () => number }} [options]
 * @returns {Promise<() => Promise<void>>}
 */
export async function acquireLock(
  path,
  { timeoutMs = 300_000, pollMs = 100, staleMs = 600_000, isAlive = processAlive, now = Date.now } = {}
) {
  const token = randomUUID()
  const started = now()
  for (;;) {
    try {
      const file = await open(path, 'wx')
      try {
        await file.writeFile(JSON.stringify({ pid: process.pid, token, at: now() }))
      } finally {
        await file.close()
      }
      return async () => {
        if ((await holderOf(path))?.token === token) await rm(path, { force: true })
      }
    } catch (error) {
      if (/** @type {NodeJS.ErrnoException} */ (error).code !== 'EEXIST') throw error
    }
    const holder = await holderOf(path)
    if (holder && (!isAlive(holder.pid) || now() - holder.at > staleMs)) {
      await removeStale(path, holder)
      continue
    }
    if (now() - started > timeoutMs) throw new Error(`Die Sperre ${path} wurde in ${timeoutMs} ms nicht frei.`)
    await new Promise((done) => setTimeout(done, pollMs))
  }
}
