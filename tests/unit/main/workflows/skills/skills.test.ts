/**
 * Workflows als Skill-Ordner (workflows/31, ADR 0035) gegen den Fake des Ports der Umgebungsdateien:
 * Zustand je Ziel, Schreiben nur gegen den gezeigten Stand, Rücknahme bei einem Fehler, Entfernen nur mit
 * Marker, Umbenennen nur auf Anfrage. Außerhalb der eigenen Ordner bleibt jede Datei Byte für Byte.
 */
import { describe, expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { SkillStatus, SkillTargetStatus, SkillWriteResult } from '@src/shared/workflows/skill/install'
import { createWorkflowSkills } from '@src/main/workflows/skills'
import { memoryFiles, type MemoryFiles } from '@tests/fakes/memory-files'
import lang from '../../../../../fixtures/workflows/skill/lang/definition.json'
import dienste from '../../../../../fixtures/workflows/skill/dienste/definition.json'

const ROOT = absolutePath('/projekt')
const NAME = 'grosses-review'
const MUTATING = ['writeText', 'update', 'createExclusive', 'makeFolder', 'remove', 'removeEmptyFolder']

/** Dateien anderer, die nach jedem Schritt Byte für Byte gleich bleiben. */
const OTHERS = {
  '.claude/settings.json': '{ "permissions": {} }\n',
  '.claude/skills/eigener/SKILL.md': '---\nname: eigener\ndescription: "Von Hand."\n---\n\nText\n',
  '.agents/README.md': 'Notizen\r\n',
  'AGENTS.md': '# Agenten\n'
}

type Definition = Record<string, unknown>

interface Options {
  entries?: Record<string, string>
  /** Ein Aufruf des Ports, der scheitern soll (Methode, Eintrag). */
  fail?: (method: string, entry: string) => boolean
  /** Ein Eintrag, der als Verweis erscheint. */
  link?: string
}

/** Der Fake, hinter einem Wrapper, der Fehler und Verweise einspielt und schreibende Aufrufe zählt. */
function wrap(files: MemoryFiles, options: Options, calls: string[]): MemoryFiles {
  return new Proxy(files, {
    get(target, property, receiver) {
      const value: unknown = Reflect.get(target, property, receiver)
      if (typeof value !== 'function') return value
      const method = String(property)
      return (...args: unknown[]) => {
        const entry = String(args[1])
        if (MUTATING.includes(method)) calls.push(`${method} ${entry}`)
        if (options.fail?.(method, entry)) return Promise.resolve({ reason: 'denied' })
        if (method === 'kind' && entry === options.link) return Promise.resolve('link')
        const result = (value as (...all: unknown[]) => unknown).apply(target, args)
        return method === 'list' ? linked(result, entry, options.link) : result
      }
    }
  })
}

/** `list` meldet den Eintrag `link` als Verweis, wie der Node-Adapter. */
async function linked(result: unknown, folder: string, link: string | undefined): Promise<unknown> {
  const entries = await result
  if (!Array.isArray(entries)) return entries
  return entries.map((item: { name: string }) => (`${folder}/${item.name}` === link ? { ...item, kind: 'link' } : item))
}

function setup(options: Options = {}) {
  const raw = memoryFiles({ ...OTHERS, ...options.entries })
  const calls: string[] = []
  const files = wrap(raw, options, calls)
  let definition: Definition | undefined = { ...lang }
  const skills = createWorkflowSkills({ files, published: async () => definition }, ROOT)
  const request = { id: 'wf-lang', version: '3', language: 'de' as const }
  const text = (path: string) => {
    const bytes = raw.contents().get(path)
    return bytes && new TextDecoder().decode(bytes)
  }
  const others = () => Object.fromEntries(Object.keys(OTHERS).map((path) => [path, text(path)]))
  const own = (prefix: string) => [...raw.contents().keys()].filter((path) => path.startsWith(prefix)).sort()
  return {
    raw,
    calls,
    skills,
    request,
    text,
    others,
    own,
    publish: (next: Definition | undefined) => {
      definition = next
    },
    state: async (over: Partial<typeof request> = {}) => targets(await skills.status({ ...request, ...over }))
  }
}

function targets(status: SkillStatus): Record<string, SkillTargetStatus> {
  if ('reason' in status) throw new Error(status.reason)
  return Object.fromEntries(status.targets.map((target) => [target.target, target]))
}

const tokens = (state: Record<string, SkillTargetStatus>, only?: string) =>
  Object.values(state)
    .filter((target) => !only || target.target === only)
    .map(({ target, token }) => ({ target, token }))

const results = (result: SkillWriteResult) => {
  if ('reason' in result) throw new Error(result.reason)
  return Object.fromEntries(result.results.map((item) => [item.target, 'ok' in item ? 'ok' : item.reason]))
}

describe('Zustand', () => {
  it('ohne Ordner: nicht eingerichtet in beiden Zielen, mit dem Diff aller Dateien, ohne zu schreiben', async () => {
    const { state, calls, others } = setup()
    const before = others()
    const { claude, agents } = await state()
    expect(claude?.status).toEqual({ state: 'missing' })
    expect(agents?.status).toEqual({ state: 'missing' })
    expect(claude?.folder).toBe(NAME)
    expect(agents?.changes.map((change) => [change.path, change.change])).toEqual([
      ['SKILL.md', 'added'],
      ['references/gruendliches-review.md', 'added']
    ])
    expect(claude?.errors).toEqual([])
    expect(calls).toEqual([])
    expect(others()).toEqual(before)
  })

  it('eine fremde Fassung gleichen Namens ohne Marker ergibt den eigenen Grund, und nichts wird geschrieben', async () => {
    const foreign = { [`.agents/skills/${NAME}/SKILL.md`]: '---\nname: grosses-review\n---\nvon Hand\n' }
    const { state, skills, request, raw, calls } = setup({ entries: foreign })
    const now = await state()
    expect(now['agents']?.status).toEqual({ state: 'foreign', reason: 'unmarked' })
    expect(now['agents']?.changes).toEqual([])
    expect(now['agents']?.removes).toEqual([])
    const snapshot = new Map(raw.contents())
    const result = await skills.write({ ...request, replace: true, targets: tokens(now, 'agents') })
    expect(results(result)).toEqual({ agents: 'foreign' })
    const removed = await skills.remove({
      id: 'wf-lang',
      replace: true,
      targets: [{ target: 'agents', folder: NAME, token: now['agents']!.removeToken }]
    })
    expect(results(removed)).toEqual({ agents: 'foreign' })
    expect(raw.contents()).toEqual(snapshot)
    expect(calls).toEqual([])
  })

  it('ein Verweis auf dem Weg sperrt das Ziel (fremd, Grund link)', async () => {
    const { state } = setup({ link: '.claude' })
    expect((await state())['claude']?.status).toEqual({ state: 'foreign', reason: 'link' })
  })

  it('ohne gültige Fassung (archiviert, gelöscht): not-published, eigene Ordner bleiben entfernbar', async () => {
    const { state, skills, request, publish, own } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state(), 'agents') })
    publish(undefined)
    const status = await skills.status(request)
    if (!('removable' in status)) throw new Error('removable fehlt')
    expect(status.reason).toBe('not-published')
    expect(status.removable).toMatchObject([
      { target: 'agents', folder: NAME, removes: ['SKILL.md', 'references/gruendliches-review.md'] }
    ])
    const targets = status.removable.map(({ target, folder, removeToken }) => ({ target, folder, token: removeToken }))
    expect(results(await skills.remove({ id: 'wf-lang', replace: false, targets }))).toEqual({ agents: 'ok' })
    expect(own('.agents/skills/')).toEqual([])
  })
})

