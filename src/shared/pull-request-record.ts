/**
 * Die Akte eines Pull Requests (`.minimap/pull-requests/<id>.md`) lesen: Schema und Parser, rein aus dem Text. Das
 * Projekt-Kit bündelt dieses Modul (ADR 0055); darum weder Node-Module noch Texte aus `i18n/`. Geschrieben wird die
 * Akte in `src/main/pull-requests/records.ts` und von den Skills mit `scripts/lib/pr-record.mjs`.
 *
 * Gekoppelt mit GitHub trägt sie den Block `github`, mit Azure DevOps den Block `azure_devops` und Fassung 4 (ADR 0058):
 * Eine ältere Fassung von Minimap, die den Block nicht kennt, meldet sie dann als ungültig, statt sie für ungekoppelt zu
 * halten und lokal zu mergen. Aus demselben Grund macht ein ungültiger Block hier die ganze Akte ungültig.
 */
import * as v from 'valibot'
import { azureOriginOf, azurePullRequestUrl } from './azure-devops/origin'
import type { PrPlatform } from './pr-platform'
import { prStages, type PrDamage, type PullRequest } from './pull-requests'
import { isRecord } from './util/as-object'
import { MAX_HEAD, readYamlHead } from './yaml-head'

const words = v.array(v.string())
const nullable = v.nullish(v.string(), null)
/** Die Kennung eines Commits, wie sie im Block `azure_devops` steht. */
export const commitId = /^[0-9a-f]{40,64}$/i
const azureBlock = v.looseObject({
  /** `organisation/projekt/repository`; die Adresse entsteht nur daraus. */
  repository: v.pipe(
    v.string(),
    v.check((name) => azureOriginOf(name) !== undefined)
  ),
  number: v.pipe(v.number(), v.safeInteger(), v.minValue(1)),
  state: v.picklist(['open', 'closed', 'merged']),
  draft: v.boolean(),
  head_sha: v.nullable(v.pipe(v.string(), v.regex(commitId))),
  merged_at: v.exactOptional(v.string())
})
/** Der Block `azure_devops` im Kopf: was zum Wiederfinden nötig ist, dazu fremde Felder. */
export type AzureBlock = v.InferOutput<typeof azureBlock>

const fields = v.looseObject({
  schema_version: v.picklist([2, 3, 4]),
  id: v.pipe(v.string(), v.regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,255}$/)),
  title: v.string(),
  stage: v.nullish(v.picklist(prStages), null),
  owner: v.exactOptional(nullable),
  assignees: v.exactOptional(words),
  collaborators: v.optional(words, []),
  branch: nullable,
  base: nullable,
  arbeitsstand: nullable,
  blocked_by: v.optional(v.array(v.looseObject({ ref: v.string() })), []),
  github: v.nullish(
    v.looseObject({
      number: v.pipe(v.number(), v.integer(), v.minValue(1)),
      url: v.string(),
      state: v.string(),
      author: v.optional(v.string(), ''),
      head_sha: nullable,
      head_repository: nullable,
      draft: v.optional(v.boolean(), false),
      labels: v.optional(words, []),
      assignees: v.optional(words, []),
      merged_at: nullable
    }),
    null
  ),
  azure_devops: v.exactOptional(azureBlock),
  local_merged_at: nullable,
  // Zuletzt: So steht es beim Zurückschreiben, wo es stand, bevor das Schema es kannte.
  updated_at: v.fallback(nullable, null)
})
/** Fassung 4 heißt: gekoppelt mit Azure DevOps und nur damit. */
export const recordSchema = v.pipe(
  fields,
  v.check(({ schema_version, azure_devops, github }) =>
    schema_version === 4 ? azure_devops !== undefined && github === null : azure_devops === undefined
  )
)

const blockerKinds = ['pr', 'ticket', 'issue', 'other'] as const
const blockerSchema = v.object({
  ref: v.string(),
  kind: v.fallback(v.optional(v.picklist(blockerKinds), 'other'), 'other'),
  reason: v.fallback(nullable, null),
  since: v.fallback(nullable, null)
})
/** Ein Blocker der Akte. Was die Datei falsch oder nicht angibt, steht auf der Vorgabe (`other`, `null`). */
export type RecordBlocker = v.InferOutput<typeof blockerSchema>

const claimSchema = v.object({
  status: v.picklist(['open', 'claimed', 'released']),
  since: v.fallback(nullable, null),
  pending_assignees: v.fallback(v.optional(words, []), [])
})
/** Der Anspruch auf den Pull Request; `pending_assignees` wartet noch auf die Zuweisung bei GitHub. */
export type RecordClaim = v.InferOutput<typeof claimSchema>

