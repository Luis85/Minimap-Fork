/**
 * `minimap token create | list | revoke | grant` in der CLI (agenten-zugriff/35, ADR 0059): verwaltet die Client-Tokens an
 * der lokalen Tür, auf demselben Bestand wie das Fenster. Wie `minimap stop` geht das nur an einem Terminal und nicht mit
 * einem Token je Session; geprüft wird das hier, vor jeder Frage an den Kern.
 *
 * - `create` schreibt auf stdout genau das Token, damit `$(minimap token create …)` geht; Name, Ordner und Stufe stehen
 *   auf stderr. Mit `--json` steht das Token nur in `result.token`.
 * - `revoke` und `grant` nehmen `--name`, bei gleichen Namen dazu `--folder`, oder `--client=<Kennung>` aus `list`. Passen
 *   mehrere, ändert sich nichts (`ambiguous-name`), und die Kandidaten stehen auf stderr. Das Token selbst nimmt kein
 *   Befehl an: Es stünde in der Prozessliste und im Verlauf der Shell.
 * - Kommt die Ausgabe von `create` nicht an, nennt stderr den Befehl, der das ungesehene Token widerruft (`lost`).
 */
import { realpath } from 'node:fs/promises'
import { resolve } from 'node:path'
import * as v from 'valibot'
import { clientIdSchema, type ClientId } from '../../shared/agent-api/caller'
import { clientTokenNameSchema } from '../../shared/agent-api/caller-tokens'
import { CLI_SWITCHES, scan, type CliOutput } from '../../shared/agent-api/cli-face'
import {
  createdTokenSchema,
  tokenEntrySchema,
  tokenFolderSchema,
  tokenLevelSchema,
  tokenListSchema,
  type TokenCommand,
  type TokenRow
} from '../../shared/agent-api/client-token-frames'
import { doorReplyOfAsked, doorTokenRequest, refusedReply, type DoorReply } from '../../shared/agent-api/door-frames'
import type { OwnReason } from '../../shared/agent-api/own-commands'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import type { AgentDoorClient } from '../ports/agent-api-door'
import { ownOutput, terminalRefusal, type Words } from './own-command'

interface TokenRun {
  /** Die Argumente ab `token`. */
  argv: readonly string[]
  env: Readonly<Record<string, string | undefined>>
  cwd: string
  interactive?: boolean | undefined
  platform: PathPlatform
}

/** Je Befehl seine Flags neben `--json` und `--help`, und sein Aufruf in der Hilfe. */
const VERBS = {
  create: { flags: ['name', 'folder', 'level'], usage: '--folder <path> --name <name> [--level see]' },
  list: { flags: [], usage: '' },
  revoke: { flags: ['name', 'folder', 'client'], usage: '(--name <name> [--folder <path>] | --client=<id>)' },
  grant: {
    flags: ['name', 'folder', 'client', 'level'],
    usage: '(--name <name> [--folder <path>] | --client=<id>) [--level see]'
  }
} as const satisfies Record<string, { flags: readonly Flag[]; usage: string }>
type Verb = keyof typeof VERBS

/** `control` liest auch die CLI, um es mit seinem eigenen Grund abzulehnen. */
const FLAGS = {
  name: clientTokenNameSchema,
  folder: tokenFolderSchema,
  client: clientIdSchema,
  level: tokenLevelSchema
}
type Flag = keyof typeof FLAGS
type Values = { [F in Flag]?: v.InferOutput<(typeof FLAGS)[F]> | undefined }

type Line = { verb: Verb; values: Values } | { help: true } | { wrong: readonly string[] }

const isVerb = (word: string | undefined): word is Verb => word !== undefined && Object.hasOwn(VERBS, word)

