// `npm run werkbank`: Befunde zum Rechner und was zu einem Auftrag gehört, ohne System und Dateien. Nur die Liste der
// Lektüre prüft gegen das Projekt.
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { alsMarkdown } from '../../../scripts/werkbank/ausgabe.ts'
import {
  LEKTUERE,
  auftragsTicket,
  blockerIn,
  lektuereZu,
  pfadeIn,
  testfilter
} from '../../../scripts/werkbank/auftrag.ts'
import { aufrufAus } from '../../../scripts/werkbank/aufruf.ts'
import { leseAuftrag, messeRechner, paketeIn } from '../../../scripts/werkbank/lesen.ts'
import { type Rechner, befundeAus, schreiber } from '../../../scripts/werkbank/rechner.ts'

const GB = 1024 ** 3
const rechner = (mehr: Partial<Rechner> = {}): Rechner => ({
  ...{ system: 'linux', node: '24.20.0', nodeErlaubt: [24, 26], git: '2.51.0', sshKeygen: true, root: false },
  ...{
    speicher: 64 * GB,
    speicherFrei: 40 * GB,
    klein: false,
    kerne: 16,
    abhaengigkeiten: 'da',
    electron: true,
    hauptordner: false,
    flach: false,
    schreibrecht: true,
    github: 'ja'
  },
  ...mehr
})
const texte = (mehr: Partial<Rechner>): string =>
  befundeAus(rechner(mehr))
    .map(({ art, text }) => `${art}: ${text}`)
    .join('\n')

describe('Rechner', () => {
  it('meldet auf einem vollständigen Rechner nichts', () => {
    expect(befundeAus(rechner())).toEqual([])
  })
  it.each([
    [{ node: '22.1.0' }, 'halt: Node 22.1.0; das Projekt braucht 24 oder 26.'],
    [{ node: '22.1.0', nodeDaneben: '/opt/node24/bin' }, 'Liegt schon da: `export PATH=/opt/node24/bin:$PATH`'],
    [{ abhaengigkeiten: 'fehlen' }, 'halt: `node_modules` fehlt'],
    [{ abhaengigkeiten: 'anders' }, '`package-lock.json`: `node scripts/install/prepare-worktree.mjs`'],
    [{ abhaengigkeiten: 'anders', hauptordner: true }, '`package-lock.json`: `npm ci`.'],
    [{ schreibrecht: false }, 'einschraenkung: `origin` nimmt keinen neuen Branch an'],
    [{ electron: false }, 'einschraenkung: Electron ist nicht geladen'],
    [{ flach: true }, 'hinweis: Flacher Klon'],
    [{ git: '2.43.0' }, 'einschraenkung: Git 2.43.0 ist älter als 2.45'],
    [{ sshKeygen: false }, 'einschraenkung: `ssh-keygen` fehlt'],
    [{ root: true }, 'einschraenkung: Läuft als root'],
    [{ speicherFrei: 3 * GB }, 'einschraenkung: Nur 3 GB frei'],
    [{ klein: true }, 'einschraenkung: Kleiner Rechner: `check:push` und `check:fast` lassen oxlint aus'],
    [{ github: 'rest' }, 'hinweis: `gh pr` und `gh run` gehen hier nicht']
  ] satisfies [Partial<Rechner>, string][])('nennt zu %j die Folge', (mehr, erwartet) => {
    expect(texte(mehr)).toContain(erwartet)
  })
  it('rät auf einem kleinen Rechner nicht, oxlint allein zu wiederholen (infrastructure/45)', () => {
    expect(texte({ klein: true, speicherFrei: 3 * GB })).not.toContain('allein wiederholen')
  })
  it('fehlt Git, steht kein Urteil über seine Version da', () => {
    const { git: _git, ...ohne } = rechner()
    expect(befundeAus(ohne).map(({ text }) => text)).toEqual(['Git antwortet nicht.'])
  })
  it('begrenzt die Schreiber nach Kernen und freiem Speicher, einer passt immer', () => {
    expect(schreiber({ kerne: 16, speicherFrei: 40 * GB })).toBe(8)
    expect(schreiber({ kerne: 4, speicherFrei: 14 * GB })).toBe(2)
    expect(schreiber({ kerne: 16, speicherFrei: 6 * GB })).toBe(2)
    expect(schreiber({ kerne: 1, speicherFrei: GB })).toBe(1)
  })
})