describe('Schreiben', () => {
  it('schreibt zwei echte Kopien, danach aktuell; alles andere bleibt Byte für Byte', async () => {
    const { state, skills, request, own, others, text } = setup()
    const before = others()
    const result = await skills.write({ ...request, replace: false, targets: tokens(await state()) })
    expect(results(result)).toEqual({ claude: 'ok', agents: 'ok' })
    expect(own(`.claude/skills/${NAME}/`)).toEqual([
      `.claude/skills/${NAME}/SKILL.md`,
      `.claude/skills/${NAME}/references/gruendliches-review.md`
    ])
    expect(own(`.agents/skills/${NAME}/`)).toHaveLength(2)
    expect(text(`.agents/skills/${NAME}/SKILL.md`)).toContain('minimap-workflow: "wf-lang"')
    expect(others()).toEqual(before)
    const after = await state()
    expect(after['claude']?.status).toEqual({ state: 'current' })
    expect(after['agents']?.status).toEqual({ state: 'current' })
    expect(after['agents']?.changes).toEqual([])
  })

  it('nur die Kopie unter .claude/skills/ eines Workflows mit Wirkung bekommt disable-model-invocation', async () => {
    const { skills, publish, text } = setup()
    publish({ ...dienste })
    const request = { id: 'wf-dienste', version: '3', language: 'de' as const }
    const now = targets(await skills.status(request))
    await skills.write({ ...request, replace: false, targets: tokens(now) })
    expect(text('.claude/skills/release-vorbereiten/SKILL.md')).toContain('disable-model-invocation: true')
    expect(text('.agents/skills/release-vorbereiten/SKILL.md')).not.toContain('disable-model-invocation')
    expect(targets(await skills.status(request))['claude']?.status).toEqual({ state: 'current' })
  })

  it('hat sich der Ordner seit dem Diff geändert, kommt file-changed, und nichts wird geschrieben', async () => {
    const { state, skills, request, raw, publish } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state()) })
    publish({ ...lang, version: '4', name: 'Großes Review' })
    const shown = await state({ version: '4' })
    const reference = `.agents/skills/${NAME}/references/gruendliches-review.md`
    await raw.writeText(ROOT, reference as never, 'von Hand\n', 'any')
    const snapshot = new Map(raw.contents())
    const result = await skills.write({ ...request, version: '4', replace: true, targets: tokens(shown, 'agents') })
    expect(results(result)).toEqual({ agents: 'file-changed' })
    expect(raw.contents()).toEqual(snapshot)
  })

  it('auch eine andere Sprache als im gezeigten Diff ist file-changed', async () => {
    const { state, skills, request } = setup()
    const shown = await state()
    const result = await skills.write({ ...request, language: 'en', replace: false, targets: tokens(shown) })
    expect(results(result)).toEqual({ claude: 'file-changed', agents: 'file-changed' })
  })

  it('abweichend wird nur mit Bestätigung ersetzt', async () => {
    const { state, skills, request, raw, text } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state()) })
    const reference = `.agents/skills/${NAME}/references/gruendliches-review.md`
    await raw.writeText(ROOT, reference as never, 'von Hand\n', 'any')
    const changed = await state()
    expect(changed['agents']?.status).toEqual({ state: 'modified', reason: 'edited' })
    expect(changed['claude']?.status).toEqual({ state: 'current' })
    const refused = await skills.write({ ...request, replace: false, targets: tokens(changed, 'agents') })
    expect(results(refused)).toEqual({ agents: 'skill-modified' })
    expect(text(reference)).toBe('von Hand\n')
    const replaced = await skills.write({ ...request, replace: true, targets: tokens(changed, 'agents') })
    expect(results(replaced)).toEqual({ agents: 'ok' })
    expect((await state())['agents']?.status).toEqual({ state: 'current' })
  })

  it('eine neuere Fassung: veraltet, Aktualisieren entfernt nicht mehr erzeugte Dateien', async () => {
    const { state, skills, request, publish, own } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state()) })
    const short = {
      ...lang,
      version: '4',
      nodes: (lang.nodes as Definition[]).map((node) => ({ ...node, settings: {} }))
    }
    publish(short)
    const next = await state({ version: '4' })
    expect(next['agents']?.status).toEqual({ state: 'outdated', installed: '3' })
    expect(next['agents']?.changes.map((change) => change.change)).toContain('removed')
    expect(results(await skills.write({ ...request, version: '4', replace: false, targets: tokens(next) }))).toEqual({
      claude: 'ok',
      agents: 'ok'
    })
    expect(own(`.agents/skills/${NAME}/`)).toEqual([`.agents/skills/${NAME}/SKILL.md`])
    expect((await state({ version: '4' }))['agents']?.status).toEqual({ state: 'current' })
  })
})

