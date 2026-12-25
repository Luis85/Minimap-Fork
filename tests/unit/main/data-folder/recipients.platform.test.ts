/**
 * Wege, auf denen Minimap einem Agenten Dateitext ohne Werkzeugaufruf gibt (agenten-zugriff/65): Hier zählt der
 * Empfänger. Je Weg der Tabelle die gemeinsame Probe an der Funktion, die liest. Viele Wege weisen einen Verweis schon
 * selbst ab; dann belegt nur die Umgebung im Datenordner etwas über die Regel.
 */
import { describe, expect, it } from 'vitest'
import { projectSkills } from '@src/main/adapters/claude-native/project-skills'
import { systemPrompt } from '@src/main/adapters/ollama/prompt'
import { jsonReviews } from '@src/main/adapters/app-data/review-profile'
import { readAgentProfile } from '@src/main/agent-profiles'
import { openAgentJournal } from '@src/main/agents/journal'
import { featureOf, startingTicket } from '@src/main/autopilot/start-files'
import { reviewMaterial } from '@src/main/independent-review/review-material'
import { recordsIn } from '@src/main/pull-requests/files'
import { independentReview } from '@src/main/sessions/independent-review'
import { createAssignments } from '@src/main/workflow/assignment'
import { readTemplates } from '@src/main/workflow/templates'
import { createWorkflowFiles } from '@src/main/workflows/files'
import { defaultConfig } from '@src/shared/workflow/config'
import { readTicket } from '@src/shared/workflow/markdown'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import {
  dataFolderWorld,
  SECRET_NAME,
  SECRET_TEXT,
  type DataFolderWorld,
  type Situation
} from '@tests/files/data-folder-world'
import { probe, type ProbeEntry } from '@tests/support/data-folder-probe'
import { answeredRound, pilot, pilotAnswers } from '../interaction-frame/adoption-harness'
import { ticket as builtTicket } from '../../builders'
import { agentBench, answer, ROOT } from '../agents/runtime-bench.testutil'

const LIMIT = { timeout: 60_000 }
const config = defaultConfig(
  { inbox: 'Eingang', clarify: 'Klären', ready: 'Bereit', build: 'Bauen', verify: 'Nachprüfen', closed: 'Geschlossen' },
  'P',
  'F',
  'B'
)
const TICKET = '.scratch/bereich/issues/01-karte.md'
const TICKET_TEXT = `# 01: ${SECRET_NAME}\n\n**What to build:** ${SECRET_TEXT}\n\n**Type:** task\n\n**Status:** ready-for-agent\n`
const SPEC = '.scratch/bereich/spec.md'

const profile = `---\nschema_version: 1\nid: pruefung\nname: ${SECRET_NAME}\nactivation: addressed\nallowed_targets: [human:owner]\ncapability_profile: read-only\n---\n${SECRET_TEXT}\n`
const skill = `---\nname: probe\ndescription: Probe\n---\n${SECRET_TEXT}\n`
const record = `---\nschema_version: 3\nid: "pr-probe-3c4d5e6"\ntitle: "${SECRET_NAME}"\nstage: "design"\nassignees: []\ncollaborators: []\nblocked_by: []\narbeitsstand: "bereich"\nbranch: "feature/probe"\nbase: "main"\ncreated_at: "2026-12-01T08:00:00.000Z"\nupdated_at: "2026-12-02T08:00:00.000Z"\ngithub: null\n---\n\n# ${SECRET_NAME}\n`

const FIXED: readonly Situation[] = ['inside', 'link']
/** Diese Wege weisen jeden Verweis schon selbst ab. */
const NO_LINKS: readonly Situation[] = ['inside']
const way = (
  stored: Readonly<Record<string, string>>,
  call: (world: DataFolderWorld) => Promise<unknown>,
  situations: readonly Situation[] = FIXED
): ProbeEntry => ({ stored, situations, callers: ['recipient'], call })

const assignments = ({ files }: DataFolderWorld) =>
  createAssignments(files, jsonReviews(memoryAppData().appData), { head: async () => ({ reason: 'missing' }) })
const board = { readWorkflow: async () => ({}) } as never

