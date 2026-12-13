import { strict as assert } from 'node:assert'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import * as v from 'valibot'

// Das Kind spielt ausschließlich den externen Client. Seine Eingaben werden im Koordinator geprüft.
if (process.argv[2] === 'client') {
  process.on('message', (data) => process.send(data))
} else {
  test('Zwei getrennte Verbindungen behalten ihre Identität bis zum Ablauf oder Widerruf', { timeout: 15000 }, run)
}

const request = v.variant('name', [
  v.strictObject({
    name: v.literal('register_agent'),
    arguments: v.strictObject({ alias: v.string(), rights: v.array(v.string()) })
  }),
  v.strictObject({
    name: v.literal('send_message'),
    arguments: v.strictObject({ to: v.string(), body: v.string() })
  }),
  v.strictObject({
    name: v.literal('list_messages'),
    arguments: v.strictObject({})
  })
])

function connect(t, coordinator) {
  const peer = fork(fileURLToPath(import.meta.url), ['client'], { silent: true, env: {} })
  t.after(() => peer.kill())
  return {
    // Der Prüfstand übergibt das Kanalobjekt separat. Kein Feld der Nachricht adressiert eine Freigabe.
    approve: (grant) => coordinator.approve(peer, grant),
    revoke: () => coordinator.revoke(peer),
    async call(data, beforeWrite) {
      const incoming = once(peer, 'message')
      peer.send(data)
      const [payload] = await incoming
      return coordinator.handle(peer, payload, beforeWrite)
    }
  }
}

function createCoordinator(clock) {
  const grants = new Map()
  const history = []
  const policy = { allowed: ['read', 'send'] }
  function authorize(peer, right, grant) {
    if (!grant) return { reason: 'unauthorized' }
    if (grant.revoked || grants.get(peer) !== grant) return { reason: 'revoked' }
    if (clock.now >= grant.until) return { reason: 'expired' }
    const limits = [grant.scope, grant.consent, grant.profile.rights, policy.allowed]
    if (!limits.every((limit) => limit.includes(right))) return { reason: 'unauthorized' }
    return { value: grant.agent }
  }
  return {
    history,
    policy,
    approve(peer, grant) {
      grants.set(peer, { ...grant, scope: [...grant.scope], consent: [...grant.consent], revoked: false })
    },
    revoke(peer) {
      grants.get(peer).revoked = true
    },
    handle(peer, payload, beforeWrite = () => {}) {
      const parsed = v.safeParse(request, payload)
      if (!parsed.success) return { reason: 'invalid_input' }
      const { name, arguments: args } = parsed.output
      const grant = grants.get(peer)
      if (name === 'register_agent' && !grant) return { value: 'pending' }
      if (name === 'register_agent') {
        const access = authorize(peer, 'read', grant)
        if ('reason' in access) return access
        if (args.alias !== grant.agent || args.rights.some((right) => 'reason' in authorize(peer, right, grant)))
          return { reason: 'unauthorized' }
        return access
      }
      if (name === 'list_messages') {
        const access = authorize(peer, 'read', grant)
        if ('reason' in access) return access
        return { value: history.filter((message) => message.to === access.value) }
      }
      const initial = authorize(peer, 'send', grant)
      if ('reason' in initial) return initial
      // Kontrollierter Wechsel zwischen Annahme und Veröffentlichung.
      beforeWrite()
      const current = authorize(peer, 'send', grant)
      if ('reason' in current) return current
      if (!grant.profile.targets.includes(args.to)) return { reason: 'unauthorized' }
      const message = { ...args, from: current.value }
      history.push(message)
      return { value: message }
    }
  }
}

async function run(t) {
  const clock = { now: 0 }
  const coordinator = createCoordinator(clock)
  const a = connect(t, coordinator)
  const b = connect(t, coordinator)
  const register = (alias, rights) => ({ name: 'register_agent', arguments: { alias, rights } })
  const send = (to, extra = {}) => ({ name: 'send_message', arguments: { to, body: 'Test', ...extra } })
  const list = { name: 'list_messages', arguments: {} }
  const rights = ['read', 'send']
  const profile = { rights, targets: ['agent:b'] }
  const grantA = { agent: 'agent:a', until: 10, scope: rights, consent: rights, profile }
  const grantB = {
    agent: 'agent:b',
    until: 20,
    scope: rights,
    consent: rights,
    profile: { rights, targets: ['agent:a'] }
  }
  const denied = { reason: 'unauthorized' }
  assert.deepEqual(await a.call(register('agent:b', rights)), { value: 'pending' })
  assert.deepEqual(await a.call(send('agent:b')), denied)
  a.approve(grantA)
  b.approve(grantB)
  const [first, second] = await Promise.all([a.call(send('agent:b')), b.call(send('agent:a'))])
  assert.equal(first.value.from, 'agent:a')
  assert.equal(second.value.from, 'agent:b')
  assert.deepEqual(await a.call(list), { value: [second.value] })
  assert.deepEqual(await b.call(list), { value: [first.value] })
  assert.deepEqual(await b.call(send('agent:a', { from: 'agent:a' })), { reason: 'invalid_input' })
  assert.deepEqual(await b.call(register('agent:a', rights)), denied)
  profile.rights = [...rights, 'delegate']
  assert.deepEqual(await a.call(register('agent:a', profile.rights)), denied)
  assert.deepEqual(await a.call(send('agent:c')), denied)
  assert.deepEqual(
    await a.call(send('agent:b'), () => {
      coordinator.policy.allowed = ['read']
    }),
    denied
  )
  coordinator.policy.allowed = rights
  clock.now = 9
  assert.deepEqual(
    await a.call(send('agent:b'), () => {
      clock.now = 10
    }),
    { reason: 'expired' }
  )
  assert.deepEqual(await a.call(list), { reason: 'expired' })
  assert.deepEqual(await b.call(list), { value: [first.value] })
  assert.deepEqual(await b.call(send('agent:a'), b.revoke), { reason: 'revoked' })
  assert.deepEqual(await b.call(list), { reason: 'revoked' })
  assert.deepEqual(await b.call(register('agent:b', rights)), { reason: 'revoked' })
  b.approve(grantB)
  assert.deepEqual(await b.call(send('agent:a'), () => b.approve(grantB)), { reason: 'revoked' })
  b.approve({ ...grantB, scope: ['read'] })
  assert.deepEqual(await b.call(send('agent:a')), denied)
  b.approve({ ...grantB, consent: ['read'] })
  assert.deepEqual(await b.call(send('agent:a')), denied)
  assert.deepEqual(await b.call(list), { value: [first.value] })
  assert.equal(coordinator.history.length, 2)
}