/** Die Flags, die fehlen oder nicht zusammengehen: `create` braucht beide, die anderen genau eine Angabe, welches Token. */
function mismatched(verb: Verb, has: (flag: Flag) => boolean): Flag[] {
  if (verb === 'list') return []
  if (verb === 'create') return (['name', 'folder'] as const).filter((flag) => !has(flag))
  if (has('name') === has('client')) return ['name', 'client']
  return has('client') && has('folder') ? ['folder'] : []
}

/** Die Kommandozeile; `wrong` nennt nur Flags, die es gibt, nie einen Wert oder ein fremdes Wort. */
function readLine({ words, options, body, broken }: ReturnType<typeof scan>): Line {
  if (options.has('help') || (words.length === 1 && options.size === 0)) return { help: true }
  const verb = words[1]
  if (broken || body !== undefined || words.length !== 2 || !isVerb(verb)) return { wrong: [] }
  const flags: readonly Flag[] = VERBS[verb].flags
  const given = [...options.keys()].filter((name) => name !== 'json')
  if (!given.every((name) => flags.some((flag) => flag === name))) return { wrong: [] }
  const read = v.safeParse(v.partial(v.object(FLAGS)), Object.fromEntries(options))
  const wrong = new Set<string>(read.issues?.map((issue) => String(issue.path?.[0]?.key)))
  if (options.has('json') && options.get('json') !== true) wrong.add('json')
  for (const flag of mismatched(verb, (name) => options.has(name))) wrong.add(flag)
  if (!read.success || wrong.size > 0) return { wrong: [...wrong].map((name) => `--${name}`) }
  return { verb, values: read.output }
}

/** Steuer- und Formatzeichen eines Namens oder Ordners wären im Terminal Befehle. */
const shown = (text: string): string => text.replaceAll(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '\uFFFD')

/** Dieselben Zeichen in einer Zeile JSON als Escape: Der Wert bleibt, das Terminal deutet sie nicht. */
const escaped = (json: string): string =>
  json.replaceAll(/[\p{Cf}\p{Zl}\p{Zp}]/gu, (found) =>
    Array.from({ length: found.length }, (_, at) => `\\u${found.charCodeAt(at).toString(16).padStart(4, '0')}`).join('')
  )

const columnsOf = (row: TokenRow, words: Words): string[] => [
  row.client,
  shown(row.name),
  shown(row.folder),
  shown(row.hint),
  words.token.levels[row.level]
]

/** Je Token eine Zeile: Kennung, Name, Ordner, gekürztes Token, Stufe. */
function tableOf(rows: readonly TokenRow[], words: Words): string {
  const lines = rows.map((row) => columnsOf(row, words))
  const widths = [0, 1, 2, 3].map((at) => Math.max(0, ...lines.map((line) => line[at]?.length ?? 0)))
  return lines.map((line) => `${line.map((text, at) => text.padEnd(widths[at] ?? 0)).join('  ')}\n`).join('')
}

const said = (word: string, row: TokenRow, words: Words): string =>
  `${word}: ${[shown(row.name), shown(row.folder), words.token.levels[row.level]].join(' · ')}\n`

function helpOf(words: Words): string {
  const usages = Object.entries(VERBS).map(([verb, { usage }]) =>
    ['  minimap token', verb, usage, '[--json]'].filter(Boolean).join(' ')
  )
  return `${[`${words.usage}:`, ...usages, '', words.token.help, words.token.note, '', words.steps].join('\n')}\n`
}

