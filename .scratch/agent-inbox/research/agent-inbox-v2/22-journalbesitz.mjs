import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { appendFileSync, linkSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import * as v from 'valibot'

// Ausschließlich lokale Testdaten. Ein Verzeichnis steht für eine bestätigte Inbox.
const roles = ['desktop', 'stdio-a', 'stdio-b']
const record = v.pipe(
  v.string(),
  v.parseJson(),
  v.strictObject({
    pid: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(2147483647)),
    nonce: v.pipe(v.string(), v.uuid())
  })
)
const event = v.picklist(['started', 'done'])
const write = { flag: 'wx', flush: true }
const append = { flush: true }

function ownerFiles() {
  return readdirSync('.').filter((name) => name.startsWith('owner-'))
}

// Nur ein nachweislich beendeter Vorgänger gibt die nächste Nummer frei.
function predecessor() {
  const count = ownerFiles().length
  if (!count) return 0
  const parsed = v.safeParse(record, readFileSync('owner-' + count, 'utf8'))
  if (!parsed.success) return 'unavailable'
  try {
    process.kill(parsed.output.pid, 0)
    return 'busy'
  } catch (error) {
    return error.code === 'ESRCH' ? count : 'unavailable'
  }
}

function elect(previous) {
  if (typeof previous !== 'number') return previous
  const nonce = randomUUID()
  const pending = 'candidate-' + nonce
  writeFileSync(pending, JSON.stringify({ pid: process.pid, nonce }), write)
  try {
    linkSync(pending, 'owner-' + (previous + 1))
    return 'owner'
  } catch (error) {
    return error.code === 'EEXIST' ? 'busy' : 'unavailable'
  } finally {
    rmSync(pending)
  }
}

// Der Effektzähler wird vom Schreiber nie gelesen. Ein zweiter Start würde ihn erhöhen.
function deliver(cut, actor) {
  const content = readFileSync('journal', 'utf8')
  if (content !== '') {
    if (!content.endsWith('\n')) return 'uncertain'
    const events = content.trimEnd().split('\n')
    if (events.some((line) => !v.safeParse(event, line).success)) return 'uncertain'
    return events.join(',') === 'started,done' ? 'done' : 'uncertain'
  }
  if (cut === 'before') return 'paused'
  appendFileSync('journal', 'started\n', append)
  if (cut === 'reserved') return 'paused'
  appendFileSync('effects', actor + '\n', append)
  if (cut === 'executed') return 'paused'
  appendFileSync('journal', 'done\n', append)
  return 'executed'
}

async function worker() {
  let owner = false
  let previous = 'unavailable'
  let cut = 'after'
  const input = createInterface({ input: process.stdin })
  console.log('ready')
  for await (const command of input) {
    try {
      if (command === 'prepare') {
        previous = predecessor()
        console.log(typeof previous === 'number' ? 'candidate' : previous)
      } else if (command === 'elect') {
        const outcome = elect(previous)
        previous = 'unavailable'
        owner = outcome === 'owner'
        console.log(outcome)
      } else if (command === 'submit') {
        console.log('delivery-1')
      } else if (['before', 'reserved', 'executed', 'after'].includes(command)) {
        cut = command
        console.log('ready')
      } else if (roles.includes(command)) {
        console.log(owner ? deliver(cut, command) : 'busy')
      } else {
        console.log('unavailable')
      }
    } catch {
      console.log('unavailable')
    }
  }
}

function launch(cwd, role) {
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'worker'], {
    cwd,
    stdio: ['pipe', 'pipe', 'inherit'],
    windowsHide: true
  })
  const output = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
  const closed = once(child, 'close')
  async function receive() {
    const { value, done } = await output.next()
    assert(!done, role + ' hat seine Ausgabe vorzeitig geschlossen')
    return value
  }
  return {
    role,
    ready: receive(),
    async ask(command) {
      child.stdin.write(command + '\n')
      return receive()
    },
    async stop() {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
      await closed
    }
  }
}