describe('Fehler beim Schreiben', () => {
  it('ein Fehler im zweiten Ziel lässt es unverändert und das erste vollständig', async () => {
    const fail = (method: string, entry: string) =>
      method === 'createExclusive' && entry.startsWith('.agents/skills/' + NAME + '/references')
    const { state, skills, request, raw, own, others } = setup({ fail })
    const before = others()
    const result = await skills.write({ ...request, replace: false, targets: tokens(await state()) })
    expect(results(result)).toEqual({ claude: 'ok', agents: 'write-failed' })
    expect(own('.agents/skills/')).toEqual([])
    expect([...raw.folders()].filter((folder) => folder.startsWith('.agents/'))).toEqual([])
    expect(own(`.claude/skills/${NAME}/`)).toHaveLength(2)
    expect(others()).toEqual(before)
    const after = await state()
    expect(after['claude']?.status).toEqual({ state: 'current' })
    expect(after['agents']?.status).toEqual({ state: 'missing' })
  })

  it('beim Aktualisieren stellt ein Fehler die alten Bytes wieder her', async () => {
    let failing = false
    const fail = (method: string, entry: string) => failing && method === 'remove' && entry.includes('/references/')
    const { state, skills, request, publish, raw } = setup({ fail })
    await skills.write({ ...request, replace: false, targets: tokens(await state(), 'claude') })
    const snapshot = new Map(raw.contents())
    publish({ ...lang, version: '4', nodes: (lang.nodes as Definition[]).map((node) => ({ ...node, settings: {} })) })
    failing = true
    const result = await skills.write({
      ...request,
      version: '4',
      replace: false,
      targets: tokens(await state({ version: '4' }), 'claude')
    })
    expect(results(result)).toEqual({ claude: 'write-failed' })
    expect(raw.contents()).toEqual(snapshot)
  })
})

