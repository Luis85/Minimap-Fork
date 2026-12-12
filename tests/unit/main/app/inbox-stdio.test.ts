import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, it, expect } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import {
  createInboxAccess,
  createInboxClaims,
  createInboxCoordinator,
  createInboxMcp,
  createInboxThreadWriter,
  type InboxCoordinator,
  type InboxAccess
} from '@src/main/agent-inbox'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { createAppData } from '@src/main/adapters/app-data'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import { platform } from '@src/main/adapters/platform'
import { isRecord } from '@src/shared/util/as-object'

describe('MCP über zwei getrennte stdio-Prozesse', { timeout: 90000 }, () => {
  let directory: string
  let root: AbsolutePath
  let binary: string
  let prefix: string[]
  let env: Record<string, string>
  let coordinator: InboxCoordinator
  let access: InboxAccess
  const clients: Client[] = []
  beforeEach(async () => {
    directory = await realpath(await mkdtemp(join(tmpdir(), 'minimap-stdio-')))
    root = absolutePath(join(directory, 'Projekt mit Leerzeichen'))
    const user = join(directory, 'Profil')
    const profile = join(user, ...(platform.id === 'darwin' ? ['Library', 'Application Support'] : []), 'Minimap')
    const file = (...names: string[]) => absolutePath(join(profile, ...names))
    await mkdir(join(root, '.minimap', 'agents'), { recursive: true })
    for (const [id, target] of [
      ['builder', 'reviewer'],
      ['reviewer', 'builder']
    ]) {
      const text = `---\nschema_version: 2\nid: ${id}\nname: ${id}\nprovider: mailbox\nactivation: mailbox\nallowed_targets: [agent:${target}]\ncapability_profile: read-only\n---\n`
      await writeFile(join(root, '.minimap', 'agents', id + '.md'), text)
    }
    coordinator = createInboxCoordinator({
      host: inboxHost(file),
      desktop: true,
      files,
      gitFiles,
      listWorktrees: async () => ({ reason: 'missing' }),
      writer: createInboxThreadWriter(files)
    })
    const data = createAppData(file)
    access = createInboxAccess(data, coordinator)
    coordinator.onCommand(
      createInboxMcp({ coordinator, access, claims: createInboxClaims(coordinator), files, data, desktop: true }).handle
    )
    expect(await coordinator.resolve(root)).toHaveProperty('value')
    binary = process.env['INBOX_BINARY'] ?? process.execPath
    prefix = []
    if (!process.env['INBOX_BINARY']) {
      prefix = [join(directory, 'inbox.cjs')]
      execFileSync(process.execPath, ['scripts/package/inbox-bundle.mjs', ...prefix], { windowsHide: true })
    }
    env = {
      APPDATA: user,
      HOME: user,
      USERPROFILE: user,
      XDG_CONFIG_HOME: user,
      PATH: '',
      SystemRoot: process.env['SystemRoot'] ?? ''
    }
  }, 90000)
  afterEach(async () => {
    await Promise.all(clients.splice(0).map((c) => c.close()))
    await coordinator?.dispose()
    await rm(directory, { recursive: true, force: true })
  }, 30000)

  async function connect(slot?: string) {
    const client = new Client({ name: 'Prüfclient', version: '1' })
    clients.push(client)
    await client.connect(
      new StdioClientTransport({
        command: binary,
        args: [...prefix, 'inbox', '--environment', root],
        env: slot ? { ...env, MINIMAP_INBOX_CLIENT: slot } : env,
        cwd: directory,
        stderr: 'pipe'
      })
    )
    const tools = await client.listTools()
    expect(tools.tools).toHaveLength(13)
    return async (name: string, args: Record<string, unknown> = {}) => {
      const result = await client.callTool({ name, arguments: args })
      expect(isRecord(result.structuredContent)).toBe(true)
      return result.structuredContent
    }
  }
  it('trennt Clients, weist fremde Absender ab und erlaubt nur dem bestätigten Schlüssel die Rückkehr', async () => {
    const slot = execFileSync(binary, [...prefix, 'provision', '--environment', root], {
      encoding: 'utf8',
      env,
      windowsHide: true
    }).trim()
    expect(slot).toMatch(/^[a-f0-9]{64}$/)
    const [a, b] = await Promise.all([connect(slot), connect()])
    const request = (id: string, target: string) => ({
      agent_id: id,
      name: id,
      idempotency_key: 'anmeldung',
      rights: ['read', 'send', 'create'],
      targets: ['agent:' + target]
    })
    expect(await a('register_agent', request('builder', 'reviewer'))).toMatchObject({ value: { state: 'pending' } })
    expect(await b('register_agent', request('reviewer', 'builder'))).toMatchObject({ value: { state: 'pending' } })
    const review = await access.review(root, () => true)
    if ('reason' in review) throw new Error(review.reason)
    expect(review.value.grants).toHaveLength(2)
    for (const grant of review.value.grants) {
      expect(grant.canPersist).toBe(grant.requested.actor === 'agent:builder')
      expect(
        await access.review(root, () => true, {
          kind: grant.canPersist ? 'always' : 'once',
          generation: grant.generation
        })
      ).toHaveProperty('value')
    }
    const message = {
      title: 'Prüfung',
      to: ['agent:reviewer'],
      kind: 'message',
      body: 'Erste Zeile\nZweite Zeile',
      expects_response: false,
      idempotency_key: 'auftrag-1'
    }
    expect(await a('send_message', { ...message, from: 'agent:reviewer' })).toEqual({ reason: 'invalid_input' })
    expect(await a('send_message', message)).toMatchObject({ value: { published: true } })
    expect(await a('list_messages')).toMatchObject({ value: { items: [] } })
    expect(await b('list_messages')).toMatchObject({
      value: { items: [expect.objectContaining({ body: message.body })] }
    })
    await clients[0]!.close()
    const again = await connect(slot)
    expect(await again('get_inbox_info')).toMatchObject({ value: { actor: 'agent:builder' } })
    const unknown = await connect()
    expect(await unknown('list_messages')).toEqual({ reason: 'unauthorized' })
  })
})
