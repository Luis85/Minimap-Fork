// Der Block „Prozess“ und der Stand zur Freigabe in der fertigen Seite, im Bericht und im Text, aus einem echten Repository.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { repositoryAt } from '@scripts/leitstand/git.ts'
import { overview } from '@scripts/leitstand/rechnen.ts'
import { toHtml } from '@scripts/leitstand/seite.ts'
import { file, gitIn, NOW, runOf, tempFolder, updated, workshop } from './leitstand.testutil.ts'
import { building, delivered, example, processIn } from './prozess.testutil.ts'

const RUN = { title: 'Kasse', summary: { updated }, packages: [building('bon')] }
const QUESTION = { id: 'Bon?', text: 'Welcher Drucker?', blocks: 'zwei Tickets' }
/** `lauf.json` in drei Commits: erst im Bau, dann geliefert, dann mit einer Frage. */
function watched(last: object = {}) {
  const place = workshop({ ...RUN, packages: [] })
  const { root } = place
  gitIn(root, 'init', '-q', '-b', 'leitung')
  const commit = (hour: string, run: object) => {
    writeFileSync(join(root, 'lauf.json'), JSON.stringify(run))
    gitIn(root, 'add', '.')
    const date = `2026-01-05T${hour}:00Z`
    const env = { ...process.env, GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date }
    execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'x'], { env })
  }
  commit('07:00', { ...RUN, packages: [] })
  commit('08:00', RUN)
  commit('09:00', { ...RUN, packages: [delivered('bon')] })
  commit('11:00', { ...RUN, packages: [delivered('bon')], questions: [QUESTION], ...last })
  return place
}
const page = (root: string): string => readFileSync(join(root, 'seite/index.html'), 'utf8')
const plain = (text: string): string => text.replace(/\u00A0/gu, ' ')

describe('Der Block „Prozess“', () => {
  it('steht in der Seite zwischen der Kurzfassung und dem ganzen Vorhaben, mit eigenem Aussehen', async () => {
    const { root, call } = watched({ strands: [{ title: 'S', total: 2 }] })
    await call(['bauen', 'seite', '--jetzt', '2026-01-05T12:00:00Z'])
    const html = plain(page(root))
    const places = ['Wo du eingreifen musst</h3>', '<h2>Prozess</h2>', '<h2>Das ganze Vorhaben</h2>'].map((one) =>
      html.indexOf(one)
    )
    expect(places).toEqual(places.toSorted((a, b) => a - b))
    expect(places).not.toContain(-1)
    expect(html).toContain('.station{')
    expect(html).toContain('Gerechnet aus 4 Änderungen der Laufdateien seit 05.01.2026, 07:00 UTC')
    expect(html).toContain('am längsten 3 Std.')
  }, 30_000)

  it('springt von der wartenden Frage zu ihrer Stelle auf derselben Seite', async () => {
    const { root, call } = watched()
    await call(['bauen', 'seite'])
    const id = /class="turn you">.*?href="#([^"]+)"/u.exec(page(root))?.[1]
    expect(id).toMatch(/^frage-bon-/u)
    expect(page(root)).toContain(`<article class="ask" id="${id}"`)
  }, 30_000)

  it('rechnet zu dem Zeitpunkt, den --jetzt nennt', async () => {
    const { call } = watched({ questions: [] })
    const longest = async (jetzt: string) =>
      /gebaut, 1 in Prüfung, am längsten ([^,]*),/u.exec(plain((await call(['zeigen', '--jetzt', jetzt])).out))?.[1]
    expect([await longest('2026-01-05T12:00:00Z'), await longest('2026-01-05T10:15:00Z')]).toEqual([
      '3 Std.',
      '1 Std. 15 Min.'
    ])
  }, 30_000)

  it('sagt ohne eingecheckte Laufdatei, dass nur der jetzige Stand bekannt ist, und fehlt ohne Pakete', async () => {
    const { call } = workshop(RUN)
    expect((await call(['zeigen'])).out).toContain('noch keinen lesbaren Schnappschuss. Bekannt ist nur, was jetzt ist')
    const json = JSON.parse((await call(['zeigen', '--json'])).out)
    expect(json.process).toMatchObject({
      word: 'noch keine Aussage',
      loop: 'Bisher musste nichts zurück in die Behebung'
    })
    expect(json.process).not.toHaveProperty('text')
    expect((await workshop({ title: 'Garten' }).call(['zeigen'])).out).not.toContain('Prozess')
  })

  it('ist im Bericht ganz offen und spricht niemanden an', () => {
    const state = overview(runOf(RUN), [], { now: NOW })
    const print = toHtml(state, { print: true, process: processIn(example()) })
    expect(print).toContain('<h2>Prozess</h2>')
    expect(print).toContain('Was die Kennzahlen bedeuten')
    expect(print).not.toContain('<details>')
    expect(print.replace(/<(?:style|meta)[\s\S]*?>/gu, '')).not.toMatch(/\b(?:du|dich)\b/u)
  })
})

it('Der Stand zur Freigabe steht je Meilenstein einmal in Seite und Text, die Übergabe nirgends', async () => {
  const cut = { milestone: 'M1', state: 'wartet auf <die> CI' }
  const files = [file('merge', { cut }), file('release', { cut: { milestone: 'M1', commit: 'abcdef0123456' } })]
  const state = overview(runOf({ ...RUN, cut: { milestone: 'M2' }, handover: 'Geheimzeile' }), files, { now: NOW })
  const html = toHtml(state)
  expect(html).toContain(
    '<h2>Stand zur Freigabe</h2><div class="pack"><div><strong>M2</strong></div><span>Commit noch offen</span></div>' +
      '<div class="pack"><div><strong>M1</strong><p>wartet auf &lt;die&gt; CI</p></div><span>Commit abcdef012</span></div>'
  )
  const departments = [{ id: 'merge', updated, cut, handover: ['Geheimzeile'] }]
  const { call } = workshop({ ...RUN, departments })
  const { out } = await call(['zeigen'])
  expect(out).toContain('## Stand zur Freigabe\n- M1: wartet auf <die> CI (Commit noch offen)')
  expect(html + JSON.stringify(state) + out + (await call(['zeigen', '--json'])).out).not.toContain('Geheimzeile')
  expect(toHtml(overview(runOf(RUN), [], { now: NOW }))).not.toContain('Stand zur Freigabe')
})

it('findet, wo die Laufdatei eingecheckt ist, und sagt ohne Commit oder ohne Git nichts', () => {
  const root = tempFolder()
  expect(repositoryAt(root).placeOf('lauf.json')).toBeUndefined()
  gitIn(root, 'init', '-q')
  expect(repositoryAt(root).placeOf('lauf.json')).toBeUndefined()
  gitIn(root, 'commit', '-q', '--allow-empty', '-m', 'x')
  expect(repositoryAt(root).placeOf('lauf.json')).toEqual({ ref: 'HEAD', file: 'lauf.json' })
})
