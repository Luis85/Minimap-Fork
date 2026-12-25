// Ein Lauf der App über echten App-Daten für Fragen, deren Kennungen Schlüssel einer Antwort werden (Ticket 83):
// Controller, Speicher und Rahmen; jede Eingabe des Fensters geht durch das Schema ihres Vertrags.
import { EventEmitter } from 'node:events'
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as v from 'valibot'
import { afterEach, expect, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { createInteractionStore } from '@src/main/adapters/app-data/interaction-store'
import { installBridge } from '@src/main/adapters/electron/interaction-bridge'
import { createInteractionFrame, createLiveGrants } from '@src/main/interaction-frame'
import { createStoredController } from '@src/main/interaction-mcp'
import { interactions } from '@src/shared/contract/interactions'
import { BRIDGE_BINDING } from '@src/shared/interactions/guest-bridge'
import { eventIdFrom, interactionIdFrom, localIdSchema, type InteractionId } from '@src/shared/interactions/ids'
import { interactionRequestSchema, type InteractionTool } from '@src/shared/interactions/mcp'
import { fakeBrowserHost } from '@tests/fakes/browser-host'
import { fakePage } from '@tests/fakes/connection'
import { fakeInteractionPackages } from '@tests/fakes/interaction-packages'
import { sessionA } from '../interaction-mcp/harness'

type Json = Record<string, unknown>

export const T0 = Date.parse('2026-12-20T10:00:00Z')
export const ENV = '/projekt'
export const I1 = interactionIdFrom('i1')!
export const page = fakePage(1)
const caller = { environmentId: ENV, principal: 'claude', sessionId: sessionA, runId: 'run-1' }

/** Jeder Name, den ein Objekt erbt, dazu `prototype`: Valibot lässt einen Teil davon in einem Record fallen. */
export const SPECIAL = [...Object.getOwnPropertyNames(Object.prototype), 'prototype']
/** Die davon, die `localIdSchema` erlaubt; `__proto__` und Verwandte beginnen mit `_` und waren nie eine Kennung. */
export const ALLOWED = SPECIAL.filter((name) => v.is(localIdSchema, name))

const folders: string[] = []
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

/** Leere App-Daten; jeder Speicher darüber liest die Datei neu, wie nach einem Neustart. */
export function appFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-antworten-'))
  folders.push(folder)
  return folder
}

/**
 * App-Daten, wie main (b26e44f0d) sie schrieb: Dieselbe Hilfsdatei lief dort mit dem Code von main; angelegt über das
 * Werkzeug, beantwortet über `select` und `propose`, nicht gesendet. `i1` ist ein Formular mit den Blättern `prototype`
 * und `wahl`, `i2` eine Fragerunde mit denselben Schritten, `i3` eine eigene Seite mit der Frage `prototype`. Der Wert
 * des Formulars steht in der Datei; Runde und Seite verlor main schon beim Schreiben.
 */
export function mainFolder(): string {
  const folder = appFolder()
  copyFileSync(
    join(process.cwd(), 'fixtures/agent-driven-interactions/speicher/antworten-main.json'),
    join(folder, 'interactions.json')
  )
  return folder
}

/** Meldet Nachrichten auf dem Weg des Gastes: als Text der Bindung durch den Rückweg des Debuggers. */
async function throughBridge(deliver: Parameters<typeof installBridge>[1], messages: readonly string[]) {
  const sendCommand = async (method: string) =>
    method === 'Page.getFrameTree' ? { frameTree: { frame: { id: 'haupt' } } } : {}
  const cdp = Object.assign(new EventEmitter(), { sendCommand })
  expect(await installBridge({ debugger: cdp } as never, deliver)).toBe(true)
  const context = { id: 1, auxData: { isDefault: true, frameId: 'haupt' } }
  cdp.emit('message', {}, 'Runtime.executionContextCreated', { context })
  for (const payload of messages)
    cdp.emit('message', {}, 'Runtime.bindingCalled', { name: BRIDGE_BINDING, payload, executionContextId: 1 })
}

export function appOver(folder = appFolder()) {
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
  const store = createInteractionStore(
    createAppData((file) => join(folder, file), log),
    () => T0
  )
  let count = 0
  const controller = createStoredController(
    { now: () => T0, newId: () => interactionIdFrom(`i${++count}`)!, newEventId: () => eventIdFrom(`c${++count}`)! },
    store
  )
  const live = createLiveGrants()
  const frame = createInteractionFrame({
    live,
    controller,
    host: fakeBrowserHost(),
    packages: fakeInteractionPackages(),
    newInstance: () => `g${++count}`,
    now: () => T0
  })
  const call = (tool: InteractionTool, input: Json) =>
    controller.call(caller, v.parse(interactionRequestSchema, { tool, input }), new AbortController().signal)
  // Wie die Oberfläche: Erst die Liste lädt die Umgebung aus dem Speicher.
  frame.items(ENV)
  /** Die Frage, wie sie das Fenster bekommt: durch das Schema des Vertrags. */
  const shown = (id = I1) =>
    v.parse(interactions.items.output, frame.items(ENV, page)).find((item) => item.interactionId === id)
  return {
    controller,
    frame,
    live,
    call,
    shown,
    /** Öffnet die Seite und meldet jede Nachricht als Text der Bindung, wie der Gast sie schickt. */
    async guest(id: InteractionId, ...messages: string[]): Promise<string> {
      const opened = await frame.open(page, id)
      if (!('tabId' in opened)) throw new Error('ohne Gast')
      await throughBridge((proposal) => frame.propose(opened.tabId, proposal), messages)
      return opened.tabId
    },
    select: (input: Json, id = I1) =>
      frame.select(page, id, v.parse(interactions.select.input, { interactionId: id, version: 1, ...input })),
    send(input: Json, id = I1) {
      const { interactionId: _id, ...action } = v.parse(interactions.send.input, {
        interactionId: id,
        action: 'send',
        version: 1,
        eventId: 'klick-1',
        ...input
      })
      return frame.send(page, id, action)
    },
    /** Bestätigt die gezeigte Folgeaktion, mit den Daten, die das Fenster durch den Vertrag bekam. */
    confirm(id = I1) {
      const { proposal, version } = shown(id)!
      const { interactionId: _id, ...confirm } = v.parse(interactions.confirmRequest.input, {
        interactionId: id,
        version,
        eventId: 'klick-1',
        ...proposal
      })
      return frame.confirmRequest(page, id, confirm)
    },
    /** Was der Agent zur Antwort bekommt. */
    async payload(interactionId = 'i1'): Promise<unknown> {
      const got = await call('get_response', { interactionId, afterSequence: 0 })
      const { events } = (got as { value: { events: { payload: unknown }[] } }).value
      return events.at(-1)?.payload
    }
  }
}

/**
 * Eine Frage mit einem Inhalt, wie eine frühere Fassung von Minimap ihn ohne Einwand in die Datei schrieb: angelegt mit
 * einem gewöhnlichen, danach in der Datei ersetzt.
 */
export async function stored(harmless: Json, content: Json, extra: Json = {}): Promise<string> {
  const folder = appFolder()
  const app = appOver(folder)
  expect(await app.call('create_interaction', { requestKey: 'k-1', content: harmless, ...extra })).not.toHaveProperty(
    'reason'
  )
  app.frame.dispose()
  const [name = ''] = readdirSync(folder)
  const file = join(folder, name)
  const raw: unknown = JSON.parse(readFileSync(file, 'utf8'), (key, value: unknown) =>
    key === 'content' ? content : value
  )
  writeFileSync(file, JSON.stringify(raw))
  return folder
}
