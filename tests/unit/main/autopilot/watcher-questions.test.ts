// Der Wächter stellt die Zeile `**Frage:**` im Ticket eines Laufs dem Nutzer (agent-inbox/13): vor dem Urteil über den
// Lauf, genau einmal, auch nach einem Neustart; ohne Inbox endet der Lauf wie bisher mit *Frage offen*.
import { describe, expect, it } from 'vitest'
import { ENV, path, settled, ticket, world } from './watcher-world'

const QUESTION = '**Frage:** Welches Format?\nCSV oder JSON?'

type World = ReturnType<typeof world>
const lastRun = (w: World) => w.autopilot.stateOf(ENV).runs.at(-1)

async function look(w: World) {
  w.refresh()
  await w.listed()
  await settled()
  return lastRun(w)
}

/** Ein laufendes Ticket, das der Wächter schon gesehen hat. */
async function running(inbox: boolean) {
  const w = world()
  w.inbox.on = inbox
  w.board.tickets = [ticket('01')]
  w.configure({ on: true })
  w.open()
  await settled()
  w.succeed('01')
  await settled()
  w.tick(60_000)
  await look(w)
  return w
}

const write = (w: World, comments: string) =>
  (w.board.tickets = w.board.tickets.map((entry) => ({ ...entry, comments })))

async function asked() {
  const w = await running(true)
  write(w, QUESTION)
  w.idle('01')
  expect(await look(w)).toMatchObject({ result: 'deciding' })
  return w
}

describe('Wächter: Rückfrage aus dem Ticket (agent-inbox/13)', () => {
  it('fragt mit den Angaben des Laufs, und der Lauf wartet schon in derselben Lesung', async () => {
    const w = await running(true)
    const before = w.published.length
    write(w, QUESTION)
    w.idle('01')
    const run = await look(w)
    expect(w.askQuestion).toHaveBeenCalledExactlyOnceWith(ENV, {
      ticket: path('01'),
      title: 'T01',
      startedAt: run!.start,
      sessionId: 's-01',
      cwd: '/wt/f-01',
      line: 1,
      text: 'Welches Format?\nCSV oder JSON?'
    })
    expect(run).toMatchObject({ result: 'deciding', question: { threadId: 'chat-1', messageId: 'frage-1' } })
    expect(run?.end).toBeUndefined()
    // Dazwischen stand der Lauf nie auf „Frage offen“ und das Ticket nie unter „Hängengeblieben“.
    const results = w.published.slice(before).flatMap(({ runs }) => runs.map(({ result }) => result))
    expect(results).not.toContain('question-open')
    expect(w.published.at(-1)!.stuck).toEqual([])
  })

  it('fragt dieselbe Zeile nie wieder, auch nicht nach einem Neustart; eine weitere ist eine weitere Frage', async () => {
    const w = await asked()
    await look(w)
    expect(w.askQuestion).toHaveBeenCalledOnce()

    const again = world(w.appData)
    again.inbox.on = true
    again.inbox.asked.push(...w.inbox.asked)
    again.board.tickets = w.board.tickets
    again.sessions.push(...w.sessions)
    again.worktrees.push(...w.worktrees)
    again.tick(120_000)
    again.open()
    await settled()
    expect(await look(again)).toMatchObject({ result: 'deciding' })
    expect(again.askQuestion).not.toHaveBeenCalled()

    again.inbox.asked[0]!.state = 'finished'
    write(again, QUESTION + '\n\n**Frage:** Und das Trennzeichen?')
    expect(await look(again)).toMatchObject({ result: 'deciding', question: { messageId: 'frage-2' } })
    expect(again.askQuestion).toHaveBeenCalledOnce()
  })

  it('ohne Inbox endet der Lauf wie bisher mit „Frage offen“', async () => {
    const w = await running(false)
    write(w, QUESTION)
    w.idle('01')
    const run = await look(w)
    expect(run).toMatchObject({ result: 'question-open' })
    expect(run?.end).toBeDefined()
    await look(w)
    expect(w.askQuestion).toHaveBeenCalledOnce()
  })

  it('läuft nach der Antwort weiter', async () => {
    const answered = await asked()
    answered.inbox.asked[0]!.state = 'finished'
    answered.sessions[0]!.status = 'running'
    expect(await look(answered)).toMatchObject({ result: 'running' })
    expect(lastRun(answered)?.question).toBeUndefined()
  })

  it('braucht dich, wenn die Frage ohne Antwort geschlossen ist, auch beim nächsten Blick', async () => {
    const closed = await asked()
    closed.inbox.asked[0]!.state = 'dismissed'
    expect(await look(closed)).toMatchObject({ result: 'needs-you' })
    expect(await look(closed)).toMatchObject({ result: 'needs-you' })
    expect(lastRun(closed)?.end).toBeUndefined()
  })

  it('nennt den Grund einer Antwort oder Freigabe, die zwischen zwei Blicken nicht hinausging (cli-aufrufe/57)', async () => {
    const w = await running(true)
    w.idle('01')
    w.unsent.push({ id: 'release-1', sessionId: 's-01', failure: 'too-large' })
    await w.listed()
    await settled()
    expect(lastRun(w)).toMatchObject({ result: 'needs-you', failure: 'too-large' })
  })
})
