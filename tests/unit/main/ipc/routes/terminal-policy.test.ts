import { expect, it } from 'vitest'
import { createProviderPolicy } from '@src/main/providers'
import { aid, sid } from '@tests/fakes/session-id'
import { fakePage } from '@tests/fakes/page'
import { world, ENVIRONMENT } from './terminal-route-harness'

const session = sid('job')
const owner = fakePage(7)
function policy(value: Record<string, unknown>) {
  return createProviderPolicy({ inspect: () => ({ kind: 'read', value }) }, 'posix', 'test')
}
it('prüft beim eigenen Anhängen den bestätigten Startordner und das gewählte Modell', async () => {
  const app = world(policy({ [ENVIRONMENT]: { trusted: true, models: ['sonnet'] } }).attach)
  await app.start(owner, ENVIRONMENT, 'sonnet').finish(session, 'kurz')
  expect(await app.attach(session, owner)).toEqual({ ok: true, attached: true })
  expect(app.sessions.attachCwd).not.toHaveBeenCalled()
  app.ptys.last().exit()
})
it.each(['/umgebung/privat/a', undefined])(
  'sperrt einen fremden Job in %s bei eingeschränktem Unterordner',
  async (cwd) => {
    const app = world(policy({ '/umgebung/privat': { trusted: false } }).attach)
    app.sessions.attachCwd.mockResolvedValue(cwd)
    app.sessions.listedNow.mockResolvedValue({ attachId: aid('kurz') })
    expect(await app.attach(session, owner)).toMatchObject({ ok: false, failure: { kind: 'invalid-input' } })
    expect(app.ptys.spawned).toHaveLength(0)
  }
)
it('gibt einem fremden Job kein erfundenes Modell', async () => {
  const app = world(policy({ [ENVIRONMENT]: { trusted: true, models: ['sonnet'] } }).attach)
  app.sessions.listedNow.mockResolvedValue({ attachId: aid('kurz') })
  expect(await app.attach(session, owner)).toMatchObject({ ok: false, failure: { kind: 'invalid-input' } })
  expect(app.ptys.spawned).toHaveLength(0)
})
