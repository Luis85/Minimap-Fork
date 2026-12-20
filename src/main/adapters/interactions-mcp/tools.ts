/**
 * Die Werkzeuge für `tools/list` (vertrag.md: acht Kernwerkzeuge und der Katalog aus 13): Beschreibung für den
 * Agenten und das Eingabeschema, abgeleitet aus den Valibot-Schemas des
 * Vertrags. Was JSON Schema nicht ausdrückt (Marke, Prüffunktion), prüft das
 * Gateway beim Aufruf mit demselben Valibot-Schema.
 */
import { toJsonSchema } from '@valibot/to-json-schema'
import { INTERACTION_TOOLS, interactionInputSchemas, type InteractionTool } from '../../../shared/interactions/mcp'
import { CONTENT_TYPES } from '../../../shared/interactions/mcp-results'

const DESCRIPTIONS: Readonly<Record<InteractionTool, string>> = {
  get_capabilities: 'Purposes, modes, levels, limits and tools this Minimap supports. Call once before the first page.',
  create_interaction:
    'Ask in the current Minimap session. For a choice send requestKey and content {type:"choice",question,options:[{id,label},…]}; the answer event payload is {optionId}. To combine several inputs send {type:"compose",title,children:[…]} with leaves {kind:"choice"|"ranking"|"slider",id,label,…}, {kind:"text",id,label,singleLine?,optional?}, {kind:"many"|"single",id,label,options:[{id,label}]} (value: chosen ids, or one id), {kind:"compare",id,label,versions:[{id,label,text},{id,label,text}]} (value: the chosen version id) and {kind:"steps",id,steps:[{id,label,children:[leaves]}]}; the answer payload has one value per leaf id. To show local data add {kind:"data",id,title,columns:[{key,label,kind:"text"|"number",unit?}],rows:[{rowId,cells,evidence?:{sourceId,revision?,location?,line?,excerpt?}}],sources:[{sourceId,label,revision?,path?}],chart?:{label,value}} at the top level next to at least one leaf (path relative to the project root): table, chart and evidence share one dataset, it adds no answer value, and a comment on a row arrives as a feedback event {anchor:"<data id>/<rowId>",comment}. To plan a day send {type:"budget",minutes,tasks:[{id,label,minutes}]}; the payload is {minutes,taskIds} in the order the user chose. To agree on the scope of a task send {type:"scope",subject}; the payload is {include,exclude,acceptance} as text and grants nothing. {type:"sources",options:[{id,label,detail?}]} answers {sourceIds}, {type:"bug",subject,platforms:[{id,label}]} answers {platformId,steps,expected,actual}, {type:"handoff",subject} answers {result,open,next,owner}; none of them grants access or sends anything. To compare style directions on the same sample content send {type:"style",subject,directions:[{id,label,layout:"dashboard"|"editorial"|"ledger",palette:"ink"|"paper"|"mint",typeface:"sans"|"serif"|"mono",density:"normal"|"airy"|"compact"},…]} (at least two); the payload is {directionId,layout,palette,typeface,density,locked:[property names],target:"page"|"heading"|"chart"|"figures",comment?}, a preference that changes no file. To weigh alternatives send {type:"matrix",criteria:[{id,label,weight 0-5}],variants:[{id,label,scores:[0-5 per criterion in order]}]}; the user picks any variant, not necessarily the top one, and the payload is {variantId,weights:[{id,weight}]} with one weight per criterion. To review several suggestions send {type:"batch",items:[{id,label}]}; the payload is {decisions:[{id,action:"accept"|"defer"|"reject"}]} once per id, an intent only that writes no files. To show a C4 architecture send {type:"architecture",title,revision,elements:[{id,label,kind,description,technology?,parent?,source?:"src/…:line",ref?}],relations:[{id,from,to,label,protocol}],views:[{id,kind,title,scope?,environment?,members,links}]}; it is an informational report: viewing and navigating send nothing and it needs no answer. To compare contract changes and their consumers send {type:"api",endpoint,changes:[{id,before,after,clients:[names]}]} (before/after as text, clients may be empty: no known consumers, not proof of compatibility); the payload is {policy:"preserve"|"version"|"defer",changeIds:[all change ids],note} (note may be empty), an intent that changes no contract and calls no endpoint. To publish findings of one revision send {type:"report",title,revision,findings:[{id,text,source:"path:line"|unverified:true,revision?,excerpt?,impact?,uncertainty?,next?}],checks?:[{id,requirement,test?,result?:"passed"|"failed"|"skipped",findingIds?}]} (mode informational, the default): it never waits, raises no counter and has no answer; name each source or mark the claim unverified, a check without a test stays unchecked. To propose a new column send {type:"database",tables:[{id,label,columns?:[{name,type,primaryKey?,references?:{tableId,column}}]},…],targetTableId?,rows} (at least two tables; rows = existing rows of the target table; with columns or targetTableId only the given keys and references are shown and the new name must not be a column of the target, otherwise every table has primary key id, the first gets the column and the others reference its id); the payload is {tableId,column,type:"TEXT"|"INTEGER",required,fill} with fill "" or 0 for a required column and null otherwise, a proposal only: no SQL runs and no database is contacted. To explore retry timing send {type:"failure",service,attemptMs 1-60000,recoveryMs 0-600000} (synthetic values; Minimap only computes the timeline and never waits or connects); the payload is {strategy:"retry",retries,pauseMs} or {strategy:"abort"|"cache"}, retries and pauseMs only with retry. To choose test areas after a change send {type:"impact",nodes:[{id,label,uses:[ids it uses]}]} (every id in uses must be a node, cycles are fine); the user picks the changed node and test areas among the nodes that use it directly or indirectly, and the payload is {rootId,testIds} with reachable ids only, possibly affected and not a confirmed failure, an intent that starts no tests. To propose permissions send {type:"access",roles:[{id,label}],resources:[{id,label}]} (unique ids; the full answer must fit one event, about 30×30 cells); the payload is {grants:[{roleId,resourceId,access:"none"|"read"|"write"}] with every role and resource once, reason} (default none; any level above none needs a reason), a plan only that grants nothing and changes no configuration. Reuse the key on retry. With waitMs (0 to 30000) the first answer may come back directly; pending means wait_for_response with the same cursor, never ask twice.',
  update_interaction:
    'Publish a new version of your interaction, based on the version you showed (baseVersion): either a full content, or sections:[{sectionId,content}] to replace only objects with that unique id (a leaf, step, option or data node) and keep the rest; the result is checked like a full content. The user keeps inputs the new version still accepts; changed parts are marked for review. A changed version needs a new confirmation. The user can restore an earlier version as a new one; then your baseVersion is stale (conflict) and get_state shows the current version.',
  wait_for_response:
    'Wait up to waitMs (at most 30000) for the next released event after afterSequence. Returns the event, or pending with an unchanged cursor. pending does not end the question. Reading confirms nothing: after you processed the event, call get_response with ackThrough set to its sequence, or the user keeps seeing the answer as not delivered.',
  get_response:
    'Read all released events after afterSequence in order. Always set ackThrough to the last sequence you processed without gaps; only that marks answers as delivered to you.',
  get_state: 'The released state of your interaction: version, revision, state and last sequence.',
  list_interactions: 'Your own visible interactions, optionally by state, one page at a time.',
  close_interaction:
    'Close your interaction with a reason from the fixed catalog. Closing never means the user agreed.',
  list_templates:
    'Search the local catalog of standard templates by the user\'s goal, e.g. {query:"self-test on the API"} or {goal:"decision"|"quiz"|"report"}. Each hit names its use case, what you get back and whether this Minimap can create it now (available); with a query the best hit is recommended. No model call.',
  get_template:
    'Read one template by id and exact version: example content, the fields data may replace, the return value with an example payload and a ready create_from_template call.',
  create_from_template:
    'Create an interaction from a template: requestKey, id, version and optional data. Without data the example is used; with data the listed fields are taken only from data, the others stay. The same checks and keys as create_interaction apply; errors point into /data. Returns what create_interaction returns plus the template id and version.',
  get_docs:
    'Documentation for this contract version, one part at a time: quickstart, events, components, quick/<type> (content schema and payload), security, examples (one runnable call per level quick, compose, custom) and skill (when to offer a page, which level, visual quality). Without path the list of paths. Read only what you need.'
}

const schemaOf = (name: InteractionTool) =>
  toJsonSchema(interactionInputSchemas[name], {
    typeMode: 'input',
    errorMode: 'throw',
    ignoreActions: ['brand', 'check', 'safe_integer', 'iso_timestamp']
  })

/**
 * Das kleine Schema des Kurzformats prüft nur den gemeinsamen Rahmen: `content`
 * ist ein Objekt mit einem der umgesetzten Typen. Die volle Form je Typ und die
 * Fachregeln prüft der Server beim Aufruf (`readContent`, `quick/index.ts`);
 * ein anderer Typ ist dort `unsupported`, nicht ein Formfehler.
 */
const contentFrame = {
  type: 'object',
  required: ['type'],
  properties: { type: { enum: [...CONTENT_TYPES] } },
  additionalProperties: true
}

function inputSchemaOf(name: InteractionTool) {
  const schema = schemaOf(name)
  if (name !== 'create_interaction' || !schema.properties) return schema
  return { ...schema, properties: { ...schema.properties, content: contentFrame } }
}

export const interactionToolDescriptors = INTERACTION_TOOLS.map((name) => ({
  name,
  description: DESCRIPTIONS[name],
  inputSchema: inputSchemaOf(name)
}))
