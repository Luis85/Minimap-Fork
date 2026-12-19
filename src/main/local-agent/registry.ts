/**
 * Das Werkzeugregister der eigenen Schleife (ollama-integration/05, G8, G13): Werkzeuge aus einer geschlossenen
 * Menge von Quellen, je Werkzeug Name, Beschreibung, Eingabe-Schema (als JSON Schema für das Modell), Quelle und ob
 * ein Aufruf eine Freigabe braucht. Ein Aufruf prüft Namen und Eingabe und ergibt einen Schritt: ein Ergebnis
 * oder eine Freigabe mit Vorschau, die erst `apply` ausführt.
 */
import * as v from 'valibot'
import { toJsonSchema } from '@valibot/to-json-schema'
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import { toolReasonMessage, type ToolApproval, type ToolReason, type ToolSource } from '../../shared/local-agent/tools'

/** Was ein Werkzeug ans Modell zurückgibt: Text, oder ein Grund. */
export type ToolResult = { text: string } | Refused<ToolReason>

/** Der Text für das Modell zu einem Ergebnis; ein Grund als kurzer Satz (G14). */
export const toolResultText = (result: ToolResult): string =>
  'reason' in result ? toolReasonMessage(result.reason) : result.text

/** Was die Freigabe zeigt: die Datei und ihr Diff (G14, Clickdummy: Diff offen im Chat). */
interface ChangePreview {
  entry: EntryPath
  diff: string
}

/**
 * Ein Aufruf nach dem Prüfen:
 * - `result`: fertig, ohne Freigabe (lesende Werkzeuge, oder ein Grund vor jeder Änderung).
 * - `approval`: wartet auf die Freigabe. `preview` zeigt, was geschieht (bei MCP-Werkzeugen ohne Diff
 *   `undefined`); `apply` führt den Aufruf erst dann aus und prüft dabei, dass die Datei noch den Stand der
 *   Vorschau hat (`changed`). Abgelehnt ruft die Schleife `apply` nie.
 */
export type ToolStep =
  | { kind: 'result'; result: ToolResult }
  | { kind: 'approval'; preview: ChangePreview | undefined; apply(): Promise<ToolResult> }

/** Wogegen ein Aufruf läuft: der Arbeitsordner der Session (Umgebung oder Worktree), aufgelöst; und ein Abbruch. */
export interface ToolContext {
  folder: AbsolutePath
  signal?: AbortSignal | undefined
}

/** Quelle und Freigabe zusammen: Ein fremdes MCP-Werkzeug fragt immer (G13), `readOnlyHint` zählt nicht. */
type Origin =
  | { source: Exclude<ToolSource, 'foreign-mcp'>; approval: ToolApproval }
  | { source: 'foreign-mcp'; approval: 'required' }

/** Ein Werkzeug, wie man es anmeldet: mit seiner Eingabe als Typ. */
type ToolDefinition<I> = Origin & {
  name: string
  description: string
  input: v.GenericSchema<unknown, I>
  run(input: I, context: ToolContext): Promise<ToolStep>
}

/** Ein angemeldetes Werkzeug, wie das Register es kennt: ohne den Typ der Eingabe. */
export type LocalTool = Origin & {
  name: string
  description: string
  /** Das Eingabe-Schema als JSON Schema, für die Werkzeugliste an das Modell. */
  inputSchema: object
  call(input: unknown, context: ToolContext): Promise<ToolStep>
}

/** Ein fertiger Schritt mit Ergebnis, und einer mit Grund. */
export const resultStep = (result: ToolResult): ToolStep => ({ kind: 'result', result })
export const refusedStep = (reason: ToolReason): ToolStep => resultStep({ reason })

/** Macht aus einer Definition ein Werkzeug des Registers; die Eingabe wird vor `run` geprüft. */
export function defineTool<I>(definition: ToolDefinition<I>): LocalTool {
  const { input, run, ...rest } = definition
  return {
    ...rest,
    inputSchema: toJsonSchema(input, { errorMode: 'ignore' }),
    call: async (value, context) => {
      const parsed = v.safeParse(input, value)
      return parsed.success ? run(parsed.output, context) : refusedStep('invalid-input')
    }
  }
}

/** Was die Schleife über ein Werkzeug weiß und dem Modell anbietet. */
type ToolListing = Pick<LocalTool, 'name' | 'description' | 'inputSchema' | 'source' | 'approval'>

interface ToolRegistry {
  /** Die Werkzeuge in der Folge des Anmeldens. */
  list(): ToolListing[]
  /** Prüft Namen und Eingabe und ruft das Werkzeug; nie eine Ausnahme. */
  call(name: string, input: unknown, context: ToolContext): Promise<ToolStep>
}

/**
 * Das Register über `tools`. Gibt es einen Namen zweimal, gilt das erste: Die eigenen Werkzeuge stehen vorn und
 * werden von keinem MCP-Werkzeug verdeckt. Wirft ein Werkzeug (oder sein `apply`) doch, wird daraus `failed`.
 */
export function createToolRegistry(tools: readonly LocalTool[]): ToolRegistry {
  const byName = new Map<string, LocalTool>()
  for (const tool of tools) if (!byName.has(tool.name)) byName.set(tool.name, tool)
  return {
    list: () =>
      [...byName.values()].map(({ name, description, inputSchema, source, approval }) => ({
        name,
        description,
        inputSchema,
        source,
        approval
      })),
    async call(name, input, context) {
      const tool = byName.get(name)
      if (!tool) return refusedStep('unknown-tool')
      const step = await tool.call(input, context).catch(() => refusedStep('failed'))
      if (step.kind === 'result') return step
      return { ...step, apply: () => step.apply().catch((): ToolResult => ({ reason: 'failed' })) }
    }
  }
}