/** Führt einen Befehl aus. `door`: die Tür des Profils, nie die aus `MINIMAP_AGENT_DOOR`. */
export async function runToken(door: AgentDoorClient, run: TokenRun, words: Words): Promise<CliOutput> {
  const scanned = scan(run.argv, (name) => CLI_SWITCHES.has(name))
  const json = scanned.options.get('json') === true
  const refuse = (reason: OwnReason | 'invalid-input' | 'operation-failed', fields: readonly string[] = []) =>
    ownOutput(refusedReply(reason), json, words, fields)
  const ask = async (command: TokenCommand): Promise<DoorReply> =>
    doorReplyOfAsked(await door.ask(doorTokenRequest(command)))

  /** Gibt eine Antwort aus: einen Grund und `--json` als Hülle, sonst `text` aus dem gelesenen Ergebnis. */
  function output<S extends v.GenericSchema<unknown, { server: 'on' | 'off' }>>(
    reply: DoorReply,
    schema: S,
    text: (result: v.InferOutput<S>) => { stdout?: string; stderr?: string; lost?: string }
  ): CliOutput {
    if (!reply.ok) return ownOutput(reply, json, words)
    const read = v.safeParse(schema, reply.result)
    if (!read.success) return refuse('operation-failed')
    const { stdout = '', stderr = '', lost } = text(read.output)
    if (json) {
      const said = ownOutput(reply, true, words)
      return { ...said, stdout: escaped(String(said.stdout)), ...(lost && { lost }) }
    }
    const off = read.output.server === 'off' ? `${words.reasons['server-disabled'] ?? 'server-disabled'}\n` : ''
    return { stdout, stderr: `${stderr}${off}`, exitCode: 0, ...(lost && { lost }) }
  }

  /** Die Kennung zu `--name` und `--folder`, oder die Ausgabe, die sagt, warum es keine gibt. */
  async function clientNamed(name: string, folder: string | undefined): Promise<ClientId | CliOutput> {
    const reply = await ask({ list: {} })
    const read = v.safeParse(tokenListSchema, reply.ok ? reply.result : undefined)
    if (!read.success) return reply.ok ? refuse('operation-failed') : ownOutput(reply, json, words)
    // Gespeichert ist der Ordner in kanonischer Form; einen gelöschten nennt nur noch der Pfad selbst.
    const path = folder === undefined ? undefined : resolve(run.cwd, folder)
    const canonical = path && (await realpath(path).catch(() => path))
    const found = read.output.tokens.filter(
      (row) => row.name === name && (!canonical || sameFolder(row.folder, canonical, run.platform))
    )
    const [only] = found
    if (!only) return refuse('not-found')
    if (found.length === 1) return only.client
    const refused = refuse('ambiguous-name')
    return { ...refused, stderr: `${refused.stderr}${tableOf(found, words)}` }
  }

  const line = readLine(scanned)
  if ('help' in line) return { stdout: helpOf(words), stderr: '', exitCode: 0 }
  if ('wrong' in line) return refuse('invalid-input', line.wrong)
  const refusal = terminalRefusal(run)
  if (refusal) return refuse(refusal)
  const { verb, values } = line
  const { name = '', folder, level } = values
  if (level === 'control') return refuse('level-too-high')
  if (verb === 'list')
    return output(await ask({ list: {} }), tokenListSchema, ({ tokens }) => ({
      stdout: tokens.length > 0 ? tableOf(tokens, words) : `${words.none}\n`
    }))
  if (verb === 'create') {
    const created = await ask({ create: { name, folder: resolve(run.cwd, folder ?? '.'), level } })
    return output(created, createdTokenSchema, ({ token, ...row }) => ({
      stdout: `${token}\n`,
      stderr: said(words.token.created, row, words),
      lost: `${words.token.lost(row.client)}\n`
    }))
  }
  const client = values.client ?? (await clientNamed(name, folder))
  if (typeof client !== 'string') return client
  const done = await ask(verb === 'revoke' ? { revoke: { client } } : { grant: { client, level } })
  // Am Namen findet es niemand mehr: Es steht nicht mehr in der Liste.
  if (!done.ok && done.reason === 'revoke-not-saved') {
    const refused = ownOutput(done, json, words)
    return { ...refused, stderr: `${refused.stderr}${words.token.again(client)}\n` }
  }
  return output(done, tokenEntrySchema, (row) => ({ stdout: said(words.token[DONE[verb]], row, words) }))
}

const DONE = { revoke: 'revoked', grant: 'granted' } as const
