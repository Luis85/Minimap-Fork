/** Zu welcher Umgebung ein Ordner gehört (agent-driven-interactions/02, agenten-zugriff/25): `environmentOfRun`. */
import { describe, expect, it } from 'vitest'
import { environmentOfRun, placesOf } from '@src/main/agent-api'
import { absolutePath } from '@src/shared/brands'

const A = absolutePath('/a')
const places = (environments: string[], roots: Record<string, string[]> = {}) => ({
  environments: environments.map(absolutePath),
  rootsOf: (environment: string) => roots[environment] ?? []
})

describe('environmentOfRun', () => {
  it('nimmt die Umgebung mit dem nächsten Ordner; außerhalb jeder keine', () => {
    const known = places(['/a', '/a/innen'])
    expect(environmentOfRun('/a/innen/x', known, 'posix')).toBe('/a/innen')
    expect(environmentOfRun('/a/x', known, 'posix')).toBe('/a')
    expect(environmentOfRun('/ab', known, 'posix')).toBeUndefined()
  })

  it('ein Worktree gehört zu seiner Umgebung, auch neben ihr und tiefer als eine andere', () => {
    const known = places(['/a', '/w'], { '/a': ['/neben', '/w/a-baum'] })
    expect(environmentOfRun('/neben/src', known, 'posix')).toBe('/a')
    expect(environmentOfRun('/w/a-baum', known, 'posix')).toBe('/a')
    expect(environmentOfRun('/w/b', known, 'posix')).toBe('/w')
  })

  it('ein Worktree, der selbst offen ist, gehört zu sich, gleich in welcher Folge', () => {
    const roots = { '/a': ['/a/baum'] }
    expect(environmentOfRun('/a/baum/x', places(['/a', '/a/baum'], roots), 'posix')).toBe('/a/baum')
    expect(environmentOfRun('/a/baum/x', places(['/a/baum', '/a'], roots), 'posix')).toBe('/a/baum')
  })

  it('eine andere Schreibung desselben Ordners zählt; der Pfad bleibt, wie die App ihn kennt', () => {
    expect(environmentOfRun('c:/projekte/app/src', places(['C:\\Projekte\\App']), 'win32')).toBe('C:\\Projekte\\App')
  })

  it('placesOf nennt offene Fenster vor den zuletzt geöffneten Ordnern', () => {
    const known = placesOf({
      registry: { environmentPages: () => [{ environment: { path: A } }] },
      opener: { recentEnvironments: () => [{ path: absolutePath('/b') }] },
      worktrees: { rootsOf: (path) => [path + '-baum'] }
    })
    expect(known.environments).toEqual(['/a', '/b'])
    expect(environmentOfRun('/b-baum', known, 'posix')).toBe('/b')
  })
})
