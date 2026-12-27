import { jsonInbox } from '@src/main/adapters/app-data/inbox-profile'
import { mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import { createAppData } from '@src/main/adapters/app-data'
import { projectSetup } from '@src/main/agent-inbox/project-setup'
import { readMessage, readThread } from '@src/main/agent-inbox/markdown'
import { readProfile } from '@src/shared/agent-profiles/read'
import type { InboxSetupCommand } from '@src/shared/agent-inbox/project-setup'

describe('Optionale Inbox-Einrichtung', { timeout: 30000 }, () => {
  let dir: string
  let root: AbsolutePath
  let selected: boolean
  const id = 'a3ce7880-842f-452a-8da5-8e1ae8ee30c1'
  const run = (command: InboxSetupCommand) =>
    projectSetup(files, jsonInbox(createAppData((name) => join(dir, name))), { root, id }, command, () => selected)
  const preview = async () => {
    const plan = await run({ action: 'preview' })
    if ('reason' in plan || plan.state !== 'preview') throw new Error('Vorschau fehlt')
    return plan
  }
  const skill = () => join(root, '.minimap', 'inbox', 'skills', 'agent-inbox', 'SKILL.md')
  beforeEach(async () => {
    dir = await realpath(await mkdtemp(join(tmpdir(), 'inbox-einrichtung-')))
    root = absolutePath(join(dir, 'projekt'))
    selected = true
    await mkdir(root)
  })
  afterEach(async () => rm(dir, { recursive: true, force: true }))
  it('belässt die Vorschau ohne Wirkung und installiert nur ausgewählte Komponenten', async () => {
    const plan = await preview()
    expect(plan.files.length).toBeGreaterThan(8)
    await expect(readFile(skill(), 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
    expect(await run({ action: 'install', token: plan.token, groups: ['skill'] })).toMatchObject({
      state: 'done',
      count: 1
    })
    const content = await readFile(skill(), 'utf8')
    for (const name of [
      'list_messages',
      'acknowledge',
      'reply',
      'ask_human',
      'correlation_id',
      'idempotency_key',
      'thread.md'
    ])
      expect(content).toContain(name)
    await expect(readFile(join(root, '.gitignore'), 'utf8')).rejects.toMatchObject({ code: 'ENOENT' })
  })
  it('bewahrt Änderungen bei Wiederholung und Widerruf, samt vorheriger Git-Regel', async () => {
    await writeFile(join(root, '.gitignore'), '# erhalten')
    const groups = ['skill', 'protocol', 'schemas', 'examples', 'profiles', 'ignore'] as const
    const started = await run({ action: 'install', token: (await preview()).token, groups: [...groups] })
    expect(started).toMatchObject({ state: 'done' })
    const read = (...paths: string[]) => readFile(join(root, '.minimap', ...paths), 'utf8')
    expect(readThread(await read('inbox', 'examples', 'thread.md'))).toHaveProperty('schemaVersion', 2)
    expect(readMessage(await read('inbox', 'examples', 'message.md'))).toHaveProperty('schemaVersion', 2)
    expect(readProfile(await read('agents', 'reviewer', 'profile.md'))).toMatchObject({
      activation: 'manual',
      capabilityProfile: 'read-only'
    })
    await writeFile(skill(), 'Nutzerinhalt')
    const again = await preview()
    expect(await run({ action: 'install', token: again.token, groups: [...groups] })).toEqual({
      state: 'done',
      count: 0
    })
    expect(await run({ action: 'revoke', token: again.token, groups: [...groups] })).toMatchObject({ state: 'done' })
    expect(await readFile(skill(), 'utf8')).toBe('Nutzerinhalt')
    expect(await readFile(join(root, '.gitignore'), 'utf8')).toBe('# erhalten')
    await expect(read('agents', 'reviewer', 'profile.md')).rejects.toMatchObject({ code: 'ENOENT' })
  })
  it('zeigt alle neuen Profilordner samt Git-Regeln und schützt das Journal auch nach Widerruf', async () => {
    const plan = await preview()
    const paths = plan.files.filter(({ group }) => group === 'profiles').map(({ path }) => path)
    for (const agent of ['reviewer', 'architect']) {
      expect(paths).toContain('.minimap/agents/' + agent + '/profile.md')
      expect(paths).toContain('.minimap/agents/' + agent + '/.gitignore')
    }
    const groups = ['profiles'] as const
    expect(await run({ action: 'install', token: plan.token, groups: [...groups] })).toEqual({
      state: 'done',
      count: 4
    })
    const agents = join(root, '.minimap', 'agents')
    for (const agent of ['reviewer', 'architect']) {
      const source = await readFile(join(agents, agent, 'profile.md'), 'utf8')
      expect(readProfile(source)).toMatchObject({ id: agent, schemaVersion: 2 })
      await expect(readFile(join(agents, agent + '.md'))).rejects.toMatchObject({ code: 'ENOENT' })
    }
    await mkdir(join(agents, 'reviewer', 'journal'))
    await writeFile(join(agents, 'reviewer', 'journal', 'test.jsonl'), 'lokal')
    expect(await run({ action: 'revoke', token: (await preview()).token, groups: [...groups] })).toEqual({
      state: 'done',
      count: 2
    })
    expect(await readFile(join(agents, 'reviewer', '.gitignore'), 'utf8')).toBe('journal/\nwork/\n')
  })

  it('bewahrt beide Profilformen und erkennt nach der Vorschau entstandene Einzeldateien', async () => {
    const agents = join(root, '.minimap', 'agents')
    await mkdir(join(agents, 'reviewer'), { recursive: true })
    await writeFile(join(agents, 'reviewer', 'profile.md'), 'bestehendes Projekt')
    const before = await preview()
    await writeFile(join(agents, 'architect.md'), 'alte Rolle')
    expect(await run({ action: 'install', token: before.token, groups: ['profiles'] })).toEqual({ reason: 'stale' })
    expect(await run({ action: 'install', token: (await preview()).token, groups: ['profiles'] })).toEqual({
      state: 'done',
      count: 0
    })
    await expect(readFile(join(agents, 'reviewer.md'))).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(readFile(join(agents, 'architect', 'profile.md'))).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(readFile(join(agents, 'reviewer', '.gitignore'))).rejects.toMatchObject({ code: 'ENOENT' })
    expect(await readFile(join(agents, 'reviewer', 'profile.md'), 'utf8')).toBe('bestehendes Projekt')
    expect(await readFile(join(agents, 'architect.md'), 'utf8')).toBe('alte Rolle')
  })

  it('widerruft bei einer Doppelung nur die früher verwaltete Einzeldatei', async () => {
    const flat = '.minimap/agents/reviewer.md'
    const folder = '.minimap/agents/reviewer/profile.md'
    const previous = 'Früher installiert'
    await mkdir(join(root, '.minimap', 'agents'), { recursive: true })
    await writeFile(join(root, flat), previous)
    const data = jsonInbox(createAppData((name) => join(dir, name)))
    expect(data.saveSetup(id, { [flat]: { hash: files.hash.sha256OfText(previous) } })).toBe(true)
    const before = await preview()

    await mkdir(join(root, '.minimap', 'agents', 'reviewer'))
    await writeFile(join(root, folder), 'Eigenes Profil')
    const revoke = (token: string) => run({ action: 'revoke', token, groups: ['profiles'] })
    expect(await revoke(before.token)).toEqual({ reason: 'stale' })
    const plan = await preview()
    expect(plan.files.find((file) => file.path === flat)?.status).toBe('managed')
    expect(plan.files.find((file) => file.path === folder)?.status).toBe('preserved')
    expect(await revoke(plan.token)).toEqual({ state: 'done', count: 1 })
    await expect(readFile(join(root, flat))).rejects.toMatchObject({ code: 'ENOENT' })
    expect(await readFile(join(root, folder), 'utf8')).toBe('Eigenes Profil')
    expect((await preview()).files.some((file) => file.path === flat)).toBe(false)
  })

  it('legt neben einer fremden Git-Regel kein unsichtbares Profil an', async () => {
    const agents = join(root, '.minimap', 'agents')
    await mkdir(join(agents, 'reviewer'), { recursive: true })
    await writeFile(join(agents, 'reviewer', '.gitignore'), 'profile.md\n')
    expect(await run({ action: 'install', token: (await preview()).token, groups: ['profiles'] })).toEqual({
      state: 'done',
      count: 2
    })
    await expect(readFile(join(agents, 'reviewer', 'profile.md'))).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(readFile(join(agents, 'reviewer.md'))).rejects.toMatchObject({ code: 'ENOENT' })
    expect(await readFile(join(agents, 'reviewer', '.gitignore'), 'utf8')).toBe('profile.md\n')
  })

  it('verweigert veraltete Vorschau und Fensterwechsel und übernimmt keine fremden Dateien', async () => {
    const plan = await preview()
    await writeFile(join(root, '.gitignore'), 'lokal')
    expect(await run({ action: 'install', token: plan.token, groups: ['ignore'] })).toHaveProperty('reason', 'stale')
    const current = await preview()
    selected = false
    expect(await run({ action: 'install', token: current.token, groups: ['skill'] })).toHaveProperty('reason')
    expect(await readFile(join(root, '.gitignore'), 'utf8')).toBe('lokal')
  })
  it('schreibt nicht durch eine Verknüpfung im Projekt', async () => {
    const outside = join(dir, 'aussen')
    await mkdir(outside)
    await symlink(outside, join(root, '.minimap'), 'junction')
    const plan = await preview()
    expect(plan.files.find((f) => f.group === 'skill')?.status).toBe('preserved')
    expect(await run({ action: 'install', token: plan.token, groups: ['skill'] })).toEqual({ state: 'done', count: 0 })
  })
})
