/**
 * Der Dienst „Anforderungen importieren“ (workflow-board/76) über dem echten Auflöser, ohne Fenster: Wer hält eine
 * Quelle, wann ist sie frei, und wer darf schreiben. Quelle im Speicher, Basisordner echt im Temp-Ordner.
 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import type { ServiceCaller } from '@src/main/ports/environment-services'
import type { MarkdownSource } from '@src/main/ports/markdown-source'
import type { ImportProgress, RequirementsImport } from '@src/main/ports/requirements-import'
import type { AbsolutePath } from '@src/shared/brands'
import type { ImportMapping } from '@src/shared/workflow/import/mapping'
import { memoryImportPlanner } from '@tests/fakes/import-planner'
import { memoryMarkdownSource } from '@tests/fakes/markdown-source'
import { importParts, servicesWithImport } from '@tests/fakes/requirements-import'
import { environment, useWorkflowEnvironment } from './workflow.testutil'

useWorkflowEnvironment()

const OWNER: ServiceCaller = { kind: 'owner' }
const feature = (title: string) => `---\ntype: Feature\ntitle: ${title}\n---\n`
const A = { holder: 'fenster-a', source: '/a' }
const B = { holder: 'fenster-b', source: '/a' }

function setup(wrap: (source: MarkdownSource) => MarkdownSource = (source) => source) {
  const tree: Record<string, string> = { '/a/Suche.md': feature('Suche'), '/b/Ausleihe.md': feature('Ausleihe') }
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
  const opened = async (ref: typeof A) => {
    const answer = await as(OWNER, (imports) => imports.open(ref))
    if ('reason' in answer) throw new Error(answer.reason)
    return answer.mapping
  }
  const run = (ref: typeof A, mapping: ImportMapping) => as(OWNER, (imports) => imports.run(ref, mapping))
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
    expect(await as(OWNER, (imports) => imports.open({ ...A, source: '/fehlt' }))).toEqual({ reason: 'missing' })
    expect(planner).toMatchObject({ opened: 1, released: 0 })
    await opened({ ...A, source: '/b' })
    expect(planner).toMatchObject({ opened: 1, released: 1 })
    const reads = source.reads
    await as(OWNER, (imports) => imports.preview({ ...A, source: '/b' }, mapping))
    expect(source.reads).toBe(reads)
    await as(OWNER, async (imports) => imports.release(A.holder))
    expect(planner.opened).toBe(0)
  })

  it('auch eine Vorschau mit einem anderen Pfad ersetzt die erste Quelle', async () => {
    const { planner, as, opened } = setup()
    const mapping = await opened(A)
    expect(await as(OWNER, (imports) => imports.preview({ ...A, source: '/b' }, mapping))).toMatchObject({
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
      else await as(OWNER, async (imports) => imports.release(A.holder))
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
    await as(OWNER, async (imports) => imports.release(A.holder))
    expect(planner.opened).toBe(1)
    await opened(A)
    await run(A, mapping)
    expect(planner.opened).toBe(1)
    const reads = source.reads
    await as(OWNER, (imports) => imports.preview(B, mapping))
    expect(source.reads).toBe(reads)
  })

  it('zwei gleichzeitige Vorschauen nach dem Import lesen einmal und gelingen beide', async () => {
    const { planner, source, as, opened, run } = setup()
    const mapping = await opened(A)
    await run(A, mapping)
    const both = await Promise.all([1, 2].map(() => as(OWNER, (imports) => imports.preview(A, mapping))))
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
    await as(OWNER, async (imports) => imports.release(A.holder))
    checking.open()
    expect(await first).toMatchObject({ result: { failed: [] } })
    expect(planner.opened).toBe(0)
  })
})

describe('eine Quelle, die sich zwischen Vorschau und Import ändert', () => {
  it('zeigt ihr Pfad inzwischen in den Basisordner, schreibt der Import nichts', async () => {
    const { links, as, opened, run } = setup()
    const mapping = await opened(A)
    await as(OWNER, (imports) => imports.preview(A, mapping))
    links['/a'] = join(environment, '.scratch')
    expect(await run(A, mapping)).toEqual({ reason: 'overlaps' })
    expect(await readdir(environment)).not.toContain('.scratch')
  })

  it('geschrieben wird, was die Vorschau zeigte, nicht der neue Inhalt', async () => {
    const { tree, as, opened, run } = setup()
    const mapping = await opened(A)
    expect(await as(OWNER, (imports) => imports.preview(A, mapping))).toMatchObject({ features: 1 })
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
  expect(seen).toEqual([{ holder: A.holder, done: 1, total: 1 }])
  expect(JSON.stringify(seen)).not.toContain('/a')
  expect(log.error).toHaveBeenCalledOnce()
  watching.dispose()
  await run(B, mapping)
  expect(seen).toHaveLength(1)
  end.abort()
})

const others = [{ kind: 'external' }, { kind: 'minimap-agent' }, { kind: 'plugin', id: 'uhr' }] as const
const orders = others.flatMap((other) => [
  { other, kind: other.kind, first: OWNER },
  { other, kind: other.kind, first: other }
])
it.each(orders)('nur der Besitzer öffnet eine Quelle, $kind nie, zuerst $first.kind', async ({ other, first }) => {
  const { source, planner, as, opened } = setup()
  const mapping = await opened({ ...A, holder: 'vorher' })
  const refused = { reason: 'owner-only' }
  // Auch innerhalb der Umgebung und auch mit dem Halter des Besitzers.
  const inside = { ...A, source: join(environment, 'quelle') }
  for (const caller of [first, first === OWNER ? other : OWNER, first]) {
    if (caller === OWNER) {
      await opened(A)
      expect(await as(OWNER, (imports) => imports.preview(A, mapping))).toMatchObject({ features: 1 })
      continue
    }
    const before = { reads: source.reads, opened: planner.opened }
    for (const ref of [A, inside]) {
      expect(await as(caller, (imports) => imports.open(ref))).toEqual(refused)
      expect(await as(caller, (imports) => imports.survey(ref, mapping.fields))).toEqual(refused)
      expect(await as(caller, (imports) => imports.preview(ref, mapping))).toEqual(refused)
      expect(await as(caller, (imports) => imports.run(ref, mapping))).toEqual(refused)
    }
    await as(caller, async (imports) => imports.release(A.holder))
    expect({ reads: source.reads, opened: planner.opened }).toEqual(before)
  }
})

it('Port, Dienst und Schritte kennen weder Verbindung noch Fenster', async () => {
  for (const file of [
    'ports/requirements-import.ts',
    'workflow/import-service.ts',
    'workflow/import-sources.ts',
    'workflow/import-steps.ts'
  ]) {
    const text = await readFile(join(process.cwd(), 'src/main', file), 'utf8')
    expect(text, file).not.toMatch(/\b(?:Connection|WindowConnection|WindowPart|scopeOf|publish)\b|page\//)
  }
})
