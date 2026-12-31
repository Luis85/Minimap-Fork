/**
 * Vom Senden am Handy bis zur Antwort im Chat, an einem Server ohne Fenster (remote-control/504, E312), und was dort nicht
 * von selbst beginnt.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { agentProject, minimapOver, type Minimap } from './serve-inbox.testutil'

const PROJECT = 'agent:pruefer'
const SHIPPED = 'agent:assistant'
const quiet = () => new Promise((resolve) => setTimeout(resolve, 600))
const approval = { state: 'approval', actions: ['run'] }

describe('Hauptchat an einem Server ohne Fenster', { timeout: 60_000 }, () => {
  let project: Awaited<ReturnType<typeof agentProject>>
  let server: Minimap

  beforeEach(async () => {
    project = await agentProject()
    server = await minimapOver(project)
    await server.approve('pruefer', 'bauer')
  })

  it.each([
    ['Server: ein Agent des Projekts', PROJECT, 'Prüfer', false],
    ['Server: der mitgelieferte Agent', SHIPPED, 'Minimap', false],
    ['App mit Fenster: ein Agent des Projekts', PROJECT, 'Prüfer', true],
    ['App mit Fenster: der mitgelieferte Agent', SHIPPED, 'Minimap', true]
  ])('%s antwortet auf eine Nachricht vom Handy mit genau einem Lauf', async (_, to, agent, window) => {
    server.serve()
    if (window) server.window()
    await quiet()
    const chat = await server.begin(to)
    await server.started(1)
    await server.shows(chat, [{ state: 'running', actions: ['stop'], agent: expect.stringContaining(agent) }])
    expect(server.turns[0]!.input).toMatchObject({ capabilityProfile: 'read-only' })
    server.turns[0]!.end()
    await server.says(chat, [{ body: 'Bitte nachsehen.' }, { body: 'Erledigt.', from: expect.any(String) }])
    await server.shows(chat, [])
    await quiet()
    expect(server.turns).toHaveLength(1)
  })
  it('ein Agent beauftragt einen anderen: Es wartet auf den Nutzer, ein Tipp startet genau einen Lauf', async () => {
    server.serve()
    const chat = await server.begin(PROJECT, 'Bitte nachsehen.', ['agent:bauer'])
    await server.started(1)
    server.turns[0]!.end({ kind: 'delegate', target: 'agent:bauer', body: 'Bau das.' })
    await server.says(chat, [{ body: 'Bitte nachsehen.' }, { body: 'Bau das.' }])
    await server.shows(chat, [{ ...approval, agent: 'Bauer' }])
    await quiet()
    expect(server.turns).toHaveLength(1)
    expect((await server.read(chat)).glance).toMatchObject({ asks: 'approval' })

    // Der Server startet neu, bevor jemand tippt.
    await server.end()
    const again = await minimapOver(project)
    again.serve()
    await again.shows(chat, [{ ...approval, agent: 'Bauer' }])
    await quiet()
    expect(again.turns).toEqual([])
    const [order] = (await again.read(chat)).orders
    const tap = { kind: 'order', chat, order: order!.id, action: 'run' } as const
    const taps = await Promise.all([again.act(tap), again.act(tap)])
    expect(taps).toContainEqual({ value: { chat } })
    expect(taps).toContainEqual({ reason: 'changed' })
    await again.started(1)
    expect(again.turns[0]!.input.agentId).toBe('bauer')
    again.turns[0]!.end()
    await again.shows(chat, [])
    await quiet()
    expect(again.turns).toHaveLength(1)
  })

  it.each([
    ['ein Agent des Projekts', PROJECT],
    ['der mitgelieferte Agent', SHIPPED]
  ])('%s: Liegendes wartet nach einem Neustart auf den Nutzer und läuft höchstens einmal', async (_, to) => {
    // Geschrieben, während der Ordner zu war: Die Nachricht liegt da, niemand hat sie begonnen.
    const chat = await server.begin(to)
    await server.end()
    const again = await minimapOver(project)
    again.serve()
    await again.shows(chat, [approval])
    await quiet()
    expect(again.turns).toEqual([])
    const [order] = (await again.read(chat)).orders
    const tap = { kind: 'order', chat, order: order!.id, action: 'run' } as const
    expect(await again.act(tap)).toEqual({ value: { chat } })
    await again.started(1)
    expect(await again.act(tap)).toEqual({ reason: 'changed' })
    again.turns[0]!.end()
    await again.shows(chat, [])
    await again.end()

    // Danach die App mit einem Fenster: Es ist erledigt.
    const app = await minimapOver(project)
    app.serve()
    app.window()
    await quiet()
    await app.shows(chat, [])
    expect(app.turns).toEqual([])
  })

  it.each([
    ['ein Agent des Projekts', PROJECT],
    ['der mitgelieferte Agent', SHIPPED]
  ])('%s: Mit einem Fenster beginnt Liegendes wie bisher von selbst', async (_, to) => {
    const chat = await server.begin(to)
    server.serve()
    await server.shows(chat, [approval])
    expect(server.turns).toEqual([])
    server.window()
    await server.started(1)
  })

  it.each([
    ['ein Agent des Projekts', PROJECT],
    ['der mitgelieferte Agent', SHIPPED]
  ])('%s: Der Notstopp vom Handy bricht ab und hält an, bis der Nutzer fortsetzt', async (_, to) => {
    server.serve()
    const chat = await server.begin(to)
    await server.started(1)
    expect(await server.act({ kind: 'halt', chat, on: true })).toEqual({ value: { chat } })
    expect(server.turns[0]!.signal.aborted).toBe(true)
    expect((await server.read(chat)).halt).toEqual({ paused: true })
    const next = await server.begin(to, 'Und jetzt?')
    await server.shows(next, [{ state: 'queued', why: 'paused' }])
    await quiet()
    expect(server.turns).toHaveLength(1)
    expect(await server.act({ kind: 'halt', chat: next, on: false })).toEqual({ value: { chat: next } })
    await server.started(2)
  })

  it('der mitgelieferte Agent: Ist der Ordner der Nachricht zu, bietet das Handy keinen Start an', async () => {
    const copy = await project.worktree()
    const open = server.serve(copy)
    await quiet()
    const chat = await server.begin(SHIPPED, 'Aus der Arbeitskopie.', [], copy)
    await server.end()
    open.dispose()

    const again = await minimapOver(project)
    again.serve()
    await again.shows(chat, [{ state: 'queued', why: 'folder-closed', actions: [] }])
    const { id } = (await again.read(chat)).orders[0]!
    expect(await again.act({ kind: 'order', chat, order: id, action: 'run' })).toEqual({ reason: 'changed' })
    expect((await again.read(chat)).glance).not.toHaveProperty('asks')
    // Ist er offen, startet der Tipp genau einen Lauf, und zwar dort.
    again.serve(copy)
    await again.shows(chat, [approval])
    expect(await again.act({ kind: 'order', chat, order: id, action: 'run' })).toEqual({ value: { chat } })
    await again.started(1)
    expect(again.turns[0]!.input.cwd).toBe(copy)
  })

  it('der mitgelieferte Agent: Ein alter Gedanke aus einem Ordner, der zu ist, lässt sich verwerfen, dann beginnt Neues', async () => {
    const copy = await project.worktree()
    server.serve(copy)
    await quiet()
    const chat = await server.begin(SHIPPED, 'Aus der Arbeitskopie.', [], copy)
    await server.started(1)
    // Die zweite wartet hinter dem laufenden Gedanken; der Server endet, bevor sie an der Reihe ist.
    await server.act({ kind: 'send', chat, to: SHIPPED, body: 'Noch etwas.' }, undefined, copy)
    await quiet()
    await server.end()

    const again = await minimapOver(project)
    again.serve()
    const held = { state: 'queued', why: 'folder-closed', actions: ['cancel'] }
    await again.shows(chat, [held])
    const { id } = (await again.read(chat)).orders[0]!
    await again.act({ kind: 'send', chat, to: SHIPPED, body: 'Und jetzt?' })
    await again.shows(chat, [held, { state: 'queued' }])
    await quiet()
    expect(again.turns).toHaveLength(0)
    expect(await again.act({ kind: 'order', chat, order: id, action: 'cancel' })).toEqual({ value: { chat } })
    await again.started(1)
    expect(again.turns[0]!.input.cwd).toBe(project.root)
  })

  it('schließt der Ordner, beginnt nichts mehr, und der Lauf endet', async () => {
    const open = server.serve()
    const chat = await server.begin(PROJECT)
    await server.started(1)
    open.dispose()
    await server.shows(chat, [{ state: 'uncertain' }])
    expect(server.turns[0]!.signal.aborted).toBe(true)
  })
})
