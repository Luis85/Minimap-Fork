/**
 * `roadmap.read` gegen den Kern ohne Fenster (remote-control/570), in einem echten Ordner ohne Git-Repository und ohne
 * GitHub, mit der CLI gefragt: dieselben Zahlen wie `npm run ueberblick` über denselben Dateien, und keine ändert sich.
 */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { workflowDefaults } from '@src/main/workflow'
import { configText } from '@src/shared/workflow/repo-config'
import { contentsOf } from '@tests/files/data-folder-world'
import { ROADMAP_PROJECT } from '@tests/support/roadmap-project'
import { leseRoadmap } from '@scripts/ueberblick/dokumente.ts'
import { leseBereiche, leseConfig, leseDokumente, lesePlaene } from '@scripts/ueberblick/lesen.ts'
import { nachVorhaben } from '@scripts/ueberblick/stand.ts'
import { useComposeFolder } from './compose-fakes'
import { serveFolders } from './serve-core.board.testutil'

useComposeFolder()

interface Counted {
  title: string
  progress: {
    basis: string
    columns?: { title: string; count: number }[]
    done?: number
    total?: number
    missing?: number
    discarded?: number
  }
}

function project(more: Record<string, string> = {}): string {
  const folder = realpathSync.native(mkdtempSync(join(tmpdir(), 'minimap-roadmap-')))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  // Mit eigener Konfiguration: Ohne nennt jeder Weg die Spalten in seiner Sprache.
  const config = { ...workflowDefaults('de'), epics: [{ id: 'start', title: 'Start', description: '', features: [] }] }
  const files = { ...ROADMAP_PROJECT, '.minimap/workflow.json': configText(config, false, {}), ...more }
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true })
    writeFileSync(join(folder, path), text)
  }
  return folder
}

/** Was der Befehl für denselben Ordner rechnet, ohne seine Merges und Pull Requests. */
async function byScript(root: string) {
  const config = await leseConfig(root)
  const { bereiche, tickets } = await leseBereiche(root, config.root)
  const roadmap = leseRoadmap((await leseDokumente(root)).roadmap ?? '')
  const plaene = await lesePlaene(root, config.root, roadmap)
  return nachVorhaben({ config, bereiche, tickets, merges: [], offen: undefined, roadmap, plaene })
}

it('nennt im Ordner ohne Git dieselben Zahlen wie das Skript und schreibt nichts', { timeout: 30_000 }, async () => {
  const folder = project()
  const before = await contentsOf(folder)
  const { ask } = await serveFolders([folder], { level: 'see' })
  const answer = await ask(folder, ['roadmap', 'read'])
  expect(answer).toMatchObject({ ok: true })
  expect(answer.result['missingSources']).toEqual(
    expect.arrayContaining(['merged-pull-requests', 'open-pull-requests'])
  )
  const sections = answer.result['sections'] as { undertakings: Counted[] }[]
  const counted = new Map(sections.flatMap(({ undertakings }) => undertakings.map((one) => [one.title, one.progress])))

  const script = await byScript(folder)
  expect([...counted.keys()].toSorted()).toEqual(script.map(({ vorhaben }) => vorhaben.titel).toSorted())
  for (const { vorhaben, spalten, umfang } of script) {
    const progress = counted.get(vorhaben.titel)
    const columns = (progress?.columns ?? []).map(({ title, count }) => [title, count])
    expect(columns, vorhaben.titel).toEqual(spalten.map(({ titel, anzahl }) => [titel, anzahl]))
    if (umfang && 'gesamt' in umfang)
      expect(progress).toMatchObject({
        ...{ done: umfang.erledigt, total: umfang.gesamt, discarded: umfang.verworfen, missing: umfang.fehlen }
      })
  }
  expect(counted.get('Erstes Release')).toMatchObject({ basis: 'release', done: 1, total: 2, missing: 1 })
  expect(await contentsOf(folder)).toEqual(before)
})

it('weist eine Plandatei über 1 MB auf beiden Wegen als unlesbar ab', { timeout: 30_000 }, async () => {
  const plan = '.scratch/releases/plan/0.1.0.md'
  const folder = project({ [plan]: `${ROADMAP_PROJECT[plan]}${'x'.repeat(1_000_000)}` })
  const { ask } = await serveFolders([folder], { level: 'see' })
  const sections = (await ask(folder, ['roadmap', 'read'])).result['sections'] as { undertakings: Counted[] }[]
  expect(sections[0]?.undertakings[0]?.progress).toEqual({ basis: 'release-unavailable', reason: 'unreadable' })
  const script = (await byScript(folder)).find(({ vorhaben }) => vorhaben.release === '0.1.0')
  expect(script).toMatchObject({ umfang: { grund: 'unlesbar' }, spalten: [] })
})
