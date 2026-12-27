/**
 * Der Dienst „Anforderungen importieren“ (workflow-board/76) über dem echten Auflöser, ohne Fenster: Wer hält eine
 * Quelle, wann ist sie frei, und wer darf schreiben. Quelle im Speicher, Basisordner echt im Temp-Ordner.
 */
import { credentialFilesDefault } from '@src/shared/credential-files'
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { realPlaces } from '@src/main/adapters/node-files/real-places'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createDataFolder } from '@src/main/data-folder'
import type { ServiceCaller } from '@src/main/ports/environment-services'
import type { MarkdownSource } from '@src/main/ports/markdown-source'
import type { ImportProgress, RequirementsImport } from '@src/main/ports/requirements-import'
import type { AbsolutePath, ConnectionId } from '@src/shared/brands'
import { pathPlatformFor } from '@src/shared/path-containment'
import { defaultImportFields, type ImportMapping } from '@src/shared/workflow/import/mapping'
import { LOCAL_TEMPLATES_FOLDER, serializeTemplate } from '@src/shared/workflow/templates'
import { memoryImportPlanner } from '@tests/fakes/import-planner'
import { memoryMarkdownSource } from '@tests/fakes/markdown-source'
import { importParts, servicesWithImport } from '@tests/fakes/requirements-import'
import { environment, useWorkflowEnvironment } from './workflow.testutil'

useWorkflowEnvironment()

const OWNER: ServiceCaller = { kind: 'owner' }
const feature = (title: string) => `---\ntype: Feature\ntitle: ${title}\n---\n`
const windowNamed = (id: string) => ({ kind: 'owner', window: id as ConnectionId }) as const
/** Wer welche Quelle öffnet: Zwei Fenster sind zwei Halter. */
const A = { caller: windowNamed('fenster-a'), source: '/a' }
const B = { caller: windowNamed('fenster-b'), source: '/a' }

function setup(
  wrap: (source: MarkdownSource) => MarkdownSource = (source) => source,
  more: Record<string, string> = {}
) {
  const tree: Record<string, string> = {
    ...{ '/a/Suche.md': feature('Suche'), '/b/Ausleihe.md': feature('Ausleihe') },
    ...more
  }
  const links: Record<string, string | null> = {}
  const source = memoryMarkdownSource(tree, links)
  const planner = memoryImportPlanner()
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
  const parts = importParts(environmentFiles, { markdownSource: wrap(source), importPlanner: planner, log })
  let open: AbsolutePath[] = [environment]
  const services = servicesWithImport(parts, () => open)
  const as = async <R>(caller: ServiceCaller, run: (imports: RequirementsImport) => Promise<R>) => {
    const answer = await services.use('requirementsImport', { caller, environment }, run)
    return answer as Exclude<typeof answer, { reason: 'environment-not-open' | 'extension-off' }>
  }
  const opened = async ({ caller, source: from }: typeof A) => {
    const answer = await as(caller, (imports) => imports.open(from))
    if ('reason' in answer) throw new Error(answer.reason)
    return answer.mapping
  }
  const run = ({ caller, source: from }: typeof A, mapping: ImportMapping) =>
    as(caller, (imports) => imports.run(from, mapping))
  const show = (paths: AbsolutePath[]) => {
    open = paths
    services.environmentClosed()
  }
  return { tree, links, source, planner, parts, log, services, as, opened, run, show }
}

/** Ein Versprechen, das der Test selbst einlöst. */
function gate() {
  let open = (): void => undefined
  const passed = new Promise<void>((resolve) => (open = resolve))
  return { open: () => open(), passed }
}

const specs = async () => (await readdir(join(environment, '.scratch'))).toSorted()

