/** Der Schutz gilt beim Auflisten und erneut, sobald ein Gerät eine der ausgegebenen Kennungen benutzt. */
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { expect, it, vi } from 'vitest'
import { createDataFolder } from '@src/main/data-folder'
import { phoneNames, projectIds, sessionIds } from '@src/main/device-sessions/phone-ids'
import { remoteSessions, type RemoteTarget } from '@src/main/device-sessions/visible-sessions'
import { absolutePath } from '@src/shared/brands'
import type { Session } from '@src/shared/session'
import { sid } from '@tests/fakes/session-id'
import { deferred } from '@tests/support/deferred'
import { nativeComputer } from './native-computer'

const project = (path: string) => ({ path: absolutePath(path), name: path.split('/').at(-1)! })
const target = (id: string, cwd: string, changes: Partial<Session> = {}): RemoteTarget => ({
  environment: project('/root'),
  open: true,
  session: { id: sid(id), cwd, status: 'running', lastActivity: 1, archived: false, ...changes }
})

function setup() {
  const { sessions, sources, a, b, other } = nativeComputer()
  const links = new Map<string, string>()
  const dataFolder = createDataFolder({
    credentialFiles: () => CREDENTIAL_FILES,
    personalFiles: [],
    places: {
      isCheckout: async () => false,
      holds: async () => false,
      checkoutHolds: async () => false,
      async linksIn(folder) {
        const prefix = folder + '/'
        return [...links.keys()]
          .filter((path) => path.startsWith(prefix))
          .map((path) => path.slice(prefix.length))
          .filter((name) => !name.includes('/'))
      },
      async placeOf(path, options) {
        if (path === '/unknown') return
        return { path: options?.follow === false ? path : (links.get(path) ?? path), missing: 0, ids: [undefined] }
      }
    },
    platform: 'posix',
    folder: '/root/profile',
    sandboxes: '/root/profile/sandboxes'
  })
  const pages = [
    { page: a, environment: project('/root') },
    { page: b, environment: project('/root/profile/extensions/private') },
    { page: other, environment: project('/root/profile/sandboxes/demo') }
  ]
  sources.registry = { environmentPages: () => pages }
  const remote = remoteSessions(sessions, { ...sources, dataFolder }, () => false)
  const projects = projectIds(remote, () => true, phoneNames('schluessel'))
  return { remote, projects, sources, links, pages }
}

it('prüft Projekt, Arbeitsordner und Worktree der offenen und geschlossenen Sessions, auch über Verweise', async () => {
  const { remote, sources, links } = setup()
  links.set('/root/link', '/root/profile/whiteboards')
  const rows = [
    target('normal', '/root'),
    target('link', '/root/link'),
    target('worktree', '/root', { worktree: '/root/profile/hidden' }),
    target('unknown', '/unknown'),
    target('board', '/root/profile/whiteboards')
  ]
  const read = vi.fn(async (path: string) => ({
    revision: 1,
    sessions: path === '/root' ? rows.map((row) => row.session) : [target('sandbox', path).session]
  }))
  sources.list.environmentList = read
  sources.list.runningElsewhere = async () => [
    { project: absolutePath('/closed'), session: target('visible', '/closed').session },
    { project: absolutePath('/closed'), session: target('hidden', '/root/profile').session },
    { project: absolutePath('/root/profile'), session: target('private', '/outside').session }
  ]
  const result = await remote.collect()
  expect([...result.values()].map(({ session }) => session.id).sort()).toEqual(['normal', 'sandbox', 'visible'])
  expect(read).not.toHaveBeenCalledWith('/root/profile/extensions/private')
})

it('erkennt einen umgelenkten Verweis auch nach Ausgabe der Gerätekennungen', async () => {
  const { projects, remote, links } = setup()
  const ids = sessionIds(phoneNames('schluessel'))
  const id = ids.idOf(target('chat', '/root/sub', { kind: 'native' }))
  const shown = await projects.visible()
  expect(shown.map((row) => row.name).sort()).toEqual(['demo', 'root'])
  const root = shown.find((row) => row.name === 'root')!
  expect(await projects.checked(root.id)).toEqual(project('/root'))
  expect(await ids.checked(id, remote.allowed)).toBeDefined()
  links.set('/root/sub', '/root/profile')
  expect(await ids.checked(id, remote.allowed)).toBeUndefined()
  links.set('/root', '/root/profile')
  expect(await projects.checked(root.id)).toBeUndefined()
  expect(await projects.visible()).toEqual(shown.filter((row) => row.id !== root.id))
})

it('liest denselben Verlauf weder aus einem anderen noch aus einem nachträglich gesperrten Projekt', async () => {
  const { remote, sources } = setup()
  const before = { ...target('old', '/closed'), environment: project('/closed'), open: false }
  sources.list.runningElsewhere = async () => [{ project: absolutePath('/other'), session: before.session }]
  expect(await remote.latest(before)).toBeUndefined()
  sources.list.runningElsewhere = async () => [
    { project: before.environment.path, session: { ...before.session, cwd: '/root/profile' } }
  ]
  expect(await remote.latest(before)).toBeUndefined()
})

it('gibt nach einer wartenden Prüfung kein neues Ziel unter derselben Kennung zurück', async () => {
  const ids = sessionIds(phoneNames('schluessel'))
  const id = ids.idOf(target('a', '/root'))
  const check = deferred<boolean>()
  const pending = ids.checked(id, () => check.promise)
  expect(ids.idOf(target('a', '/root/profile'))).toBe(id)
  check.resolve(true)
  expect(await pending).toBeUndefined()
})