// Der Prüfstand verbindet die drei getrennten stdio-Kanäle. Die Wahl treffen die Kinder.
async function race(clients) {
  // Alle Ziele kennen denselben freien Platz, bevor der erste Kandidat ihn belegen darf.
  const prepared = await Promise.all(clients.map((client) => client.ask('prepare')))
  assert(prepared.every((reply) => reply === 'candidate'))
  const replies = await Promise.all(clients.map((client) => client.ask('elect')))
  assert.equal(replies.filter((x) => x === 'owner').length, 1)
  assert.equal(replies.filter((x) => x === 'busy').length, clients.length - 1)
  const owner = clients[replies.indexOf('owner')]
  for (const other of clients.filter((x) => x !== owner)) {
    assert.equal(await other.ask('prepare'), 'busy')
    assert.equal(await other.ask(other.role), 'busy')
  }
  return owner
}

async function submit(clients, writer) {
  const requests = await Promise.all(clients.map((client) => client.ask('submit')))
  assert(requests.every((id) => id === 'delivery-1'))
  return Promise.all(clients.map((client) => writer.ask(client.role)))
}

async function exercise(cut, effects, replay) {
  const cwd = mkdtempSync(join(tmpdir(), 'minimap-22-'))
  const journal = join(cwd, 'journal')
  const counter = join(cwd, 'effects')
  writeFileSync(journal, '', write)
  writeFileSync(counter, '', write)
  const clients = roles.map((role) => launch(cwd, role))
  try {
    await Promise.all(clients.map(async (c) => assert.equal(await c.ready, 'ready')))
    const writer = await race(clients)
    assert.equal(await writer.ask(cut), 'ready')
    const first = await submit(clients, writer)
    assert.equal(first[0], cut === 'after' ? 'executed' : 'paused')
    await writer.stop()
    const survivors = clients.filter((c) => c !== writer)
    const next = await race(survivors)
    const recovered = await submit(survivors, next)
    assert.deepEqual(recovered, replay)
    assert.deepEqual(await submit(survivors, next), [replay[1], replay[1]])
    assert.deepEqual(
      readdirSync(cwd)
        .filter((f) => f.startsWith('owner-'))
        .sort(),
      ['owner-1', 'owner-2']
    )
    const lines = readFileSync(counter, 'utf8').split('\n').filter(Boolean)
    assert.equal(lines.length, effects)
    assert.equal(readFileSync(journal, 'utf8'), replay[1] === 'done' ? 'started\ndone\n' : 'started\n')
  } finally {
    await Promise.all(clients.map((c) => c.stop()))
    rmSync(cwd, { recursive: true, force: true })
  }
}

if (process.argv[2] === 'worker') {
  await worker()
} else {
  test('Unlesbare Eigentümerdaten sperren alle Kandidaten', async () => {
    const cwd = mkdtempSync(join(tmpdir(), 'minimap-22-'))
    writeFileSync(join(cwd, 'owner-1'), '{"pid":', write)
    const client = launch(cwd, 'stdio-a')
    try {
      await client.ready
      assert.equal(await client.ask('prepare'), 'unavailable')
      assert.equal(await client.ask('elect'), 'unavailable')
      assert.deepEqual(readdirSync(cwd), ['owner-1'])
    } finally {
      await client.stop()
      rmSync(cwd, { recursive: true, force: true })
    }
  })
  test('Abbruch vor Reservierung erlaubt genau eine Ausführung', () => exercise('before', 1, ['executed', 'done']))
  test('Abbruch nach Reservierung vor Wirkung sperrt den Neustart', () =>
    exercise('reserved', 0, ['uncertain', 'uncertain']))
  test('Abbruch nach Wirkung vor Ergebnis führt zu keiner Wiederholung', () =>
    exercise('executed', 1, ['uncertain', 'uncertain']))
  test('Abbruch nach Ergebnis erhält den Abschluss', () => exercise('after', 1, ['done', 'done']))
}