describe('was der Planer hält', () => {
  it('nach dem Import nichts mehr; ein zweiter Lauf liest die Quelle neu und gibt sie wieder frei', async () => {
    const { planner, source, opened, run } = setup()
    const mapping = await opened(A)
    expect(planner.opened).toBe(1)
    expect(await run(A, mapping)).toMatchObject({ result: { failed: [] }, root: '.scratch' })
    expect(planner.opened).toBe(0)
    expect(source.reads).toBe(1)
    expect(await run(A, mapping)).toMatchObject({ result: { created: [] } })
    expect(source.reads).toBe(2)
    expect(planner.opened).toBe(0)
  })

  it('öffnet derselbe Halter eine andere Quelle, nichts mehr von der ersten; scheitert das, bleibt sie', async () => {
    const { planner, source, as, opened } = setup()
    const mapping = await opened(A)
    expect(await as(A.caller, (imports) => imports.open('/fehlt'))).toEqual({ reason: 'missing' })
    expect(planner).toMatchObject({ opened: 1, released: 0 })
    await opened({ ...A, source: '/b' })
    expect(planner).toMatchObject({ opened: 1, released: 1 })
    const reads = source.reads
    await as(A.caller, (imports) => imports.preview('/b', mapping))
    expect(source.reads).toBe(reads)
    await as(A.caller, async (imports) => imports.release())
    expect(planner.opened).toBe(0)
  })

  it('auch eine Vorschau mit einem anderen Pfad ersetzt die erste Quelle', async () => {
    const { planner, as, opened } = setup()
    const mapping = await opened(A)
    expect(await as(A.caller, (imports) => imports.preview('/b', mapping))).toMatchObject({
      features: 1
    })
    expect(planner).toMatchObject({ opened: 1, released: 1 })
  })

  it('endet die Umgebung, nichts mehr, auch nicht, was mehrere Halter hatten', async () => {
    const { planner, opened, show } = setup()
    await opened(A)
    await opened(B)
    expect(planner.opened).toBe(2)
    show([])
    expect(planner.opened).toBe(0)
  })

  it('endet die Umgebung oder der Halter, während die Quelle gelesen wird, ist sie danach frei', async () => {
    for (const end of ['umgebung', 'halter'] as const) {
      const reading = gate()
      const { planner, services, as, opened, show } = setup((source) => ({
        ...source,
        readMarkdown: async (...args) => {
          await reading.passed
          return source.readMarkdown(...args)
        }
      }))
      const opening = opened(A)
      if (end === 'umgebung') show([])
      else await as(A.caller, async (imports) => imports.release())
      reading.open()
      await opening
      expect(planner, end).toMatchObject({ opened: 0, released: 1 })
      services.dispose()
    }
  })

  it('zwei Halter derselben Quelle geben einander nichts frei', async () => {
    const { planner, source, as, opened, run } = setup()
    const mapping = await opened(A)
    await opened(B)
    await as(A.caller, async (imports) => imports.release())
    expect(planner.opened).toBe(1)
    await opened(A)
    await run(A, mapping)
    expect(planner.opened).toBe(1)
    const reads = source.reads
    await as(B.caller, (imports) => imports.preview(B.source, mapping))
    expect(source.reads).toBe(reads)
  })

  it('zwei gleichzeitige Vorschauen nach dem Import lesen einmal und gelingen beide', async () => {
    const { planner, source, as, opened, run } = setup()
    const mapping = await opened(A)
    await run(A, mapping)
    const both = await Promise.all([1, 2].map(() => as(A.caller, (imports) => imports.preview(A.source, mapping))))
    expect(both.filter((answer) => 'reason' in answer)).toEqual([])
    expect(source.reads).toBe(2)
    expect(planner.opened).toBe(1)
  })
})

