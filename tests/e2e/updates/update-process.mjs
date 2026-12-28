import { readFileSync } from 'node:fs'

// Ein Zombie hält die Profilsperre nicht mehr, reagiert aber noch auf kill(pid, 0).
export function alive(pid) {
  try {
    if (process.platform === 'linux') {
      return !/^State:\s+Z/m.test(readFileSync('/proc/' + pid + '/status', 'utf8'))
    }
    process.kill(pid, 0)
    return true
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error.code === 'ESRCH' || error.code === 'ENOENT')) return false
    throw error
  }
}
