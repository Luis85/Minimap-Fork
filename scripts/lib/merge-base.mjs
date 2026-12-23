// Die Basis, gegen die `quality:change` und `check:push` eine Änderung messen.
import { spawnSync } from 'node:child_process'

/**
 * Merge-Basis der Änderung zu main: die jüngere von `main` und `origin/main`. Ein lokales `main`, das seit Tagen nicht
 * nachgezogen ist, hätte sonst die Änderungen anderer mitgeprüft und deren Befunde dieser Änderung zugeschrieben. Fehlen
 * beide, endet das Skript mit Exit 2.
 */
export function mergeBase() {
  const bases = ['main', 'origin/main']
    .map((ref) => spawnSync('git', ['merge-base', 'HEAD', ref], { encoding: 'utf8' }))
    .filter((result) => result.status === 0 && result.stdout.trim())
    .map((result) => result.stdout.trim())
  if (!bases.length) {
    console.error('Keine Merge-Basis zu main gefunden (weder main noch origin/main).')
    process.exit(2)
  }
  const isAncestor = (older, newer) => spawnSync('git', ['merge-base', '--is-ancestor', older, newer]).status === 0
  return bases.reduce((newest, base) => (isAncestor(newest, base) ? base : newest))
}
