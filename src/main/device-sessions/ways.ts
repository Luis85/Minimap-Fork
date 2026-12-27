/**
 * Die Wege des Handys, für die es am Tor noch keine Operation gibt: eine feste Liste (Übergang, Abweichung von E167; Grund
 * im Plan `.scratch/remote-control/specs/`). Jeder Aufruf erkennt das Gerät neu und prüft sein Recht, auch nach einem
 * Entzug bei offener Verbindung; was während des Lesens endet, geht nicht mehr hinaus. Die Liste darf nur kürzer werden,
 * ein neuer Weg bekommt eine Operation (`tests/unit/main/remote-control/ways.test.ts`). Am Server von
 * `minimap serve --remote` sperrt sie zusätzlich `adapters/remote-control/served-ways.ts`.
 */
import type { RemoteAction, RemoteReceipt } from '../../shared/remote'
import type { PairedDevice, RemoteChat } from '../ports/remote-control'

/** `paired`: jedes gekoppelte Gerät; `both`: es braucht beide Rechte. */
type Right = 'paired' | 'control' | 'start' | 'both'

type Beside = Pick<
  RemoteChat,
  'image' | 'find' | 'projects' | 'groups' | 'update' | 'ideas' | 'works' | 'abouts' | 'inbox' | 'agents' | 'pages'
>
/** Was die Freigabe dafür mitbringt. */
export type BesideGate = Beside & {
  pulls: Pick<RemoteChat['pulls'], 'waiting' | 'sync' | 'readAtOnce' | 'hand'>
}

/** Jeder Weg mit dem Recht, das er braucht. `update` und `available` nennen nichts aus einem Projekt. */
export const besideWays = {
  image: 'paired',
  find: 'paired',
  update: 'paired',
  'projects.list': 'paired',
  'projects.open': 'start',
  'groups.list': 'paired',
  'groups.order': 'control',
  'ideas.place': 'start',
  'ideas.publish': 'start',
  'works.look': 'start',
  'works.publish': 'start',
  'abouts.readAtOnce': 'paired',
  'abouts.read': 'paired',
  'abouts.linked': 'paired',
  'pulls.waiting': 'paired',
  'pulls.sync': 'paired',
  'pulls.readAtOnce': 'paired',
  'pulls.hand': 'start',
  'inbox.available': 'paired',
  'inbox.list': 'paired',
  'inbox.read': 'paired',
  'inbox.act': 'start',
  'agents.available': 'paired',
  'agents.list': 'paired',
  'agents.read': 'paired',
  'agents.order': 'both',
  'pages.list': 'paired',
  'pages.read': 'paired',
  'pages.file': 'paired',
  'pages.ticket': 'paired',
  'pages.allow': 'control'
} as const satisfies Record<string, Right>

/** Aktionen ohne Operation. „Alles erlauben“ einschalten braucht beide Rechte (E329), siehe `act`. Die eigene wartende Nachricht nimmt zurück und setzt fort, wer sie auch schicken darf. */
export const besideDecisions = {
  favorite: 'control',
  move: 'control',
  rename: 'control',
  archive: 'control',
  unlink: 'control',
  wake: 'control',
  daily: 'control',
  events: 'control',
  'allow-all': 'control',
  withdraw: 'paired',
  'go-on': 'paired'
} as const satisfies Partial<Record<RemoteAction['decision'], Right>>

export const isBesideGate = (decision: RemoteAction['decision']): decision is keyof typeof besideDecisions =>
  Object.hasOwn(besideDecisions, decision)

const holds = (device: PairedDevice | undefined, right: Right): boolean => {
  if (!device || right === 'paired') return !!device
  return right === 'both' ? device.control && device.start : device[right]
}

type Way = keyof typeof besideWays
type Changing = Extract<Way, `${string}.${'open' | 'order' | 'publish' | 'hand' | 'act' | 'allow'}`>
type Method = (...args: never[]) => unknown

