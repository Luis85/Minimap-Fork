/** `factory.mjs sichern` als Prozess gegen echtes Git: Kein Schreiber verliert etwas, auch nicht bei Konflikt oder Abbruch. */
import { appendFileSync, chmodSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HEAD, packageFile, undertaking } from './factory-command.testutil'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 })
let at: ReturnType<typeof undertaking>
beforeEach(() => {
  at = undertaking()
})
afterEach(() => at.remove())

const good = { code: 0, err: '' }
const two = { '01-lager': {}, '02-bon': {} }

describe('sichern', () => {
  /** Zwei Klone mit je einem angemeldeten Worker. */
  const workers = () => {
    at.plan(two)
    return ['a', 'b'].map((name) => {
      const clone = at.clone(name)
      at.run(clone, 'nehmen', '7', '--wer', name)
      const file = (path: string) => join(at.folder(clone, name), path)
      return { name, clone, file, save: () => at.start(clone, 'sichern', '7', '--wer', name, '-m', `von ${name}`) }
    })
  }

  it('behält, was zwei zugleich schreiben, auch in derselben Liste', async () => {
    const both = workers()
    for (const { name, file } of both) {
      appendFileSync(file('VERBESSERUNGEN.md'), `- ${name}: Eintrag\n`)
      appendFileSync(file(name === 'a' ? 'pakete/01-lager.md' : 'pakete/02-bon.md'), `Ergebnis ${name}\n`)
    }
    expect(await Promise.all(both.map((one) => one.save()))).toMatchObject([good, good])
    expect(at.show('VERBESSERUNGEN.md')).toMatch(/- [ab]: Eintrag\n- [ab]: Eintrag/)
    expect(at.show('pakete/01-lager.md')).toContain('Ergebnis a')
    expect(at.show('pakete/02-bon.md')).toContain('Ergebnis b')
  })

  it('hält bei einem Konflikt an, nennt die Datei und setzt nach dem Bereinigen fort', async () => {
    const [a, b] = workers()
    const file = 'pakete/01-lager.md'
    const edit = (path: string, text: string) => writeFileSync(path, readFileSync(path, 'utf8').replace('(leer)', text))
    edit(a!.file(file), 'von a')
    edit(b!.file(file), 'von b')
    expect(await a!.save()).toMatchObject(good)
    expect(await b!.save()).toMatchObject({
      code: 1,
      err: expect.stringContaining(`${file}: Oben (HEAD) steht die Fassung vom Remote`)
    })
    expect(await b!.save()).toMatchObject({ code: 1, err: expect.stringContaining('Noch Konfliktzeichen') })
    expect(at.show(file)).toContain('von a')
    const text = readFileSync(b!.file(file), 'utf8')
    expect(text).toContain('von b')
    writeFileSync(b!.file(file), text.replace(/^(<{7}|={7}|>{7}).*\n/gm, ''))
    expect(await b!.save()).toMatchObject(good)
    expect(at.show(file)).toMatch(/von a\n+von b/)
  })

  it('sagt es, wenn eine Seite eine geänderte Datei gelöscht hat', async () => {
    const [a] = workers()
    at.run(at.lead, 'sichern', '7')
    rmSync(join(at.folder(at.lead, 'leitung'), 'pakete', '01-lager.md'))
    at.run(at.lead, 'sichern', '7')
    appendFileSync(a!.file('pakete/01-lager.md'), 'weiter\n')
    const { code, err } = await a!.save()
    expect(code).toBe(1)
    expect(err).toContain('pakete/01-lager.md: Eine Seite hat die Datei gelöscht')
    expect(err).not.toContain('Oben (HEAD)')
  })

  it('sagt einem Worker, wenn ihm das Paket nicht mehr gehört', async () => {
    const [a] = workers()
    at.run(at.lead, 'sichern', '7')
    at.write(at.folder(at.lead, 'leitung'), { 'pakete/01-lager.md': packageFile('01-lager', { titel: 'neu' }) })
    at.run(at.lead, 'sichern', '7')
    at.run(at.lead, 'nehmen', '7', '01', '--wer', 'rae')
    appendFileSync(a!.file('pakete/01-lager.md'), 'weiter\n')
    expect((await a!.save()).out).toContain('Befund: Paket 01 gehört rae, nicht dir.')
  })

  it('lässt Hooks des Klons aus, die das Projekt erwarten', () => {
    at.plan(two)
    for (const name of ['pre-commit', 'pre-push', 'post-checkout']) {
      const hook = join(at.lead, '.git', 'hooks', name)
      writeFileSync(hook, '#!/bin/sh\nexit 1\n')
      chmodSync(hook, 0o755)
    }
    appendFileSync(join(at.folder(at.lead, 'leitung'), 'KOORDINATION.md'), 'Nachricht\n')
    expect(at.run(at.lead, 'sichern', '7')).toMatchObject(good)
    expect(at.run(at.lead, 'nehmen', '7', '--wer', 'kim')).toMatchObject(good)
  })

  it('setzt fort, wenn die Lösung eines Konflikts die fremde Fassung ist', async () => {
    const [a, b] = workers()
    const file = 'pakete/01-lager.md'
    for (const one of [a!, b!]) writeFileSync(one.file(file), packageFile('01-lager', { titel: one.name }))
    await a!.save()
    expect((await b!.save()).code).toBe(1)
    writeFileSync(b!.file(file), `${at.show(file)}\n`)
    expect(await b!.save()).toMatchObject(good)
    expect(at.show(file)).toContain('titel: a')
  })

  it('pusht einen Commit, der nach einem Abbruch liegen blieb', async () => {
    const [a] = workers()
    appendFileSync(a!.file('pakete/01-lager.md'), 'liegen geblieben\n')
    at.git(at.folder(a!.clone, 'a'), 'commit', '-qam', 'nicht gepusht')
    expect(at.run(at.lead, 'sichern', '7')).toMatchObject(good)
    expect(await a!.save()).toMatchObject(good)
    expect(at.show('pakete/01-lager.md')).toContain('liegen geblieben')
  })

  it.skipIf(process.platform === 'win32')('nennt den Grund, wenn der Remote jeden Push ablehnt', () => {
    at.plan(two)
    const hook = join(at.remote, 'hooks', 'pre-receive')
    writeFileSync(hook, '#!/bin/sh\necho gesperrt >&2\nexit 1\n')
    chmodSync(hook, 0o755)
    const file = join(at.folder(at.lead, 'leitung'), 'KOORDINATION.md')
    appendFileSync(file, 'Nachricht\n')
    expect(at.run(at.lead, 'sichern', '7')).toMatchObject({ code: 1, err: expect.stringContaining('gesperrt') })
    rmSync(hook)
    expect(at.run(at.lead, 'sichern', '7').out).toContain('Gesichert')
    expect(at.show('KOORDINATION.md')).toContain('Nachricht')
  })

  it('sagt, wenn in diesem Ordner nichts zu sichern war', () => {
    at.plan(two)
    expect(at.run(at.lead, 'sichern', '7').out).toContain('Nichts zu sichern')
  })
})