/** Eine gelesene Akte. `meta` und `head` tragen den Kopf samt fremder Felder. */
export interface RecordContent {
  item: PullRequest
  meta: v.InferOutput<typeof recordSchema>
  /** Der Kopf, wie er in der Datei steht, ohne die Vorgaben des Schemas: Das Schreiben legt keine davon neu fest. */
  head: Readonly<Record<string, unknown>>
  /** Der Text des Kopfs, aus dem beim Schreiben die Kommentare kommen. */
  yaml: string
  sections: string
  body: string
  /** Die Blocker mit Art, Grund und Datum; `item.blockers` nennt nur die Verweise. */
  blockers: RecordBlocker[]
  claim: RecordClaim | null
  /** Das YAML im Kopf hat Fehler oder doppelte Schlüssel, etwa nach einem Konflikt beim Mergen; gelesen ist nur der Rest. */
  faultyYaml: boolean
  /** Der Kopf trägt das Feld `tickets` (remote-control/530): Es gilt allein, auch leer; ohne es gilt die Beschreibung. */
  listed?: true
  /** Warum niemand die Akte überschreibt, bis die Datei repariert ist (E290); fehlt bei einer Akte ohne Fehler. */
  damage?: RecordDamage
}
export type RecordDamage = Omit<PrDamage, 'file' | 'folder'>

/** Wer den PR anlegte und seine Labels stehen nicht im Datensatz; der Abgleich bringt sie. */
function azurePlatform({ repository, number, draft, head_sha }: AzureBlock): PrPlatform | null {
  const origin = azureOriginOf(repository)
  if (!origin) return null
  const url = azurePullRequestUrl(origin, number)
  return { kind: 'azure-devops', repository, number, url, draft, head: head_sha ?? '', labels: [], author: '' }
}

function platformOf({ github, azure_devops }: RecordContent['meta']): PrPlatform | null {
  if (azure_devops) return azurePlatform(azure_devops)
  return github && githubPlatform(github)
}

function githubPlatform(github: NonNullable<RecordContent['meta']['github']>): PrPlatform {
  const repo = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/\d+\/?$/i.exec(github.url)?.[1]
  return {
    kind: 'github',
    number: github.number,
    url: repo ? github.url : '',
    repository: repo ?? github.head_repository ?? '',
    draft: github.draft,
    head: github.head_sha ?? '',
    labels: github.labels,
    author: github.author
  }
}

function assignments(meta: RecordContent['meta']) {
  if (meta.github) return meta.github.assignees
  if (meta.schema_version === 2 && meta.owner) return [meta.owner]
  return meta.assignees ?? []
}