describe('Entfernen', () => {
  it('löscht nur Ordner mit Marker, in jedem gewählten Ziel; leere Elternordner bleiben', async () => {
    const { state, skills, request, own, raw, others } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state()) })
    const before = others()
    const now = await state()
    expect(now['claude']?.removes).toEqual(['SKILL.md', 'references/gruendliches-review.md'])
    const removal = Object.values(now).map(({ target, folder, removeToken }) => ({
      target,
      folder,
      token: removeToken
    }))
    expect(results(await skills.remove({ id: 'wf-lang', replace: false, targets: removal }))).toEqual({
      claude: 'ok',
      agents: 'ok'
    })
    expect(own(`.claude/skills/${NAME}/`)).toEqual([])
    expect(own(`.agents/skills/${NAME}/`)).toEqual([])
    expect(raw.folders().has('.agents/skills')).toBe(true)
    expect(others()).toEqual(before)
    expect((await state())['agents']?.status).toEqual({ state: 'missing' })
  })

  it('ohne eigenen Ordner: not-installed, auch wenn ein anderer Workflow einen Skill hat', async () => {
    const { state, skills, request, publish } = setup()
    publish({ ...dienste })
    const other = { id: 'wf-dienste', version: '3', language: 'de' as const }
    await skills.write({ ...other, replace: false, targets: tokens(targets(await skills.status(other)), 'agents') })
    publish({ ...lang })
    const token = (await state())['agents']!.removeToken
    const missing = await skills.remove({
      id: 'wf-lang',
      replace: false,
      targets: [{ target: 'agents', folder: NAME, token }]
    })
    expect(results(missing)).toEqual({ agents: 'not-installed' })
    expect((await state())['agents']?.status).toEqual({ state: 'missing' })
    expect(request.id).toBe('wf-lang')
  })
})