/** Umhüllt jeden Weg für ein Gerät; `device` erkennt es bei jedem Aufruf neu. */
export function deviceWays(ways: BesideGate, device: () => PairedDevice | undefined) {
  const has = (right: Right) => holds(device(), right)
  function require(right: Right): void {
    if (!has(right)) throw new Error('gone')
  }
  /** Lesen: ohne Recht nichts, auch wenn es erst währenddessen wegfiel. */
  function reads<M extends Method>(
    way: Exclude<Way, Changing>,
    run: M,
    rightFor?: (...args: Parameters<M>) => Right
  ): M {
    const guarded = (...args: Parameters<M>) => {
      const right = rightFor?.(...args) ?? besideWays[way]
      require(right)
      const value = run(...args)
      if (!(value instanceof Promise)) return value
      return value.then((read: unknown) => {
        require(right)
        return read
      })
    }
    // Dieselben Eingaben und Ausgaben wie `run`; das kann TypeScript an der Hülle nicht ablesen.
    return guarded as M
  }
  /** Ändern: Ohne Recht beginnt der Dienst gar nicht erst; vor dem Schreiben fragt er noch einmal. */
  const orders =
    <I, O>(way: Changing, run: (input: I, authorized: () => boolean) => O, refused: () => O) =>
    (input: I, authorized: () => boolean): O => {
      const allowed = () => authorized() && has(besideWays[way])
      return allowed() ? run(input, allowed) : refused()
    }
  const missing = async () => ({ reason: 'missing' as const })
  const gone = async () => ({ reason: 'gone' as const })
  const { projects, groups, ideas, works, abouts, pulls, inbox, agents, pages } = ways
  return {
    image: reads('image', ways.image),
    // Dateinamen und Tickets eines Projekts erfährt nur, wer damit dort auch etwas tun darf.
    find: reads('find', ways.find, (scope) => ('session' in scope ? 'control' : 'start')),
    update: reads('update', ways.update),
    projects: { list: reads('projects.list', projects.list), open: orders('projects.open', projects.open, missing) },
    groups: {
      list: reads('groups.list', groups.list),
      order: orders('groups.order', groups.order, () => ({ reason: 'gone' as const }))
    },
    ideas: { place: reads('ideas.place', ideas.place), publish: orders('ideas.publish', ideas.publish, gone) },
    works: { look: reads('works.look', works.look), publish: orders('works.publish', works.publish, gone) },
    abouts: {
      readAtOnce: reads('abouts.readAtOnce', abouts.readAtOnce),
      read: reads('abouts.read', abouts.read),
      linked: reads('abouts.linked', abouts.linked)
    },
    pulls: {
      waiting: reads('pulls.waiting', pulls.waiting),
      sync: reads('pulls.sync', pulls.sync),
      readAtOnce: reads('pulls.readAtOnce', pulls.readAtOnce),
      hand: orders('pulls.hand', pulls.hand, missing)
    },
    inbox: {
      available: inbox.available,
      list: reads('inbox.list', inbox.list),
      read: reads('inbox.read', inbox.read),
      act: orders('inbox.act', inbox.act, missing)
    },
    agents: {
      available: agents.available,
      list: reads('agents.list', agents.list),
      read: reads('agents.read', agents.read),
      order: orders('agents.order', agents.order, missing)
    },
    pages: {
      list: reads('pages.list', pages.list),
      read: reads('pages.read', pages.read),
      file: reads('pages.file', pages.file),
      ticket: reads('pages.ticket', pages.ticket),
      allow: orders('pages.allow', pages.allow, missing)
    },
    async act(
      input: Pick<RemoteAction, 'decision'> & { on?: unknown },
      decision: keyof typeof besideDecisions,
      authorized: () => boolean,
      run: (allowed: () => boolean) => Promise<RemoteReceipt>
    ): Promise<RemoteReceipt> {
      const right = decision === 'allow-all' && input.on ? 'both' : besideDecisions[decision]
      const allowed = () => authorized() && has(right)
      return allowed() ? run(allowed) : { reason: 'gone' }
    }
  }
}
