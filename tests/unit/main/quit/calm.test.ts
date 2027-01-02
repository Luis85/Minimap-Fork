/** Ruhe vor einem stillen Update (remote-control/121, Entscheidung 2 in `nahtlos.md`): je Grund ein Fall. */
import { expect, it, vi } from 'vitest'
import { busyWith, type Busy } from '@src/main/quit'
import { absolutePath } from '@src/shared/brands'
import { session } from '@tests/unit/builders'

const root = absolutePath('/projekt')

function calm() {
  return {
    windows: { environmentPages: () => [{ environment: { path: root, name: 'Projekt' }, page: { id: 1 } }] },
    terminals: { anyStopping: () => false, shellPrograms: async () => [] as object[] },
    openSessions: async () => [session({ id: 'fertig', status: 'free', location: 'background' })],
    native: { runningCount: () => 0, outstanding: () => false },
    messageWaits: () => false,
    extensions: { running: () => 0 },
    sandboxes: { mayAsk: () => false },
    autopilot: { runs: () => [] as object[], starting: () => 0 },
    workflows: { read: () => ({ value: undefined }) as object },
    hasProtectedPage: () => false,
    unsaved: async () => false
  }
}
type Parts = ReturnType<typeof calm>
const look = (over: Partial<Parts> = {}) => busyWith({ ...calm(), ...over } as never)
const workflowRun = (status: string, environment: string = root) => ({
  read: () => ({ value: { runs: [{ environment, run: { checkpoints: [{ state: { status } }] } }] } })
})

it('ist ruhig, wenn nichts läuft und nichts verloren ginge', async () => {
  expect(await look()).toBeUndefined()
})

it.each<[string, Busy, Partial<Parts>]>([
  ['eine Session endet gerade', 'stopping', { terminals: { ...calm().terminals, anyStopping: () => true } }],
  ['eine Sandbox ist offen', 'sandbox', { sandboxes: { mayAsk: () => true } }],
  ['ein Chat antwortet oder wartet auf eine Freigabe', 'chat', { native: { ...calm().native, runningCount: () => 1 } }],
  ['eine Nachricht vom Handy wartet', 'message', { messageWaits: () => true }],
  ['der Verlauf ist nicht gesichert', 'history', { native: { ...calm().native, outstanding: () => true } }],
  ['eine Erweiterung arbeitet', 'extension', { extensions: { running: () => 2 } }],
  ['der Autopilot startet ein Ticket', 'autopilot', { autopilot: { runs: () => [], starting: () => 1 } }],
  [
    'ein Lauf des Autopiloten ist offen',
    'autopilot',
    { autopilot: { runs: () => [{ ticket: 'a', start: 1, result: 'needs-you' }], starting: () => 0 } }
  ],
  ['ein Workflow läuft', 'workflow', { workflows: workflowRun('running') }],
  ['ein Workflow wartet auf eine Antwort', 'workflow', { workflows: workflowRun('waiting') }],
  ['die Läufe sind nicht lesbar', 'workflow', { workflows: { read: () => ({ reason: 'corrupt' }) } }],
  ['ein Fenster hat Ungespeichertes', 'unsaved', { unsaved: async () => true }],
  [
    'eine Session läuft',
    'session',
    { openSessions: async () => [session({ id: 's', status: 'running', location: 'background' })] }
  ],
  [
    'in einem Terminal läuft ein Programm',
    'terminal',
    { terminals: { ...calm().terminals, shellPrograms: async () => [{ program: { running: true } }] } }
  ],
  ['die Sessions sind nicht lesbar', 'unreadable', { openSessions: () => Promise.reject(Error('weg')) }]
])('bleibt offen: %s', async (_name, reason, over) => {
  expect(await look(over)).toBe(reason)
})

it('zählt beendete Läufe und Läufe geschlossener Projekte nicht', async () => {
  expect(await look({ workflows: workflowRun('completed') })).toBeUndefined()
  expect(await look({ workflows: workflowRun('running', '/anderes') })).toBeUndefined()
  const runs = () => [{ ticket: 'a', start: 1, end: 2, result: 'in-review' }]
  expect(await look({ autopilot: { runs, starting: () => 0 } })).toBeUndefined()
})

it('sieht zuletzt noch einmal nach: Während der Fragen kann ein Chat beginnen', async () => {
  const runningCount = vi.fn(() => 1).mockReturnValueOnce(0)
  expect(await look({ native: { runningCount, outstanding: () => false } })).toBe('chat')
})

it('wartet auch bei einer geschützten Eingabe auf der Startseite ohne Projekt', async () => {
  expect(await look({ windows: { environmentPages: () => [] }, hasProtectedPage: () => true })).toBe('unsaved')
})

it('erkennt eine neue Eingabe während der Rückfragen vor einem stillen Update', async () => {
  let protectedPage = false
  const unsaved = async () => {
    protectedPage = true
    return false
  }
  expect(await look({ unsaved, hasProtectedPage: () => protectedPage })).toBe('unsaved')
})
