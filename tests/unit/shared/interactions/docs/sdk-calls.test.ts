// Ticket 84: Was die Texte für Agenten über das SDK `minimap` einer eigenen Seite zeigen, muss mit dem echten SDK beim
// echten Leser ankommen: die Knöpfe der Beispielseite und jeder ausgeschriebene Aufruf.
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { optionOfProposal, readCustomPage } from '@src/shared/interactions/custom-page'
import { readDoc } from '@src/shared/interactions/docs'
import { LEVEL_EXAMPLES } from '@src/shared/interactions/docs/examples'
import { DOC_PATHS } from '@src/shared/interactions/docs/paths'
import { BRIDGE_BINDING, GUEST_SDK_SOURCE, readGuestMessage } from '@src/shared/interactions/guest-bridge'
import { readCreateRequest } from '@src/shared/interactions/interaction'
import { TOOL_DESCRIPTIONS } from '@src/shared/interactions/tool-descriptions'

/** Ein Gast mit dem echten SDK; `run` führt darin Quelltext aus, `sent` hält, was an der Bindung ankommt. */
function guest(globals: Record<string, unknown> = {}) {
  const sent: string[] = []
  const context: Record<string, unknown> = {
    ...globals,
    setTimeout: () => undefined,
    [BRIDGE_BINDING]: (message: string) => void sent.push(message)
  }
  runInNewContext(GUEST_SDK_SOURCE, context)
  return { sent, run: (source: string): unknown => runInNewContext(source, context) }
}

const custom = LEVEL_EXAMPLES.find((each) => each.level === 'custom')!

/** Die Seite des Beispiels, wie der Rahmen sie nach dem Anlegen liest. */
function examplePage() {
  const request = readCreateRequest(custom.call.arguments)
  if ('reason' in request) throw new Error('Beispiel abgewiesen')
  const page = readCustomPage(request.content)
  if ('reason' in page) throw new Error('Seite abgewiesen')
  return page
}

/** Klickt jeden Knopf der Beispielseite einmal: seine Kennung und die Option, die der Rahmen dazu wählt. */
function clicked() {
  const page = examplePage()
  const buttons = [...page.html!.matchAll(/<button data-id="([^"]+)">([^<]+)</g)].map(([, id, label]) => ({
    dataset: { id: id! },
    label: label!,
    onclick: undefined as (() => void) | undefined
  }))
  const { sent, run } = guest({ document: { querySelectorAll: () => buttons } })
  for (const [, script] of page.html!.matchAll(/<script>(.*?)<\/script>/gs)) run(script!)
  return buttons.map((button) => {
    sent.length = 0
    button.onclick?.()
    const proposal = readGuestMessage(sent[0])
    return { label: button.label, option: proposal && optionOfProposal(page, proposal) }
  })
}

/** Alle Texte eines Abschnitts außer dem HTML der Beispielseite; das führt der Test der Knöpfe aus. */
function textsOf(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(textsOf)
  if (typeof value !== 'object' || value === null) return []
  return Object.entries(value).flatMap(([key, each]) => (key === 'html' ? [] : textsOf(each)))
}

const TEXTS = [...DOC_PATHS.map((path) => readDoc(path)), TOOL_DESCRIPTIONS].flatMap(textsOf)
/** Jeder ausgeschriebene Aufruf des SDK, wörtlich, einmal. */
const CALLS = [...new Set(TEXTS.flatMap((text) => text.match(/\bminimap\.\w+\([^()]*\)/g) ?? []))]

describe('Das SDK in den Texten für Agenten (Ticket 84)', () => {
  it('jeder Knopf der Beispielseite wählt im Rahmen die Option mit seiner Beschriftung', () => {
    const options = examplePage().question.options
    expect(clicked()).toEqual(options.map(({ id, label }) => ({ label, option: id })))
  })

  it('der erste Knopf ergibt die Antwort, die das Beispiel nennt', () => {
    expect({ [examplePage().question.id]: clicked()[0]!.option }).toEqual(custom.answer)
  })

  it('nennt nur Funktionen, die das SDK hat', () => {
    const names = new Set(TEXTS.flatMap((text) => [...text.matchAll(/\bminimap\.(\w+)/g)].map(([, name]) => name!)))
    expect([...names]).toContain('select')
    for (const name of names) expect(guest().run(`typeof minimap.${name}`), name).toBe('function')
  })

  it('zeigt für jede Meldung der Seite einen ausgeschriebenen Aufruf', () => {
    for (const name of ['select', 'request', 'saveState'])
      expect(
        CALLS.filter((call) => call.startsWith(`minimap.${name}(`)),
        name
      ).not.toEqual([])
  })

  it.each(CALLS)('%s kommt an', async (call) => {
    // `id` steht in den Texten für die Kennung einer Datei.
    const { sent, run } = guest({ id: 'plan' })
    const result = run(call)
    // `file` meldet nichts, es liest: ohne Freigabe die dokumentierte Absage.
    if (sent.length === 0) await expect(result).resolves.toEqual({ ok: false, reason: 'not-granted' })
    else expect(readGuestMessage(sent[0])).toBeDefined()
  })

  it('der gezeigte Aufruf von select wählt eine Option des Beispiels und erklärt beide Felder', () => {
    const [call] = CALLS.filter((each) => each.startsWith('minimap.select('))
    const { sent, run } = guest()
    run(call ?? '')
    const proposal = readGuestMessage(sent[0])
    expect(proposal && optionOfProposal(examplePage(), proposal)).toBe('side')
    expect(custom.when).toContain('questionId is question.id')
    expect(custom.when).toContain('optionIds holds exactly one id from question.options')
  })
})
