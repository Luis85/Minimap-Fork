/**
 * Der Dienst „Bilder der Tickets“ (workflow-board/74) an einem Projekt aus `fixtures/workflow-board/ticketbilder` mit
 * einem Worktree, der eine eigene Fassung des Tickets und seines Bildes hat.
 */
import { cp, mkdir, mkdtemp, readFile, realpath, rename, rm, symlink, truncate, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { guardedDoor, watchedDoor, type Door } from '@src/main/adapters/node-files/door'
import { environmentFiles, filesThrough } from '@src/main/adapters/node-files/text-files'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { createSerially, type BoardState } from '@src/main/workflow/board'
import { createWorkflowReader } from '@src/main/workflow/read'
import { createTicketImages } from '@src/main/workflow/ticket-images'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { MAX_TICKET_IMAGE_BYTES } from '@src/shared/workflow/model'
import type { BoardWorktree } from '@src/shared/workflow/worktree-tickets'
import { tryFileSymlink } from '@tests/file-symlink'

const FIXTURE = join(process.cwd(), 'fixtures/workflow-board/ticketbilder')
const TICKET = '.scratch/ausleihe/issues/01-anzeige.md'
const ASSETS = '.scratch/ausleihe/issues/assets'
const IMAGE = 'assets/01-anzeige-1.png'
const refused = { kind: 'refused' }
const folderLink = process.platform === 'win32' ? 'junction' : 'dir'

let temp: string
let environment: AbsolutePath
let copy: AbsolutePath
/** Die Worktrees, die das Board gerade kennt. */
let worktrees: BoardWorktree[]
beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-ticketbilder-')))
  environment = absolutePath(join(temp, 'projekt'))
  copy = absolutePath(join(temp, 'projekt.worktrees', 'ausleihe-01'))
  worktrees = []
  await cp(join(FIXTURE, 'hauptordner'), join(environment, '.scratch'), { recursive: true })
  await cp(join(FIXTURE, 'worktree'), join(copy, '.scratch'), { recursive: true })
  return () => rm(temp, { recursive: true, force: true })
})

const known = (): BoardWorktree => ({
  path: copy,
  owner: { kind: 'ticket', feature: 'ausleihe', number: '01' },
  changed: [],
  committed: []
})

function service(files: EnvironmentFiles = environmentFiles, worktreesOf = () => worktrees) {
  const state: BoardState = { readWorkflow: createWorkflowReader(), serially: createSerially(), worktreesOf }
  return createTicketImages({ board: { state }, files }, environment)({ kind: 'owner' })
}
const original = (folder: 'hauptordner' | 'worktree') =>
  readFile(join(FIXTURE, folder, 'ausleihe/issues/assets/01-anzeige-1.png'))

/** Beide Fragen nach demselben Bild antworten mit demselben Grund. */
async function reasonFor(src: string, ticket = TICKET) {
  const images = service()
  const read = await images.read(ticket, src)
  expect(await images.find(ticket, src)).toEqual(read)
  return read
}