describe('Umbenennen', () => {
  it('der Name bleibt an der ID, der Zustand ist abweichend mit renamed; der Ordner geht nur auf Anfrage', async () => {
    const { state, skills, request, publish, own } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state()) })
    publish({ ...lang, name: 'Tiefes Review' })
    const renamed = await state()
    expect(renamed['agents']?.status).toEqual({ state: 'modified', reason: 'renamed' })
    expect(renamed['agents']?.folder).toBe(NAME)
    expect(renamed['agents']?.rename?.folder).toBe('tiefes-review')
    expect(own(`.agents/skills/${NAME}/`)).toHaveLength(2)
    const result = await skills.rename({ ...request, replace: false, targets: tokens(renamed, 'agents') })
    expect(results(result)).toEqual({ agents: 'ok' })
    expect(own(`.agents/skills/${NAME}/`)).toEqual([])
    expect(own('.agents/skills/tiefes-review/')).toHaveLength(2)
    const after = await state()
    expect(after['agents']?.status).toEqual({ state: 'current' })
    expect(after['claude']?.status).toEqual({ state: 'modified', reason: 'renamed' })
  })

  it('ein Ziel ohne eigenen Ordner übernimmt den gemerkten Namen des anderen', async () => {
    const { state, skills, request, publish } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state(), 'agents') })
    publish({ ...lang, name: 'Tiefes Review' })
    const now = await state()
    expect(now['claude']).toMatchObject({ folder: NAME, status: { state: 'missing' }, rename: null })
    const result = await skills.rename({ ...request, replace: false, targets: tokens(now, 'claude') })
    expect(results(result)).toEqual({ claude: 'not-installed' })
  })

  it('ohne Umbenennung: not-renamed', async () => {
    const { state, skills, request } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state()) })
    const result = await skills.rename({ ...request, replace: false, targets: tokens(await state(), 'claude') })
    expect(results(result)).toEqual({ claude: 'not-renamed' })
  })
})

describe('Grenzen', () => {
  it('Formfehler sperren das Schreiben (skill-invalid): ein gemerkter Name außerhalb des Standards', async () => {
    const { state, skills, request, raw } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state(), 'agents') })
    await raw.makeFolder(ROOT, '.agents/skills/Gross_Review/references' as never, { parents: true })
    for (const [path, data] of [...raw.contents()].filter(([path]) => path.startsWith('.agents/skills/'))) {
      await raw.createExclusive(ROOT, path.replace(NAME, 'Gross_Review') as never, data)
      await raw.remove(ROOT, path as never)
    }
    const now = await state()
    expect(now['agents']?.folder).toBe('Gross_Review')
    expect(now['agents']?.errors).toContainEqual({ reason: 'name-not-folder', name: NAME, folder: 'Gross_Review' })
    const before = new Map(raw.contents())
    const result = await skills.write({ ...request, replace: true, targets: tokens(now, 'agents') })
    expect(results(result)).toEqual({ agents: 'skill-invalid' })
    expect(raw.contents()).toEqual(before)
  })

  it('ein Verweis im Ordner sperrt ihn (fremd, Grund link)', async () => {
    const { state, skills, request } = setup({ link: `.agents/skills/${NAME}/references` })
    await skills.write({ ...request, replace: false, targets: tokens(await state(), 'agents') })
    expect((await state())['agents']?.status).toEqual({ state: 'foreign', reason: 'link' })
  })

  it('scheitert auch das Zurücknehmen, meldet es rollback-failed', async () => {
    const fail = (method: string, entry: string) =>
      (method === 'createExclusive' && entry.includes('/references/')) || method === 'removeEmptyFolder'
    const { state, skills, request } = setup({ fail })
    const result = await skills.write({ ...request, replace: false, targets: tokens(await state(), 'claude') })
    expect(results(result)).toEqual({ claude: 'rollback-failed' })
  })

  it('Entfernen lehnt einen Ordner ab, der seinen Marker verloren hat, auch mit Bestätigung', async () => {
    const { state, skills, request, raw, own } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state(), 'agents') })
    await raw.writeText(ROOT, `.agents/skills/${NAME}/SKILL.md` as never, 'kein Marker mehr\n', 'any')
    const foreign = (await state())['agents']!
    expect(foreign.status).toEqual({ state: 'foreign', reason: 'unmarked' })
    const removal = [{ target: 'agents' as const, folder: NAME, token: foreign.removeToken }]
    expect(results(await skills.remove({ id: 'wf-lang', replace: true, targets: removal }))).toEqual({
      agents: 'foreign'
    })
    expect(own(`.agents/skills/${NAME}/`)).toHaveLength(2)
  })

  it('Entfernen eines von Hand geänderten Ordners nur mit Bestätigung', async () => {
    const { state, skills, request, raw, own } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state(), 'agents') })
    await raw.writeText(ROOT, `.agents/skills/${NAME}/references/gruendliches-review.md` as never, 'x\n', 'any')
    const edited = (await state())['agents']!
    expect(edited.status).toEqual({ state: 'modified', reason: 'edited' })
    const removal = [{ target: 'agents' as const, folder: NAME, token: edited.removeToken }]
    expect(results(await skills.remove({ id: 'wf-lang', replace: false, targets: removal }))).toEqual({
      agents: 'skill-modified'
    })
    expect(own(`.agents/skills/${NAME}/`)).toHaveLength(2)
    expect(results(await skills.remove({ id: 'wf-lang', replace: true, targets: removal }))).toEqual({ agents: 'ok' })
  })

  it('Entfernen mit dem Stand eines anderen Workflows trifft nie dessen Ordner', async () => {
    const { skills, publish, own } = setup()
    publish({ ...dienste })
    const other = { id: 'wf-dienste', version: '3', language: 'de' as const }
    const shown = targets(await skills.status(other))
    await skills.write({ ...other, replace: false, targets: tokens(shown, 'agents') })
    const { folder, removeToken } = targets(await skills.status(other))['agents']!
    const removal = [{ target: 'agents' as const, folder, token: removeToken }]
    expect(results(await skills.remove({ id: 'wf-lang', replace: true, targets: removal }))).toEqual({
      agents: 'foreign'
    })
    expect(own('.agents/skills/release-vorbereiten/')).toHaveLength(1)
  })
})