describe('Auftrag', () => {
  it('liest Blocker als Nummer, mit Bereich und als Verweis', () => {
    const text = '**Blocked by:** 3, sessions/28, [49](49-tasten-1.md), [user-interface/10](../../x/10-n.md)\n'
    expect(blockerIn('kasse', text)).toEqual(['kasse/03', 'sessions/28', 'kasse/49', 'user-interface/10'])
    expect(blockerIn('kasse', '**Blocked by:** –\n')).toEqual([])
  })
  it('nennt zu berührten Pfaden Regeln und Tests', () => {
    const pfade = pfadeIn('Siehe `src/main/sessions/start.ts` und src/renderer/src/App.vue, nicht docs/x.md.')
    expect(pfade).toEqual(['src/main/sessions/start.ts', 'src/renderer/src/App.vue'])
    expect(lektuereZu(pfade)).toEqual([
      'docs/coding-guidelines.md',
      'docs/howto/architektur-einstieg.md',
      'src/main/sessions/CLAUDE.md',
      'src/main/terminal/CLAUDE.md',
      'DESIGN.md',
      'docs/howto/live-pruefung.md'
    ])
    expect(testfilter(pfade)).toEqual(['tests/unit/main/sessions/start', 'tests/unit/renderer/src/App'])
  })
  it('verweist nur auf Dateien und Bereiche, die es gibt', () => {
    const genannt = LEKTUERE.flatMap(([bereich, lies]) => [bereich, ...lies])
    expect(genannt.filter((pfad) => !existsSync(pfad))).toEqual([])
  })
})