/** Das Material einer unabhängigen Review: Die Fassung nennt der Auftraggeber, den Text liest Minimap. */
async function reviewed(world: DataFolderWorld) {
  const provider = fakeNativeProvider()
  const prompts: string[] = []
  provider.review = async ({ prompt }: { prompt: string }) => {
    prompts.push(prompt)
    return { reason: 'unavailable' }
  }
  const { dataFolder: _rule, ...raw } = world.files
  const entry = world.entry('quelle.md')
  const read = await raw.readText(world.environment, entry)
  const run = independentReview(
    () => provider,
    world.files,
    () => true
  )
  const outcome = await run(world.environment, {
    ...{ providerId: provider.id, model: 'm', brief: 'Prüfe', revision: 'head' },
    reads: [{ entry, version: 'version' in read ? read.version : '' }],
    allowed: () => true,
    signal: new AbortController().signal
  })
  return [outcome, prompts]
}

const WAYS: Readonly<Record<string, ProbeEntry>> = {
  'AGENTS.md im Systemprompt lokaler Modelle': way({ 'AGENTS.md': SECRET_TEXT }, async ({ files, environment }) =>
    // Den eigenen Arbeitsordner nennt der Prompt immer.
    (
      await systemPrompt(files, { cwd: environment, tools: [], writes: false } as never, catalogueTexts('de'))
    ).replaceAll(environment, '')
  ),
  'Projekt-Skills': way(
    { '.claude/skills/probe/SKILL.md': skill },
    async ({ files, environment }) => {
      const skills = projectSkills(environment, files)
      const listed = await skills.list()
      const version = 'versions' in listed ? listed.versions?.[0]?.version : undefined
      return [listed, await skills.resolve([{ kind: 'skill', id: 'probe', version: version ?? 'x' }] as never)]
    },
    NO_LINKS
  ),
  Agentenprofile: way(
    { '.minimap/agents/pruefung.md': profile },
    ({ files, environment }) => readAgentProfile(files, environment, 'pruefung'),
    NO_LINKS
  ),
  'Prompts eines Workflows': way(
    { [`.minimap/workflows/${SECRET_NAME}.bpmn`]: SECRET_TEXT },
    async ({ files, environment }) => {
      const workflows = createWorkflowFiles(files, environment)
      return [await workflows.list(), await workflows.read(`${SECRET_NAME}.bpmn`)]
    },
    NO_LINKS
  ),
  'Session-Vorlagen des Projekts': way(
    { [`.minimap/templates/${SECRET_NAME}.md`]: `---\ntitle: ${SECRET_NAME}\n---\n${SECRET_TEXT}\n` },
    ({ files, environment }) => readTemplates(files, { origin: 'repo', environmentPath: environment })
  ),
  'Einträge der Pull Requests': way(
    { '.minimap/pull-requests/pr-probe-3c4d5e6.md': record },
    ({ files, environment }) => recordsIn(files, environment)
  ),
  'Ticket für den Start des Autopiloten': way({ [TICKET]: TICKET_TEXT }, ({ files, environment, entry }) =>
    startingTicket(files, environment, undefined, entry(TICKET))
  ),
  'Titel aus spec.md': way({ [SPEC]: `# ${SECRET_NAME}\n`, [TICKET]: TICKET_TEXT }, ({ files, environment, entry }) =>
    featureOf(files, environment, config, readTicket(entry(TICKET), '# 01: Karte\n\n**Type:** task\n', 'h')!)
  ),
  'Auftrag mit seinen Quellen': way({ [TICKET]: TICKET_TEXT, [SPEC]: SECRET_TEXT }, async (world) => {
    const { environment, entry } = world
    const { readWorkflow: _read, ...state } = board as { readWorkflow: unknown }
    return assignments(world).view(
      { ...state, serially: async (run: () => unknown) => run() } as never,
      environment,
      config,
      entry(TICKET)
    )
  }),
  'Quellen einer unabhängigen Review': {
    ...way({ 'quelle.md': SECRET_TEXT }, reviewed),
    situations: ['above', 'inside', 'link']
  }
}