describe('Umbenennen, Grenzen', () => {
  it('liegt unter dem neuen Namen schon etwas, kommt name-taken', async () => {
    const { state, skills, request, publish, raw } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state(), 'agents') })
    await raw.makeFolder(ROOT, '.agents/skills/tiefes-review' as never)
    await raw.createExclusive(ROOT, '.agents/skills/tiefes-review/SKILL.md' as never, 'fremd\n')
    publish({ ...lang, name: 'Tiefes Review' })
    const result = await skills.rename({ ...request, replace: false, targets: tokens(await state(), 'agents') })
    expect(results(result)).toEqual({ agents: 'name-taken' })
    expect(raw.contents().get('.agents/skills/tiefes-review/SKILL.md')).toEqual(new TextEncoder().encode('fremd\n'))
  })

  it('beide Ziele in einer Anfrage: das erste macht den Stand des zweiten nicht ungültig', async () => {
    const { state, skills, request, publish, own } = setup()
    await skills.write({ ...request, replace: false, targets: tokens(await state()) })
    publish({ ...lang, name: 'Tiefes Review' })
    const result = await skills.rename({ ...request, replace: false, targets: tokens(await state()) })
    expect(results(result)).toEqual({ claude: 'ok', agents: 'ok' })
    expect(own('.claude/skills/tiefes-review/')).toHaveLength(2)
    expect(own('.agents/skills/tiefes-review/')).toHaveLength(2)
    expect(own(`.claude/skills/${NAME}/`)).toEqual([])
  })

  it('lässt sich der alte Ordner nicht löschen, bleibt der neue vollständig (rename-incomplete)', async () => {
    const fail = (method: string, entry: string) => method === 'remove' && entry === `.agents/skills/${NAME}`
    const { state, skills, request, publish, own } = setup({ fail })
    await skills.write({ ...request, replace: false, targets: tokens(await state(), 'agents') })
    publish({ ...lang, name: 'Tiefes Review' })
    const result = await skills.rename({ ...request, replace: false, targets: tokens(await state(), 'agents') })
    expect(results(result)).toEqual({ agents: 'rename-incomplete' })
    expect(own('.agents/skills/tiefes-review/')).toHaveLength(2)
    expect(own(`.agents/skills/${NAME}/`)).toHaveLength(2)
    const after = await state()
    expect(after['agents']).toMatchObject({ folder: 'tiefes-review', status: { state: 'current' } })
  })
})
