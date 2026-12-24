/**
 * Die Werkzeuge für `tools/list` (vertrag.md: acht Kernwerkzeuge, der Katalog aus 13, get_docs aus 14 und
 * define_component aus 59): Beschreibung für den
 * Agenten (`shared/interactions/tool-descriptions.ts`) und das Eingabeschema, abgeleitet aus den Valibot-Schemas des
 * Vertrags. Was JSON Schema nicht ausdrückt (Marke, Prüffunktion), prüft das
 * Gateway beim Aufruf mit demselben Valibot-Schema.
 */
import { toJsonSchema } from '@valibot/to-json-schema'
import { INTERACTION_TOOLS, interactionInputSchemas, type InteractionTool } from '../../../shared/interactions/mcp'
import { contentFrame, TOOL_DESCRIPTIONS } from '../../../shared/interactions/tool-descriptions'

const schemaOf = (name: InteractionTool) =>
  toJsonSchema(interactionInputSchemas[name], {
    typeMode: 'input',
    errorMode: 'throw',
    ignoreActions: ['brand', 'check', 'safe_integer', 'iso_timestamp']
  })

function inputSchemaOf(name: InteractionTool) {
  const schema = schemaOf(name)
  if (name !== 'create_interaction' || !schema.properties) return schema
  return { ...schema, properties: { ...schema.properties, content: contentFrame } }
}

export const interactionToolDescriptors = INTERACTION_TOOLS.map((name) => ({
  name,
  description: TOOL_DESCRIPTIONS[name],
  inputSchema: inputSchemaOf(name)
}))