describe('Ausgabe', () => {
  const pfad = '.scratch/kasse/issues/04-bon.md'
  const ticket = auftragsTicket(pfad, '# 04: Bon drucken\n\n- [ ] eins\n', [
    { id: 'kasse/03', fertig: false },
    { id: 'lager/01' }
  ])
  const auftrag = { tickets: [ticket], fehlend: ['kasse/99'], pfade: [], tests: [] }

  it('sagt zuerst, ob gebaut werden kann, und trennt offene von unbekannten Blockern', () => {
    const text = alsMarkdown(rechner(), auftrag)
    expect(text).toContain('**Bereit.**')
    expect(text).toContain('nicht geprüft unter Windows und macOS')
    expect(text).toContain(
      '**kasse/04** Bon drucken: wartet auf kasse/03; Blocker nicht auf diesem Branch: lager/01, 1 offene Kriterien'
    )
    expect(text).toContain('**kasse/99** nicht gefunden.')
  })
  it('sagt ohne Schreibrecht, dass hier niemand liefern kann', () => {
    expect(alsMarkdown(rechner({ schreibrecht: false }), auftrag)).toContain('**Bereit zum Bauen, nicht zum Liefern.**')
  })
  it('stellt an den Anfang, was das Bauen verhindert', () => {
    const text = alsMarkdown(rechner({ abhaengigkeiten: 'fehlen' }), auftrag)
    expect(text).toMatch(/\*\*Noch nicht bereit\.\*\*\n\n## Erst beheben/)
  })
})

describe('Pakete', () => {
  let ordner = ''
  beforeEach(async () => {
    ordner = await mkdtemp(join(tmpdir(), 'minimap-werkbank-'))
  })
  afterEach(() => rm(ordner, { recursive: true, force: true }))

  const sperre = (version: string): string =>
    JSON.stringify({ packages: { '': {}, 'node_modules/kasse': { version, integrity: version } } })
  async function projekt(name: string, verlangt: string, installiert?: string): Promise<string> {
    const root = join(ordner, name)
    await mkdir(join(root, 'node_modules', 'kasse'), { recursive: true })
    await writeFile(join(root, 'package-lock.json'), sperre(verlangt))
    if (installiert) await writeFile(join(root, 'node_modules', '.package-lock.json'), sperre(installiert))
    return root
  }

  it('unterscheidet passende, andere, abgebrochene und fehlende Installation', async () => {
    const passend = await projekt('passend', '1', '1')
    expect(await paketeIn(passend, passend)).toBe('da')
    expect(await paketeIn(await projekt('anders', '2', '1'), passend)).toBe('anders')
    expect(await paketeIn(await projekt('abgebrochen', '1'), passend)).toBe('anders')
    expect(await paketeIn(join(ordner, 'leer'), passend)).toBe('fehlen')
  })

  it('misst einzeln verknüpfte Pakete am Hauptordner', async () => {
    const main = await projekt('main', '1', '1')
    for (const [version, erwartet] of [
      ['1', 'da'],
      ['2', 'anders']
    ] as const) {
      const baum = join(ordner, `baum-${version}`)
      await mkdir(join(baum, 'node_modules'), { recursive: true })
      await writeFile(join(baum, 'package-lock.json'), sperre(version))
      await symlink(join(main, 'node_modules', 'kasse'), join(baum, 'node_modules', 'kasse'), 'junction')
      expect(await paketeIn(baum, main)).toBe(erwartet)
    }
  })
})

describe('Lesen', () => {
  const fehler = (code: string): Error => Object.assign(new Error(code), { code })

  it('unterscheidet ein fehlendes Programm von einem, das mit Fehler endet', async () => {
    const mit = (ssh: Error) =>
      messeRechner((file, args) => {
        if (file === 'ssh-keygen') return Promise.reject(ssh)
        if (file === 'gh') return args.includes('graphql') ? Promise.reject(fehler('1')) : Promise.resolve('ada')
        return Promise.resolve(args[0] === '--version' ? 'git version 2.51.0\n' : '/x/.git\n')
      })
    expect(await mit(fehler('1'))).toMatchObject({ sshKeygen: true, git: '2.51.0', github: 'rest', hauptordner: true })
    expect((await mit(fehler('ENOENT'))).sshKeygen).toBe(false)
    expect((await mit(fehler('1'))).nodeErlaubt).toEqual([24, 26])
  })
  it('fragt das Schreibrecht mit einem Push ab, der nichts überträgt, und erkennt einen flachen Klon', async () => {
    const pushes: string[] = []
    const mit = (erlaubt: boolean) =>
      messeRechner((file, args) => {
        if (file === 'git' && args.includes('push')) {
          pushes.push(args.join(' '))
          return erlaubt ? Promise.resolve('') : Promise.reject(fehler('128'))
        }
        return Promise.resolve(args.includes('--is-shallow-repository') ? 'true\n' : 'x\n')
      })
    expect(await mit(true)).toMatchObject({ schreibrecht: true, flach: true })
    expect(await mit(false)).toMatchObject({ schreibrecht: false })
    expect(pushes.every((push) => push.includes('push --dry-run --no-verify origin '))).toBe(true)
  })
  it('liest ein Ticket dieses Projekts und nennt nur Tests, die es gibt', async () => {
    const auftrag = await leseAuftrag(['gibt/99'], 'main', '.', () =>
      Promise.resolve('scripts/lagebild.ts\nscripts/gibtesnicht.ts\n')
    )
    expect(auftrag.fehlend).toEqual(['gibt/99'])
    expect(auftrag.tests).toEqual(['tests/unit/scripts/lagebild'])
  })
  it.each([
    [['kasse/04', '--basis', 'main', '--json'], { ids: ['kasse/04'], basis: 'main', json: true }],
    [[], { ids: [], json: false }],
    [['kasse'], undefined],
    [['--basis=--upload-pack=x'], undefined],
    [['--unbekannt'], undefined]
  ])('versteht %j', (args, erwartet) => {
    expect(aufrufAus(args)).toEqual(erwartet)
  })
})
