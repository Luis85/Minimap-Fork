/**
 * Die Kopien für Modell und Verlauf (agent-harness/17). Das Werkzeug bekommt die echten Argumente, die Freigabe den
 * echten Vorschlag. Die Session sieht die Antwort unverändert, auch bei der Entscheidung eines Einzelturns.
 */
import type { NativeRunInput } from '../../ports/native-agent-provider'
import type { OllamaApi, OllamaMessage, OllamaTool } from '../../ports/ollama-api'
import { isRecord } from '../../../shared/util/as-object'

type Redact = (text: string) => string
type Chat = Pick<OllamaApi, 'chat'>

export function redactor(harness: NativeRunInput['harness']) {
  return harness?.redact?.bind(harness)
}

/** Auch Namen und Texte in verschachtelten Argumenten und den Schemata fremder Werkzeuge. */
function fields(input: object, redact: Redact, depth = 0): Record<string, unknown> {
  const clean = (value: unknown, at: number): unknown => {
    if (at > 64) return null
    if (typeof value === 'string') return redact(value)
    if (Array.isArray(value)) return value.map((item) => clean(item, at + 1))
    return isRecord(value) ? fields(value, redact, at) : value
  }
  return Object.fromEntries(Object.entries(input).map(([key, value]) => [redact(key), clean(value, depth + 1)]))
}

/** Erst die vollständige Antwort wird zur nächsten Eingabe. Ein Treffer kann in mehreren Streamstücken liegen. */
function protectedMessage(message: OllamaMessage, redact: Redact): OllamaMessage {
  return {
    ...message,
    content: redact(message.content),
    ...(message.thinking && { thinking: redact(message.thinking) }),
    ...(message.toolCallId && { toolCallId: redact(message.toolCallId) }),
    ...(message.toolName && { toolName: redact(message.toolName) }),
    ...(message.toolCalls && {
      toolCalls: message.toolCalls.map(({ id, name, arguments: args }) => ({
        id: redact(id),
        name: redact(name),
        arguments: fields(args, redact)
      }))
    })
  }
}

/** Ein Werkzeug mit geschwärztem Namen wäre ein anderes. Es wird nicht angeboten. */
export function protectedTools(tools: OllamaTool[], redact?: Redact): OllamaTool[] {
  if (!redact) return tools
  return tools
    .filter(({ name }) => redact(name) === name)
    .map(({ name, description, parameters }) => ({
      name,
      description: redact(description),
      parameters: fields(parameters, redact)
    }))
}

export function protectOllama(api: Chat, harness: NativeRunInput['harness']) {
  const redact = redactor(harness)
  // Die Nachrichten werden nur angehängt. Schon geprüfte bei der nächsten Runde nicht noch einmal durchsuchen.
  const copies = new WeakMap<OllamaMessage, OllamaMessage>()
  function messages(items: OllamaMessage[]) {
    if (!redact) return items
    return items.map((item) => {
      const known = copies.get(item)
      if (known) return known
      const copy = protectedMessage(item, redact)
      copies.set(item, copy)
      copies.set(copy, copy)
      return copy
    })
  }
  const guarded: Chat = {
    chat: (request, signal, part) => api.chat({ ...request, messages: messages(request.messages) }, signal, part)
  }
  return { api: redact ? guarded : api, messages, harness }
}