describe('ein Import je Umgebung', () => {
  /** Ein Dienst, dessen Import vor dem Schreiben wartet, bis der Test ihn weiterlässt. */
  function waiting() {
    const checking = gate()
    let wait = false
    const s = setup((source) => ({
      ...source,
      realFolder: async (path) => {
        if (wait) await checking.passed
        return source.realFolder(path)
      }
    }))
    return { ...s, checking, hold: () => void (wait = true) }
  }

  it('ein zweiter Halter ist währenddessen busy und danach nicht mehr', async () => {
    const { opened, run, checking, hold } = waiting()
    const mapping = await opened(A)
    await opened(B)
    hold()
    const first = run(A, mapping)
    expect(await run(B, mapping)).toEqual({ reason: 'busy' })
    checking.open()
    expect(await first).toMatchObject({ result: { failed: [] } })
    expect(await run(B, mapping)).toMatchObject({ result: { created: [] } })
  })

  it('nach einem Grund und nach einem Fehler ist niemand mehr busy; die Quelle bleibt für den nächsten Versuch', async () => {
    const { links, parts, planner, opened, run } = setup()
    const mapping = await opened(A)
    links['/a'] = null
    expect(await run(A, mapping)).toEqual({ reason: 'failed' })
    delete links['/a']
    const read = vi.spyOn(parts.boardConfig, 'read').mockImplementationOnce(() => {
      throw new Error('Platte weg')
    })
    await expect(run(A, mapping)).rejects.toThrow('Platte weg')
    read.mockRestore()
    expect(planner).toMatchObject({ opened: 1, released: 0 })
    expect(await run(A, mapping)).toMatchObject({ result: { failed: [] } })
    expect(planner.opened).toBe(0)
  })

  it('endet die Umgebung während des Laufs, ist die Quelle sofort frei; busy gilt, bis er wirklich vorbei ist', async () => {
    const { planner, opened, run, show, checking, hold } = waiting()
    const mapping = await opened(A)
    hold()
    const first = run(A, mapping)
    await vi.waitFor(() => expect(planner.opened).toBe(1))
    show([])
    expect(planner.opened).toBe(0)
    show([environment])
    expect(await run(B, mapping)).toEqual({ reason: 'busy' })
    checking.open()
    // Der Plan stand noch nicht: Es wurde nichts geschrieben.
    expect(await first).toEqual({ reason: 'failed' })
    expect(await readdir(environment)).not.toContain('.scratch')
    expect(await run(B, mapping)).toMatchObject({ result: { failed: [] } })
    expect(planner.opened).toBe(0)
  })

  it('gibt der Halter seine Quelle während des Laufs frei, schreibt der Import zu Ende', async () => {
    const { planner, as, opened, run, checking, hold } = waiting()
    const mapping = await opened(A)
    hold()
    const first = run(A, mapping)
    await as(A.caller, async (imports) => imports.release())
    checking.open()
    expect(await first).toMatchObject({ result: { failed: [] } })
    expect(planner.opened).toBe(0)
  })
})

describe('eine Quelle, die sich zwischen Vorschau und Import ändert', () => {
  it('zeigt ihr Pfad inzwischen in den Basisordner, schreibt der Import nichts', async () => {
    const { links, as, opened, run } = setup()
    const mapping = await opened(A)
    await as(A.caller, (imports) => imports.preview(A.source, mapping))
    links['/a'] = join(environment, '.scratch')
    expect(await run(A, mapping)).toEqual({ reason: 'overlaps' })
    expect(await readdir(environment)).not.toContain('.scratch')
  })

  it('geschrieben wird, was die Vorschau zeigte, nicht der neue Inhalt', async () => {
    const { tree, as, opened, run } = setup()
    const mapping = await opened(A)
    expect(await as(A.caller, (imports) => imports.preview(A.source, mapping))).toMatchObject({ features: 1 })
    tree['/a/Suche.md'] = feature('Etwas anderes')
    await run(A, mapping)
    const [folder] = await specs()
    expect(await readFile(join(environment, '.scratch', String(folder), 'spec.md'), 'utf8')).toContain('Suche')
    expect(await specs()).toHaveLength(1)
  })
})

it('den Fortschritt bekommt jeder, der zuhört, auch wer nicht startete; einer, der wirft, stört den Import nicht', async () => {
  const { services, log, opened, run } = setup()
  const mapping = await opened(A)
  const seen: ImportProgress[] = []
  const end = new AbortController()
  const target = { caller: { kind: 'external' } as const, environment }
  const observer = services.until(end.signal, 'requirementsImport', target)
  if ('reason' in observer) throw new Error(observer.reason)
  observer.watch(() => {
    throw new Error('kaputt')
  })
  const watching = observer.watch((progress) => seen.push(progress))
  expect(await run(A, mapping)).toMatchObject({ result: { failed: [] } })
  expect(seen).toEqual([{ done: 1, total: 1 }])
  expect(JSON.stringify(seen)).not.toContain('/a')
  expect(log.error).toHaveBeenCalledOnce()
  watching.dispose()
  await run(B, mapping)
  expect(seen).toHaveLength(1)
  end.abort()
})

