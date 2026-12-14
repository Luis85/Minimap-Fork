import { openInbox, publish, snapshot } from '../support/inbox-fixture.mjs'
import { mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { e2eRoot, expect, find, inPage, test, waitUntil } from '../support/harness.mjs'
import { nordlicht } from '../support/nordlicht.mjs'
import { project } from '../support/shared.mjs'

const sessionId = '13a70caf-0000-4000-8000-000000000415'
const attachId = sessionId.slice(0, 8)
const threadId = '00000000-0000-4000-8000-000000000413'
const questionId = '00000000-0000-4000-8000-000000000414'
const actor = 'agent:orchestrator'
const ticket = '.scratch/e2e-autopilot-question/13-test.md'
const title = 'Autopilot fragt nach dem nächsten Schritt'
const answer = 'Ja.\nBitte mit dem nächsten Schritt fortfahren.'
const chat = join(project, '.minimap', 'chats', threadId)
const runFile = join(e2eRoot, 'inbox-autopilot-run.json')
const callFile = join(e2eRoot, 'inbox-autopilot-argv.json')
const agentsFile = join(e2eRoot, 'agents.json')
const archive = join(e2eRoot, 'desktop-sessions', 'demo-account', 'demo-project')
const record = 'local_' + sessionId + '.json'
const transcriptFolder = join(e2eRoot, 'claude', 'projects', project.replace(/[^a-zA-Z0-9]/g, '-'))
const jobFolder = join(e2eRoot, 'claude', 'jobs', attachId)
const jobFile = join(jobFolder, 'state.json')
const transcriptFile = join(transcriptFolder, sessionId + '.jsonl')
const runPhase = async () => JSON.parse(await readFile(runFile, 'utf8')).run.phase
const orchestrator = () =>
  inPage(async (id) => (await window.minimap.sessions.list()).sessions.find((session) => session.id === id), sessionId)

nordlicht(({ openProject }) => {
  test('hält einen bekannten Autopilot-Lauf an und setzt ihn aus der Inbox mit der Antwort fort', async () => {
    test.setTimeout(60_000)
    const agents = await readFile(agentsFile, 'utf8')
    const createdAt = new Date().toISOString()
    const cwd = await realpath(project)
    try {
      await mkdir(join(project, '.minimap', 'chats'), { recursive: true })
      await mkdir(join(project, '.scratch', 'e2e-autopilot-question'), { recursive: true })
      await writeFile(join(project, ticket), '# 13: Freigabe\n')
      // Das Raster hängt auch bei offener Inbox an. Nur im Testprofil hält der Archiveintrag
      // die Session aus dem Raster, damit der Autopilot den freien Hintergrundzugang bekommt.
      await publish(archive, record, JSON.stringify({ cliSessionId: sessionId, isArchived: true }))
      await mkdir(transcriptFolder, { recursive: true })
      await writeFile(
        transcriptFile,
        JSON.stringify({
          sessionId,
          cwd,
          timestamp: createdAt,
          type: 'user',
          message: { role: 'user', content: 'Orchestrator für den Inbox-Ersatzlauf.' }
        }) + '\n'
      )
      await openProject()
      await openInbox()
      await waitUntil(async () => (await orchestrator())?.archived, {
        timeoutMsg: 'Der Hauptprozess kennt die Testsession noch nicht als archiviert.'
      })
      await writeFile(
        agentsFile,
        JSON.stringify([
          ...JSON.parse(agents),
          {
            id: attachId,
            sessionId,
            cwd,
            kind: 'background',
            state: 'done',
            startedAt: Date.now() - 15_000
          }
        ])
      )
      await waitUntil(
        async () => {
          const session = await orchestrator()
          return session?.location === 'background' && session.status === 'free'
        },
        { timeoutMsg: 'Der Orchestrator ist nicht frei im Hintergrund.' }
      )
      const { checkout } = await waitUntil(async () => {
        const current = await snapshot()
        return current.baseline > 0 && current.checkout !== undefined && current
      })
      await writeFile(
        runFile,
        JSON.stringify({
          root: cwd,
          run: {
            sessionId,
            actor,
            threadId,
            questionId,
            ticket,
            cwd,
            checkout,
            startedAt: Date.parse(createdAt) - 15_000,
            phase: 'active'
          }
        })
      )
      await mkdir(chat, { recursive: true })
      await publish(
        chat,
        'thread.md',
        [
          '---',
          'schema_version: 1',
          'id: ' + threadId,
          'title: ' + title,
          'created_at: ' + createdAt,
          'created_by: ' + actor,
          'participants: [human:owner, ' + actor + ']',
          '---',
          ''
        ].join('\n')
      )
      await publish(
        chat,
        questionId + '.md',
        [
          '---',
          'schema_version: 1',
          'id: ' + questionId,
          'thread_id: ' + threadId,
          'created_at: ' + createdAt,
          'from: ' + actor,
          'to: [human:owner]',
          'kind: question',
          'correlation_id: ' + questionId,
          'expects_response: true',
          'session_id: ' + sessionId,
          'references: [{kind: ticket, path: ' + ticket + '}]',
          '---',
          'Darf ich weitermachen?',
          ''
        ].join('\n')
      )

      await waitUntil(
        async () => {
          const phase = await runPhase()
          if (phase !== 'waiting') throw new Error('Laufphase: ' + phase)
          return true
        },
        {
          timeout: 20_000,
          timeoutMsg: 'Der freie Orchestrator hielt nicht an.'
        }
      )
      await find('button.view-row*=Alle Sessions').click()
      const attention = find('button*=' + title, find('.inbox-attention-links'))
      await expect(attention).toBeVisible()
      await attention.click()
      await find('.inbox-question textarea').fill(answer)
      await mkdir(jobFolder, { recursive: true })
      await writeFile(
        jobFile,
        JSON.stringify({
          backend: 'daemon',
          cwd,
          sessionId,
          state: 'stopped',
          respawnFlags: [
            '--setting-sources',
            '',
            '--settings',
            JSON.stringify({ disableAllHooks: true }),
            '--strict-mcp-config',
            '--permission-mode',
            'dontAsk'
          ]
        })
      )
      await find('button=Antworten', find('.inbox-question')).click()
      await waitUntil(async () => (await runPhase()) === 'resumed', {
        timeout: 20_000,
        timeoutMsg: 'Der Orchestrator wurde nicht fortgesetzt.'
      })
      expect(JSON.parse(await readFile(callFile, 'utf8'))).toEqual(['--bg', '--resume', sessionId, '--', answer])
      expect(
        JSON.parse(await readFile(agentsFile, 'utf8')).find((entry) => entry.sessionId === sessionId)?.status
      ).toBe('busy')
    } finally {
      await writeFile(agentsFile, agents)
      await rm(transcriptFile, { force: true })
      await rm(runFile, { force: true })
      await rm(callFile, { force: true })
      await rm(jobFile, { force: true })
      await rm(chat, { recursive: true, force: true })
      await rm(join(project, ticket), { force: true })
      await rm(join(archive, record), { force: true })
    }
  })
})