/** Die Ticketpfade unter `## Tickets` einer Beschreibung, jeder einmal. */
export function ticketsIn(body: string) {
  const section = body.match(/^## Tickets\s*$\n([\s\S]*?)(?=^## |(?![\s\S]))/m)?.[1] ?? ''
  const paths = section.matchAll(/(?:^|[\s(`])([\w.\-/]+\/issues\/[^\s`/]+\.md)(?=[\s)`]|$)/gm)
  return [...new Set(Array.from(paths, (match) => match[1]!))]
}

/** Die Features im Kopf; alles außer einer Liste von Namen gilt als nicht angegeben. */
function featuresIn({ features }: RecordContent['meta']): string[] | undefined {
  const names = v.safeParse(words, features)
  return names.success ? [...new Set(names.output.map((name) => name.trim()).filter(Boolean))] : undefined
}

/** Die verknüpften Tickets im Kopf, jeder Pfad einmal; `undefined`, wenn dort keine Liste von Pfaden steht. */
function listedIn({ tickets }: RecordContent['meta']): string[] | undefined {
  const paths = v.safeParse(words, tickets)
  return paths.success ? [...new Set(paths.output.map((path) => path.trim()).filter(Boolean))] : undefined
}
/** `tickets` steht da, ist aber keine Liste: Wer sie dann nach der Beschreibung schriebe, verlöre, was gemeint war. */
const unclearTickets = (meta: RecordContent['meta']): boolean => !!(meta['tickets'] ?? false) && !listedIn(meta)

const stateOf = (meta: RecordContent['meta']) => (meta.azure_devops ?? meta.github)?.state.toLowerCase()

/** Nur der lokale Git-Bestand darf einen Pfad liefern. Die Datei enthält ausschließlich den Verweis. */
function isMerged(meta: RecordContent['meta']) {
  return Boolean(meta.local_merged_at || meta.github?.merged_at || stateOf(meta) === 'merged')
}

/** Der Anspruch aus dem Kopf; fehlt er oder ist sein Status unbekannt: `null`. */
function claimOf(meta: RecordContent['meta']): RecordClaim | null {
  const claim = v.safeParse(claimSchema, meta['claim'])
  return claim.success ? claim.output : null
}

/** Ob in `kept` ein Schlüssel fehlt: Valibot lässt `constructor`, `prototype` und `__proto__` aus. */
function omits(read: unknown, kept: unknown): boolean {
  if (read === kept) return false
  if (Array.isArray(read)) return !Array.isArray(kept) || read.some((item, at) => omits(item, kept[at]))
  if (!isRecord(read)) return false
  return !isRecord(kept) || Object.keys(read).some((key) => !Object.hasOwn(kept, key) || omits(read[key], kept[key]))
}

/** Ob beim Schreiben etwas aus dem Kopf fehlte, das der Leser kennt: Schlüssel, Tags oder Zuweisungen, die nicht gelten. */
function losesFields(
  { document, data }: NonNullable<ReturnType<typeof readYamlHead>>,
  meta: RecordContent['meta']
): boolean {
  const assigned = assignments(meta)
  return (
    document.warnings.length > 0 ||
    unclearTickets(meta) ||
    omits(data, meta) ||
    (meta.assignees ?? []).some((name) => !assigned.includes(name))
  )
}

/** Der erste Fehler im Kopf mit seiner Zeile in der Datei. Auch ohne Fehler zählt, was beim Schreiben verloren ginge. */
function damageOf(
  head: NonNullable<ReturnType<typeof readYamlHead>>,
  yaml: string,
  meta: RecordContent['meta']
): RecordDamage | undefined {
  const { fault, lossy, document } = head
  if (!fault && !lossy && !losesFields(head, meta)) return undefined
  const at = fault?.at ?? document.warnings[0]?.pos[0]
  return { kind: fault?.kind ?? 'not-kept', ...(at !== undefined && { line: lineAt(yaml, at) }) }
}

/** Die Zeile der Datei zu einer Stelle im Kopf; ihre erste ist `---`. */
export const lineAt = (yaml: string, at: number): number => yaml.slice(0, at).split('\n').length + 1

/** Der Kopf als YAML und der Text darunter; `undefined` ohne Anfang oder Ende des Kopfs. */
export function recordParts(source: string): { yaml: string; text: string } | undefined {
  // Der letzte Umbruch gehört zum Kopf: Ohne ihn fehlte einem Wert mit `|+` am Ende eine Zeile.
  const parts = /^---\n([\s\S]+?\n)---\n([\s\S]*)$/.exec(source.replaceAll('\r\n', '\n'))
  return parts ? { yaml: parts[1]!, text: parts[2]! } : undefined
}

/** Der Kopf mit allem, was sich darin lesen ließ; `undefined`, wenn `readYamlHead` ihn ablehnt. */
export const recordHead = (yaml: string) => readYamlHead(yaml, { ignore: 'errors', maxLength: MAX_HEAD + 1 })

/** Beschreibung und behaltene Abschnitte aus dem Text unter dem Kopf. */
export function recordTexts(text: string): { body: string; sections: string } {
  const content = text
    .trim()
    .replace(/^# [^\n]*(?:\n+|$)/, '')
    .replace(/^`[a-zA-Z0-9._-]+` · [^\n]*\n+/, '')
  const split = content.search(/^## (?:Kommentare|Übergaben|Mitarbeit)(?: |$)/m)
  if (split < 0) return { body: content.trim(), sections: '' }
  return { body: content.slice(0, split).trim(), sections: content.slice(split) }
}

/**
 * Liest eine Akte der Fassung 2, 3 oder 4. Kein Kopf, einer, den `readYamlHead` ablehnt, oder ein Verstoß gegen das Schema:
 * `undefined`. Fehler im YAML übergeht der Leser; dann gilt, was sich lesen ließ, und `faultyYaml` und `damage`
 * sagen es.
 */
export function parseRecord(source: string): RecordContent | undefined {
  const parts = recordParts(source)
  if (!parts) return
  const head = recordHead(parts.yaml)
  if (!head || !isRecord(head.data)) return
  const parsed = v.safeParse(recordSchema, head.data)
  if (!parsed.success) return
  const meta = parsed.output
  const { body, sections } = recordTexts(parts.text)
  const merged = isMerged(meta)
  const updatedAt = Date.parse(meta.updated_at ?? '')
  const endedAt = Date.parse(meta.local_merged_at || meta.github?.merged_at || meta.azure_devops?.merged_at || '')
  const features = featuresIn(meta)
  const listed = listedIn(meta)
  const item: PullRequest = {
    id: meta.id,
    title: meta.title,
    stage: meta.stage,
    description: body,
    assignees: assignments(meta),
    contributors: meta.collaborators,
    branch: meta.branch,
    base: meta.base,
    contextId: meta.arbeitsstand,
    platform: platformOf(meta),
    merged,
    closed: merged || stateOf(meta) === 'closed',
    worktree: null,
    local: true,
    blockers: meta.blocked_by.map((b) => b.ref),
    tickets: listed ?? ticketsIn(body),
    ...(features && { features }),
    notes: [],
    favorite: false,
    approval: null,
    ...(!Number.isNaN(endedAt) && { endedAt }),
    ...(!Number.isNaN(updatedAt) && { updatedAt })
  }
  const blockers = meta.blocked_by.map((blocker) => v.parse(blockerSchema, blocker))
  const damage = damageOf(head, parts.yaml, meta)
  return {
    ...{
      meta,
      head: head.data,
      yaml: parts.yaml,
      item,
      sections,
      body,
      blockers,
      claim: claimOf(meta),
      faultyYaml: head.faulty
    },
    ...(listed && { listed: true as const }),
    ...(damage && { damage })
  }
}