const others = [
  { kind: 'external', client: 'skript' },
  { kind: 'minimap-agent', agentId: 'pruefer' },
  { kind: 'plugin', id: 'uhr' }
] as unknown as readonly ServiceCaller[]
const orders = others.flatMap((other) => [
  { other, kind: other.kind, first: OWNER },
  { other, kind: other.kind, first: other }
])
it.each(orders)('von draußen öffnet nur der Besitzer eine Quelle, $kind nie, zuerst $first.kind', async (row) => {
  const { other, first } = row
  const { links, source, planner, as, opened } = setup()
  const mapping = await opened(A)
  const refused = { reason: 'outside-scope' }
  // Ein Verweis in der Umgebung, der nach draußen zeigt, und ein Pfad, den es nicht gibt.
  links[join(environment, 'verweis')] = '/a'
  const outside = [A.source, '/gibt-es-nicht', join(environment, '..'), join(environment, 'verweis')]
  for (const caller of [first, first === OWNER ? other : OWNER, first]) {
    if (caller === OWNER) {
      expect(await as(OWNER, (imports) => imports.preview(A.source, mapping))).toMatchObject({ features: 1 })
      continue
    }
    const before = { reads: source.reads, opened: planner.opened }
    for (const path of outside) {
      expect(await as(caller, (imports) => imports.open(path)), path).toEqual(refused)
      expect(await as(caller, (imports) => imports.survey(path, mapping.fields))).toEqual(refused)
      expect(await as(caller, (imports) => imports.preview(path, mapping))).toEqual(refused)
      expect(await as(caller, (imports) => imports.run(path, mapping))).toEqual(refused)
    }
    await as(caller, async (imports) => imports.release())
    expect({ reads: source.reads, opened: planner.opened }).toEqual(before)
  }
})

it.each(others)(
  'aus der Umgebung und ihren Worktrees importiert auch $kind; gehalten wird dabei nur die Quelle des Fensters',
  async (other) => {
    const { links, planner, parts, as, opened } = setup(undefined, {
      [join(environment, 'docs/Suche.md')]: feature('Suche'),
      '/baum/docs/Ausleihe.md': feature('Ausleihe')
    })
    parts.worktreesOf = async () => ['/baum']
    await opened(A)
    for (const path of [join(environment, 'docs'), '/baum/docs']) {
      const answer = await as(other, (imports) => imports.open(path))
      if ('reason' in answer) throw new Error(answer.reason)
      expect(answer.read.files).toHaveLength(1)
      expect(planner.opened).toBe(1)
    }
    await as(A.caller, async (imports) => imports.release())
    expect(planner.opened).toBe(0)
    // Zeigt der Ordner inzwischen nach draußen, geht auch ein zweiter Aufruf nicht mehr.
    links['/baum/docs'] = '/b'
    expect(await as(other, (imports) => imports.survey('/baum/docs', defaultImportFields))).toEqual({
      reason: 'outside-scope'
    })
  }
)

it.each(others)('$kind rechnet bei jedem Aufruf mit den Dateien von jetzt und hält danach nichts', async (other) => {
  const note = join(environment, 'docs/Suche.md')
  const { tree, planner, source, as } = setup(undefined, { [note]: feature('Suche') })
  const docs = join(environment, 'docs')
  const first = await as(other, (imports) => imports.open(docs))
  if ('reason' in first) throw new Error(first.reason)
  expect(first.survey.withoutType).toBe(0)
  tree[note] = '# Ohne Typ'
  expect(await as(other, (imports) => imports.survey(docs, defaultImportFields))).toMatchObject({
    survey: { withoutType: 1 }
  })
  expect(await as(other, (imports) => imports.preview(docs, first.mapping))).toMatchObject({ features: 0 })
  tree[note] = feature('Neu')
  expect(await as(other, (imports) => imports.run(docs, first.mapping))).toMatchObject({ result: { failed: [] } })
  expect(await specs()).toEqual(['neu'])
  expect(source.reads).toBe(4)
  expect(planner).toMatchObject({ opened: 0, released: 4 })
})

it('endet die Umgebung, während ein anderer als der Besitzer liest, ist seine Quelle danach frei', async () => {
  const reading = gate()
  const docs = join(environment, 'docs')
  const { planner, as, show } = setup(
    (source) => ({
      ...source,
      readMarkdown: async (...args) => {
        await reading.passed
        return source.readMarkdown(...args)
      }
    }),
    { [`${docs}/Suche.md`]: feature('Suche') }
  )
  const opening = as(others[0]!, (imports) => imports.survey(docs, defaultImportFields))
  show([])
  reading.open()
  expect(await opening).toEqual({ reason: 'failed' })
  expect(planner).toMatchObject({ opened: 0, released: 1 })
})