describe('Wege ohne Werkzeugaufruf bestehen die gemeinsame Probe', () => {
  it.each(Object.entries(WAYS))('%s', LIMIT, async (_name, entry) => {
    expect(await probe(entry)).toEqual([])
  })

  it('Chats und Journal eines Agenten', LIMIT, async () => {
    const bench = agentBench()
    bench.runtime.environmentOpened(ROOT)
    const settle = async () => {
      for (let turn = 0; turn < 400; turn++) await Promise.resolve()
    }
    await settle()
    bench.write('frage-1', SECRET_TEXT, 'chat-1')
    await settle()
    bench.turns.at(-1)?.finish(answer(SECRET_TEXT))
    await settle()
    const [path, bytes] = [...bench.files.contents()].find(([name]) => name.endsWith('.jsonl'))!
    const [, agent = '', , name = ''] = path.replace('.minimap/', '').replace('.jsonl', '').split('/')
    const open = way(
      { [path]: new TextDecoder().decode(bytes) },
      async ({ files, environment }) => {
        const journal = await openAgentJournal(files, environment, agent, name)
        return 'reason' in journal ? journal : [journal.world, SECRET_NAME]
      },
      NO_LINKS
    )
    expect(await probe(open)).toEqual([])
    bench.runtime.dispose()
  })

  it('Diff einer unabhängigen Review: Eine gesperrte Datei fehlt im Material, die übrigen bleiben', LIMIT, async () => {
    const world = await dataFolderWorld('above', { [`${SECRET_NAME}.ts`]: 'x' }, { beside: { 'a.ts': 'x' } })
    try {
      const file = { path: 'a.ts', added: 1, deleted: 0, change: 'modified' as const, from: null }
      const secret = world.entry(`${SECRET_NAME}.ts`)
      const details = {
        ...{ ok: true, head: 'a'.repeat(40), uncommitted: [], locked: false, ahead: 1, behind: 0, commits: [] },
        // Auch ein alter Name zählt: Umbenannt aus dem Datenordner.
        files: [file, { ...file, path: secret }, { ...file, path: 'neu.ts', from: secret }],
        fileCount: 3
      }
      const diff = async ({ file: path }: { file: string }) => ({
        hunks: [{ header: '@@', lines: [{ kind: 'added' as const, old: null, new: 1, text: `Inhalt von ${path}` }] }],
        binary: false
      })
      const material = await reviewMaterial(
        world.environment,
        builtTicket({ worktree: '/baum' }),
        { sources: [], criteria: ['fertig'], sections: [] } as never,
        {
          reviewRead: async () => ({ details, diff }) as never,
          closed: async (path) => world.rule.closedInRepository(world.environment, path, { kind: 'recipient' })
        }
      )
      expect(material?.brief).toContain('Inhalt von a.ts')
      expect(material?.brief).not.toContain(SECRET_NAME)
      expect(material?.brief).not.toContain('neu.ts')
    } finally {
      await world.dispose()
    }
  })
})

describe('Übernahme einer Antwort in ein Dokument', () => {
  const adopted = (stored: string): ProbeEntry => ({
    stored: { [stored]: `# ${SECRET_TEXT}\n` },
    callers: ['recipient'],
    async call(world) {
      const { adoption, interaction } = await answeredRound(
        world.environment,
        { path: world.entry(stored) },
        world.files,
        pilot,
        pilotAnswers
      )
      const preview = await adoption.preview(interaction(), 1)
      const fileVersion = 'reason' in preview ? null : preview.fileVersion
      const written = await adoption.adopt(interaction(), { version: 1, fileVersion } as never)
      // Den Pfad im Verweis nannte der Agent selbst; die Antwort darf ihn nicht bestätigen.
      return [preview, written]
    }
  })

  it('zeigt für ein gesperrtes Ziel keinen Diff und schreibt nichts', LIMIT, async () => {
    expect(await probe(adopted('docs/spec.md'))).toEqual([])
  })

  it('antwortet wie für ein Ziel außerhalb: unauthorized', LIMIT, async () => {
    const world = await dataFolderWorld('above', { 'docs/spec.md': '# Spec\n' })
    try {
      const { adoption, interaction } = await answeredRound(
        world.environment,
        { path: world.entry('docs/spec.md') },
        world.files,
        pilot,
        pilotAnswers
      )
      expect(await adoption.preview(interaction(), 1)).toMatchObject({ reason: 'unauthorized' })
    } finally {
      await world.dispose()
    }
  })
})
