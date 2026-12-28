// Eigenschaft: Eine laufende Session hinter einem Fenster im Tray hält den Kern aus `minimap serve`, auch wenn Minimap ihren
// Stand nicht mehr erfährt (agenten-zugriff/33, E263, KERN33-12). Den Auslöser setzt ein Terminal, kein Fenster der App;
// darum hier und in keinem Job. Gerüst und Grenzen wie in `kern-ohne-fenster.e2e.mjs`; `claude agents` ist das
// Ersatzteil über `agents.json`. Alle Gründe und Wege prüfen tests/unit/main/quit/held.test.ts und
// tests/unit/main/app/serve-core.busy.test.ts.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { canOpenWindows, serveProfile, rootWithoutSandbox } from '../support/serve-terminal.mjs'

const ready = { timeout: 30_000 }

/** @param {number} pid */
function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ESRCH') return false
    throw error
  }
}

if (!rootWithoutSandbox)
  test('Ein Client startet, liest und beendet einen nativen Chat ohne Fenster', async () => {
    const profile = await serveProfile({ chats: true })
    try {
      await profile.grant('control')
      const terminal = profile.serve({ folders: [profile.root] })
      await expect.poll(terminal.text, ready).toContain('Kern bereit')
      /** @param {...string} args */
      async function ask(...args) {
        const reply = await profile.run('sessions', ...args, '--json')
        expect(reply.exitCode, reply.stdout + reply.stderr).toBe(0)
        return JSON.parse(reply.stdout).result
      }
      const { session } = await ask('start', '--kind', 'native', '--provider', 'codex', '--prompt', 'Hallo')
      expect((await ask('list')).sessions).toContainEqual(
        expect.objectContaining({ id: session, kind: 'native', lifecycle: 'live' })
      )
      const sent = await ask('send', '--session', session, '--prompt', 'Weiter')
      expect(sent.session).toBe(session)
      const first = await profile.firstLine('sessions', 'timeline', '--session', session, '--json')
      expect(first).toMatchObject({
        ok: true,
        result: { snapshot: { events: expect.arrayContaining([expect.objectContaining({ kind: 'text-delta' })]) } }
      })
      expect(first.result.seq).toBeGreaterThanOrEqual(sent.sequence)
      expect(await ask('end', '--session', session)).toEqual({ session })
      expect(await ask('get', '--session', session)).toMatchObject({ id: session, lifecycle: 'ended' })
      expect(await profile.pages()).toBe(0)
    } finally {
      await profile.close()
    }
  })

// sessions/79, A24: Jeder Aufruf von run ist ein eigener CLI-Prozess. Die PTY meldet selbst
// jede gestartete Instanz, damit eine zweite, im Register nicht mehr sichtbare PTY ebenfalls auffällt.
if (!rootWithoutSandbox)
  test('Zwei Clients starten ohne Fenster nur eine direkte PTY und derselbe Kern beendet sie', async () => {
    test.setTimeout(120_000)
    const profile = await serveProfile({ chats: true })
    try {
      await profile.grant('control')
      const terminal = profile.serve({ folders: [profile.root] })
      await expect.poll(terminal.text, ready).toContain('Kern bereit')
      const door = await profile.door()
      /** @param {...string} args */
      async function ask(...args) {
        const reply = await profile.run('sessions', ...args, '--json')
        const answer = JSON.parse(reply.stdout)
        expect(reply.exitCode === 0, reply.stdout + reply.stderr).toBe(answer.ok)
        return answer
      }
      const start = () =>
        ask('start', '--kind', 'terminal', '--provider', 'codex', '--prompt', 'Prozesskennung hinterlegen')
      const replies = await Promise.all([start(), start()])
      expect(replies).toContainEqual(expect.objectContaining({ ok: false, reason: 'session-busy' }))
      expect(replies).toContainEqual(expect.objectContaining({ ok: true }))
      const { session } = replies.find((reply) => reply.ok).result
      const pids = () =>
        readFile(join(profile.root, 'direct-agent.pid'), 'utf8').then(
          (text) => text.trim().split('\n').filter(Boolean).map(Number),
          () => []
        )
      await expect.poll(pids, ready).toHaveLength(1)
      const [pid] = await pids()
      if (!pid || pid < 1 || !Number.isSafeInteger(pid)) throw new Error('Ungültige Prozesskennung des Testagenten')
      expect(alive(pid)).toBe(true)
      expect(await profile.pages()).toBe(0)
      expect(await profile.run('serve')).toEqual({ stdout: 'Kern läuft schon\n', stderr: '', exitCode: 0 })
      await profile.expectOneCore()
      expect(await profile.door()).toBe(door)
      expect(terminal.exitCode()).toBeUndefined()
      expect((await ask('list')).result.sessions).toContainEqual(
        expect.objectContaining({ id: session, kind: 'terminal', lifecycle: 'detached' })
      )
      expect(alive(pid)).toBe(true)
      expect(await ask('end', '--session', session)).toMatchObject({ ok: true, result: { session } })
      await expect.poll(() => alive(pid), ready).toBe(false)
      expect(await ask('get', '--session', session)).toMatchObject({
        ok: true,
        result: { id: session, lifecycle: 'ended' }
      })
      expect(await pids()).toEqual([pid])
      expect(await profile.pages()).toBe(0)
    } finally {
      await profile.close()
    }
  })