it('mit neuen Epics schreibt jeder Aufrufer dieselbe Konfiguration, auch wer die lokalen Vorlagen nicht sieht', async () => {
  const profile = await realpath(await mkdtemp(join(tmpdir(), 'minimap-import-profil-')))
  onTestFinished(() => rm(profile, { recursive: true, force: true }))
  const template = { name: 'Eigen', description: '', defaults: [], prompt: 'Text', entries: ['ticket' as const] }
  await mkdir(join(profile, LOCAL_TEMPLATES_FOLDER), { recursive: true })
  await writeFile(join(profile, LOCAL_TEMPLATES_FOLDER, 'eigen.md'), serializeTemplate(template))
  const dataFolder = createDataFolder({
    ...{
      places: realPlaces,
      platform: pathPlatformFor(process.platform),
      personalFiles: [],
      credentialFiles: credentialFilesDefault
    },
    ...{ folder: profile as AbsolutePath, sandboxes: join(profile, 'Sandboxes') as AbsolutePath }
  })
  const docs = join(environment, 'docs')
  const config = join(environment, '.minimap/workflow.json')
  await mkdir(join(environment, '.minimap'), { recursive: true })
  const written = []
  for (const caller of [OWNER, ...others]) {
    await writeFile(config, JSON.stringify({ version: 1, prompt: 'Alt' }))
    await rm(join(environment, '.scratch'), { recursive: true, force: true })
    const { parts, as } = setup(undefined, { [`${docs}/Welt.md`]: '---\ntype: Epic\n---\n' })
    parts.files = { ...environmentFiles, dataFolder }
    parts.appFiles = { file: (...names: string[]) => join(profile, ...names) as AbsolutePath }
    const ran = await as(caller, async (imports) => {
      const opened = await imports.open(docs)
      return 'reason' in opened ? opened : imports.run(docs, opened.mapping)
    })
    expect(ran, caller.kind).toMatchObject({ result: { epics: ['welt'], failed: [] } })
    written.push(await readFile(config, 'utf8'))
  }
  // Eine Vorlage bietet „ticket“ an: Der alte Prompt ist keine Quelle mehr und verschwindet, bei jedem.
  expect(written[0]).not.toContain('Alt')
  expect(new Set(written).size).toBe(1)
})

it('Port, Dienst und Schritte kennen weder Verbindung noch Fenster', async () => {
  for (const file of [
    'ports/requirements-import.ts',
    'workflow/import-service.ts',
    'workflow/import-sources.ts',
    'workflow/import-steps.ts'
  ]) {
    const text = await readFile(join(process.cwd(), 'src/main', file), 'utf8')
    expect(text, file).not.toMatch(/\b(?:Connection|WindowConnection|WindowPart|scopeOf)\b|page\/publish/)
  }
})

it('Minimaps Datenordner und Dateien mit Zugangsdaten in der Quelle liest nur der Besitzer', async () => {
  const { parts, as } = setup(undefined, {
    [join(environment, 'docs/Suche.md')]: feature('Suche'),
    [join(environment, 'docs/profil/geheim.md')]: feature('Geheim'),
    [join(environment, 'docs/tief/Tresor-1.md')]: feature('Tresor')
  })
  const folder = join(environment, 'docs/profil') as AbsolutePath
  await mkdir(folder, { recursive: true })
  const dataFolder = createDataFolder({
    ...{ places: realPlaces, platform: pathPlatformFor(process.platform), personalFiles: [] },
    credentialFiles: () => ({ patterns: ['tresor*.md'], exceptions: [] }),
    ...{ folder, sandboxes: join(folder, 'Sandboxes') as AbsolutePath }
  })
  parts.files = { ...environmentFiles, dataFolder }
  const read = async (caller: ServiceCaller, source: string) => {
    const answer = await as(caller, (imports) => imports.open(source))
    return 'reason' in answer ? answer.reason : answer.read.files.map(({ path }) => path)
  }
  const docs = join(environment, 'docs')
  expect(await read(OWNER, docs)).toEqual(['Suche.md', 'profil/geheim.md', 'tief/Tresor-1.md'])
  for (const other of others) {
    expect(await read(other, docs), other.kind).toEqual(['Suche.md'])
    expect(await read(other, folder)).toBe('outside-scope')
  }
})
