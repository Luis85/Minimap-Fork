// Ein Merge, der nur Markdown ändert, baut kein Ticket, außer das Ticket bringt selbst nur Text.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { isDocumentTicket } from '@scripts/leitstand/zaehlen.ts'
import { ready, strandRepository } from './zaehlen.testutil.ts'

describe('Ein Merge, der nur Markdown ändert', () => {
  const [code, text, both] = ['k/01', 'k/02', 'k/03']
  /** Je Ticket ein Merge mit seinem Namen, der `files` ändert. */
  function merged(run: object, merges: readonly (readonly [string, readonly string[]])[]) {
    const place = strandRepository(run)
    const { git, put, commit, root } = place
    put('k/01-kasse', ready)
    put('k/02-adr', ready)
    put('k/03-bon', ready)
    writeFileSync(join(root, '.scratch/k/issues/02-adr.md'), `# 02: ADR „Kasse ohne Netz“\n\n${ready}\n`)
    commit('Anfang')
    git('switch', '-q', '-c', 'stand')
    const commits = merges.map(([subject, files], at) => {
      git('switch', '-q', '-c', `zweig-${at}`)
      for (const file of files) writeFileSync(join(root, '.scratch/k', file), `${subject}\n`)
      commit('Arbeit')
      git('switch', '-q', 'stand')
      git('merge', '-q', '--no-ff', '-m', subject, `zweig-${at}`)
      return git('rev-parse', 'HEAD').trim()
    })
    return { ...place, commits }
  }
  const plan = (part: object = {}) => ({
    title: 'K',
    main: 'main',
    stand: 'stand',
    strands: [{ id: 's', title: 'S', tickets: [code, text, both] }],
    ...part
  })

  it('baut nur ein Dokument-Ticket; später gemergter Code zählt ab seinem eigenen Merge', async () => {
    const { call, read } = merged(plan(), [
      ['k/01 und 02 in den Umbau gemergt', ['Käufer „neu“.md', 'plan.md']],
      ['k/02 gemergt', ['adr.md']],
      ['k/03 wartet auf 01, gemergt', ['plan.md']],
      ['k/03 gemergt', ['plan.md', 'bon.ts']]
    ])
    const { out } = await call(['zaehlen'])
    expect(out).toContain('  nur Text gemergt, darum nicht gebaut: k/01')
    expect(out).toContain('  jetzt baubar: k/01')
    expect(read().strands[0]).toMatchObject({ total: 3, built: 2 })
    expect(Object.keys(read().builtAt)).toEqual([text, both])
  }, 30_000)

  it('zählt auch dann nicht, wenn ein Paket ihn nennt, außer es ist als Ganzes gemergt', async () => {
    const { root, call, read, commits } = merged(plan(), [['Tickets gemergt', ['plan.md']]])
    const packages = (part: object) => [{ id: 'p', tickets: [{ id: code, merges: commits }], ...part }]
    const count = async (part: object) => {
      writeFileSync(join(root, 'lauf.json'), JSON.stringify(plan({ packages: packages(part) })))
      await call(['zaehlen'])
      return read().strands[0].built
    }
    expect([await count({}), await count({ commit: commits[0] })]).toEqual([0, 1])
  }, 30_000)

  it('erkennt ein Dokument-Ticket an seiner Art oder am Anfang seines Titels', () => {
    const is = (type: string, title: string) => isDocumentTicket({ type, title })
    expect([is('research', 'x'), is('grilling', 'x'), is('review', 'x'), is('task', 'ADR „Kern“')]).not.toContain(false)
    expect([is('task', 'Kasse'), is('bug', 'x'), is('task', 'Dokumentenmappe'), is('task', 'Neues ADR')]).not.toContain(
      true
    )
  })
})