// Eine Umgebung öffnet nur ein Fenster.
if (canOpenWindows)
  test.describe('Eigenschaft › Sessions ohne Fenster', () => {
    if (rootWithoutSandbox) return
    /** @type {Awaited<ReturnType<typeof serveProfile>>} */
    let profile
    test.beforeEach(async () => {
      profile = await serveProfile({ tray: true })
    })
    test.afterEach(() => profile.close())

    test('Nach hartem Ende mit laufender Session ersetzt der nächste Kern die Tür und öffnet nichts von selbst', async () => {
      const first = profile.serve()
      await expect.poll(first.text, ready).toContain('Kern bereit')
      await profile.setSession('busy')
      await profile.openProject()
      await expect
        .poll(() => profile.inPage('window.minimap.sessions.list().then(({sessions})=>sessions[0]?.status)'), ready)
        .toBe('running')
      const previous = await profile.door()
      await first.signalCore('SIGKILL')
      await expect.poll(first.exitCode, ready).toBeDefined()
      expect(await profile.door()).toBe(previous)
      await profile.setSession('idle')
      const next = profile.serve()
      await expect.poll(next.text, ready).toContain('Kern bereit')
      expect(await profile.door()).not.toBe(previous)
      expect(await profile.pages()).toBe(0)
      expect((await profile.run('view', 'windows')).exitCode).toBe(3)
      next.interrupt()
      await expect.poll(next.exitCode, ready).toBe(0)
      expect(profile.doorOpen()).toBe(false)
    })

    test('Eine laufende Session hält den Kern, eine ruhende nicht', async () => {
      const terminal = profile.serve()
      await expect.poll(terminal.text, ready).toContain('Kern bereit')
      await profile.setSession('busy')
      await profile.openProject()
      await profile.closeWindow()
      await expect.poll(profile.windowsShown).toBe(0)
      // Der Kern kennt die Session, sobald er die Liste der CLI von Claude gelesen hat.
      await expect
        .poll(() => profile.inPage(`window.minimap.sessions.list().then(({ sessions }) => sessions[0]?.status)`), ready)
        .toBe('running')
      const refused = await profile.runInTerminal('stop')
      expect(refused).toEqual({ text: expect.stringContaining('(session-running)'), exitCode: 1 })
      terminal.interrupt()
      await expect.poll(terminal.text, ready).toContain('Kern läuft weiter: eine Session läuft')
      terminal.close()
      await expect.poll(terminal.exitCode, ready).toBeDefined()
      await new Promise((done) => setTimeout(done, 2_000))
      expect(profile.doorOpen()).toBe(true)
      await profile.setSession('idle')
      await expect.poll(profile.doorOpen, ready).toBe(false)
    })

    test('Geht der Stand einer laufenden Session ohne Transkript verloren, hält sie den Kern trotzdem', async () => {
      const terminal = profile.serve()
      await expect.poll(terminal.text, ready).toContain('Kern bereit')
      await profile.setSession('busy')
      await profile.openProject()
      await profile.closeWindow()
      const listed = () => profile.inPage(`window.minimap.sessions.list().then(({ sessions }) => sessions.length)`)
      await expect.poll(listed, ready).toBe(1)
      await profile.breakSessions()
      // Nach mehreren Abfragen ohne Antwort gilt auch der letzte Stand nicht mehr: Die Liste ist leer.
      await expect.poll(listed, { timeout: 60_000 }).toBe(0)
      const refused = await profile.runInTerminal('stop')
      expect(refused).toEqual({ text: expect.stringContaining('(not-checked)'), exitCode: 1 })
      expect(terminal.exitCode()).toBeUndefined()
      await profile.setSession('idle')
      await expect.poll(listed, { timeout: 60_000 }).toBe(1)
      expect((await profile.runInTerminal('stop')).exitCode).toBe(0)
    })

    // agenten-zugriff/68; jede Zeile der Tabelle prüft tests/unit/main/quit/held-without-claude.test.ts.
    test('Eine frühere Session hält den Kern, solange Claude Code nicht antwortet, und nicht, wenn es fehlt', async () => {
      const terminal = profile.serve()
      await expect.poll(terminal.text, ready).toContain('Kern bereit')
      await profile.leaveSession()
      await profile.breakSessions()
      await profile.openProject()
      await profile.closeWindow()
      const listed = () => profile.inPage(`window.minimap.sessions.list().then(({ sessions }) => sessions.length)`)
      await expect.poll(listed, ready).toBe(1)
      // Bis zur ersten Antwort steht nur fest, dass nichts feststeht.
      await expect
        .poll(() => profile.runInTerminal('stop'), ready)
        .toEqual({ text: expect.stringContaining('Antwort von Claude Code nicht lesbar (not-checked)'), exitCode: 1 })
      terminal.interrupt()
      await expect.poll(terminal.text, ready).toContain('(Antwort von Claude Code nicht lesbar)')
      await profile.removeClaude()
      expect((await profile.runInTerminal('stop')).exitCode).toBe(0)
      await expect.poll(terminal.exitCode, ready).toBe(0)
    })

    test('Fehlt Claude Code, endet der Kern mit dem Terminal, auch neben einer früheren Session', async () => {
      await profile.leaveSession()
      await profile.removeClaude()
      const terminal = profile.serve()
      await expect.poll(terminal.text, ready).toContain('Kern bereit')
      await profile.openProject()
      await profile.closeWindow()
      const listed = () => profile.inPage(`window.minimap.sessions.list().then(({ sessions }) => sessions.length)`)
      await expect.poll(listed, ready).toBe(1)
      terminal.close()
      await expect.poll(profile.doorOpen, ready).toBe(false)
    })
  })