describe('Bilder der Tickets', () => {
  it('liefert die Bytes mit ihrem Medientyp; `find` nennt nur Ordner und Typ', async () => {
    const found = { kind: 'image', folder: environment, mimeType: 'image/png' }
    const read = await service().read(TICKET, IMAGE)
    expect(read).toEqual({ ...found, data: expect.any(Uint8Array) })
    expect('data' in read && Buffer.from(read.data)).toEqual(await original('hauptordner'))
    expect(await service().find(TICKET, IMAGE)).toEqual(found)
  })

  it('gilt die Fassung aus einem Worktree, liest er das Bild dort', async () => {
    worktrees = [known()]
    const read = await service().read(TICKET, IMAGE)
    expect(read).toMatchObject({ kind: 'image', folder: copy })
    expect('data' in read && Buffer.from(read.data)).toEqual(await original('worktree'))
    await rm(join(copy, ASSETS, '01-anzeige-1.png'))
    expect(await reasonFor(IMAGE)).toEqual({ kind: 'missing' })
  })

  it('wechselt die Fassung während des Lesens, zählt die neue', async () => {
    let asked = 0
    const images = service(environmentFiles, () => (asked++ === 0 ? [known()] : []))
    const read = await images.read(TICKET, IMAGE)
    expect(read).toMatchObject({ kind: 'image', folder: environment })
    expect('data' in read && Buffer.from(read.data)).toEqual(await original('hauptordner'))
  })

  it('nennt `missing` und `tooLarge`, und die Grenze selbst geht noch', async () => {
    expect(await reasonFor('assets/fehlt.png')).toEqual({ kind: 'missing' })
    expect(await reasonFor('fehlt/fehlt.png')).toEqual({ kind: 'missing' })
    const file = join(environment, ASSETS, '01-anzeige-1.png')
    await truncate(file, MAX_TICKET_IMAGE_BYTES)
    expect(await service().read(TICKET, IMAGE)).toMatchObject({ kind: 'image' })
    await truncate(file, MAX_TICKET_IMAGE_BYTES + 1)
    expect(await reasonFor(IMAGE)).toEqual({ kind: 'tooLarge' })
  })

  it('weist ab, was kein Bild ist oder kein Ticket nennt', async () => {
    await writeFile(join(environment, ASSETS, 'bild.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>')
    for (const src of ['assets/01-kein-bild.png', 'assets/bild.svg', '01-anzeige.md', 'https://example.com/a.png'])
      expect(await reasonFor(src), src).toEqual(refused)
    expect(await reasonFor('.scratch/ausleihe/issues/assets/01-anzeige-1.png', 'README.md')).toEqual(refused)
  })
})

describe('Ein Weg hinaus (workflow-board/74)', () => {
  /** Neben der Umgebung liegt ein Bild, das niemand über ein Ticket bekommt. */
  const outsideFolder = async () => {
    const outside = join(temp, 'draussen')
    await mkdir(outside)
    await cp(join(environment, ASSETS, '01-anzeige-1.png'), join(outside, 'geheim.png'))
    return outside
  }

  it('`..` geht bis an den Rand des Ordners, in dem das Ticket gilt, nicht weiter', async () => {
    await outsideFolder()
    expect(await service().read(TICKET, '../prototype/entwurf.png')).toMatchObject({ kind: 'image' })
    for (const src of [
      '../../../../draussen/geheim.png',
      '..%2F..%2F..%2F..%2Fdraussen%2Fgeheim.png',
      '..\\..\\..\\..\\draussen\\geheim.png',
      `../../../../projekt/${ASSETS}/01-anzeige-1.png`,
      join(temp, 'draussen', 'geheim.png')
    ])
      expect(await service().read(TICKET, src), src).not.toHaveProperty('data')
    expect(await reasonFor('../../../../draussen/geheim.png')).toEqual(refused)
    // Aus dem Worktree führt derselbe Weg in den Hauptordner: auch das ist draußen.
    worktrees = [known()]
    expect(await reasonFor(`../../../../../projekt/${ASSETS}/01-anzeige-1.png`)).toEqual(refused)
  })

  it('eine Verknüpfung nach draußen ist `refused`, gleich ob dort etwas liegt', async ({ skip }) => {
    const outside = await outsideFolder()
    await symlink(outside, join(environment, ASSETS, 'raus'), folderLink)
    for (const name of ['geheim.png', 'fehlt.png', 'fehlt/fehlt.png'])
      expect(await reasonFor(`assets/raus/${name}`), name).toEqual(refused)
    if (!(await tryFileSymlink(join(outside, 'geheim.png'), join(environment, ASSETS, 'raus.png'))))
      skip('Datei-Symlinks sind ohne zusätzliche Rechte nicht verfügbar.')
    await symlink(join(outside, 'fehlt.png'), join(environment, ASSETS, 'leer.png'))
    expect(await reasonFor('assets/raus.png')).toEqual(refused)
    expect(await reasonFor('assets/leer.png')).toEqual(refused)
  })

  it('eine Verknüpfung innerhalb des Ordners geht', async () => {
    await symlink(join(environment, '.scratch/ausleihe/prototype'), join(environment, ASSETS, 'innen'), folderLink)
    expect(await service().read(TICKET, 'assets/innen/entwurf.png')).toMatchObject({ kind: 'image' })
  })

  /** Die Tür, die der Ordner der Umgebung auf diesem System nimmt, und die von macOS und Windows. */
  const doors = [
    ['Tür dieses Systems', guardedDoor],
    ['verglichen', watchedDoor]
  ] as const

  describe.each(doors)(
    'auch für den Besitzer, %s: Wer beim Lesen den Ordner tauscht, bekommt kein Bild unter',
    (_, door) => {
      /** Tauscht `assets` gegen einen Verweis nach draußen, wo ein gleichnamiges Bild liegt. */
      async function swapper() {
        const outside = await outsideFolder()
        const assets = join(environment, ASSETS)
        const image = await readFile(join(FIXTURE, 'worktree/ausleihe/issues/assets/01-anzeige-1.png'))
        await writeFile(join(outside, '01-anzeige-1.png'), image)
        return {
          async swap() {
            await rename(assets, `${assets}-beiseite`)
            await symlink(outside, assets, folderLink)
          },
          async back() {
            await rm(assets)
            await rename(`${assets}-beiseite`, assets)
          }
        }
      }
      /** Der Port, dessen Tür `before` unmittelbar vor dem Zugriff und `after` nach jeder Antwort der Regel aufruft. */
      const filesWith = (hooks: { before?: () => Promise<void>; after?: () => Promise<void> }): EnvironmentFiles => ({
        ...environmentFiles,
        guarded: (closed) => {
          const inner = door(async (...asked) => {
            const answer = await closed(...asked)
            await hooks.after?.()
            return answer
          })
          const hooked = (own: Door): Door => ({
            ...own,
            within: (project) => hooked(own.within(project)),
            async read(target, step) {
              await hooks.before?.()
              return own.read(target, step)
            }
          })
          return filesThrough(hooked(inner))
        }
      })

      it('zwischen dem Auflösen des Pfads und dem Öffnen: abgewiesen', async () => {
        const { swap } = await swapper()
        let swaps = 0
        const files = filesWith({ before: async () => void (swaps++ === 0 && (await swap())) })
        expect(await service(files).read(TICKET, IMAGE)).toEqual(refused)
        expect(swaps).toBe(1)
      })

      it('nach jeder Antwort der Regel: das geprüfte Bild oder keines', async () => {
        const { swap, back } = await swapper()
        let turns = 0
        for (let turn = 1; ; turn++) {
          let asked = 0
          let result: 'getauscht' | 'verhindert' | undefined
          const files = filesWith({
            async after() {
              if (++asked !== turn) return
              // Die verglichene Tür fragt bei offener Datei: Unter Windows lässt sich ihr Ordner dann nicht umbenennen.
              result = await swap().then(
                () => 'getauscht' as const,
                (error: NodeJS.ErrnoException) => {
                  if (process.platform !== 'win32' || !['EPERM', 'EACCES', 'EBUSY'].includes(error.code ?? ''))
                    throw error
                  return 'verhindert' as const
                }
              )
            }
          })
          const read = await service(files).read(TICKET, IMAGE)
          // Festgehalten liest die Tür die geprüfte Datei zu Ende, sonst weist sie ab.
          if ('data' in read) expect(Buffer.from(read.data)).toEqual(await original('hauptordner'))
          if (result === 'verhindert') expect(read).toHaveProperty('data')
          if (!result) break
          turns++
          if (result === 'getauscht') await back()
        }
        expect(turns).toBeGreaterThan(0)
      })
    }
  )
})