if (canOpenWindows && !rootWithoutSandbox)
  test('Nach einem Absturz im Lauf gibt Fortsetzen im Chat denselben Verlauf frei', async () => {
    const profile = await serveProfile({ chats: true })
    try {
      const first = profile.serve()
      await expect.poll(first.text, ready).toContain('Kern bereit')
      await profile.openProject()
      const phase = await profile.inPage(`(async () => {
        const api = window.minimap.native
        const { value } = await api.open('codex')
        const { sessionId } = value.snapshot
        await api.rename({ sessionId, name: 'Migration' })
        const result = await api.start({
          sessionId, commandId: 'migration', prompt: 'Migration läuft', references: [],
          options: { model: 'm', profile: 'read-only', effort: null }
        })
        return result.value?.snapshot.phase ?? result.reason
      })()`)
      expect(phase).toBe('active')
      await first.signalCore('SIGKILL')
      await expect.poll(first.exitCode, ready).toBeDefined()
      const second = profile.serve()
      await expect.poll(second.text, ready).toContain('Kern bereit')
      await profile.openProject()
      const read = profile.inPage
      await expect
        .poll(
          () =>
            read(`(() => {
        if (!document.querySelector('#session-tree')) document.querySelector('#ribbon-workspace')?.click()
        const row = [...document.querySelectorAll('#session-tree [role=treeitem]')].find(el => el.textContent.includes('Migration'))
        row?.click()
        return !!row
      })()`),
          ready
        )
        .toBe(true)
      const resume =
        "[...document.querySelectorAll('footer button')].find(el => el.textContent.trim() === 'Fortsetzen')"
      await expect.poll(() => read('!!' + resume), ready).toBe(true)
      await read(resume + '.click()')
      await expect
        .poll(
          () =>
            read(
              `document.body.innerText.includes('Migration läuft') && !!document.querySelector('textarea[aria-label="Nachricht"]:enabled')`
            ),
          ready
        )
        .toBe(true)
    } finally {
      await profile.close()
    }
  })
