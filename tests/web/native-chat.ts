import { createPinia } from 'pinia'
import { createApp } from 'vue'
import * as v from 'valibot'
import repair from '../../fixtures/native-review/repair.json'
import { nativeReview, comparedLines } from '../../src/shared/sessions/native-review'
import { nativeChangesResult } from '../../src/shared/sessions/native-changes'
import { native, conversation } from '../../src/shared/contract/native'
import { savedDraft } from '../../src/shared/sessions/native-draft'
import { applyNativeEvent, nativeEvent } from '../../src/shared/sessions/native-session'
import { filledEntry } from '../../src/shared/contract/values'
import { clipboard } from '../../src/shared/contract/clipboard'
import { setLanguage } from '../../src/renderer/src/composables/use-i18n'
import NativeChat from '../../src/renderer/src/components/sessions/NativeChat.vue'
import '../../src/renderer/src/styles.css'
import '../../src/renderer/src/sessions/status.css'
import type { FakeTransport } from '../support/fake-transport'

const sidebarFile = 'src/authentication/session/restore-previously-confirmed-browser-session-after-restart.test.ts'
/** Die Seitenleiste hat 380 px, auch wenn das Fenster breiter ist. Kein echter Anbieter. */
function sidebarRun(fake: FakeTransport, value: v.InferOutput<typeof conversation>, scenario: string) {
  const { sessionId } = value.snapshot
  const runId = 'sidebar'
  const turn = v.parse(conversation.entries.history.item, {
    commandId: runId,
    prompt: 'Prüfe die Wiederanmeldung nach einem Neustart.',
    references: [{ kind: 'file', entry: sidebarFile }],
    events: []
  })
  value.history.push(turn)
  function record(body: object, publish = false) {
    const event = v.parse(nativeEvent, { sessionId, runId, sequence: value.snapshot.sequence + 1, ...body })
    const next = applyNativeEvent(value.snapshot, event)
    if ('reason' in next) throw Error(next.reason)
    value.snapshot = next
    turn.events.push(event)
    if (publish) fake.emit(native.updated, event)
  }
  const approval = scenario === 'approval' || scenario === 'claude'
  if (scenario === 'claude')
    value.snapshot = v.parse(conversation.entries.snapshot, { ...value.snapshot, providerId: 'claude' })
  record({
    kind: 'started',
    config: {
      cwd: '/nordlicht',
      profile: approval ? 'approval' : 'read-only',
      model: 'demo',
      effort: null,
      ...(scenario === 'approval' ? { shell: true } : {})
    }
  })
  record({ kind: 'text-delta', text: 'Ich prüfe, ob die App nach dem Neustart das richtige Konto verwendet.' })
  if (scenario === 'steer') {
    fake.answer(native.steer, (input) => {
      if (input.sessionId !== sessionId || input.runId !== runId) return { reason: 'wrong-run' }
      record({ kind: 'steered', text: input.text }, true)
      return { value: true }
    })
  } else if (scenario !== 'queue') {
    const request =
      scenario === 'claude'
        ? {
            kind: 'file',
            actionId: 'edit',
            requestId: 'edit-once',
            subject: 'src/login.ts',
            change: { operation: 'edit', preview: '- return previousSession\n+ return verifiedSession' }
          }
        : {
            kind: approval ? 'command' : 'question',
            actionId: 'check',
            requestId: 'permission',
            subject: approval ? 'npm test -- ' + sidebarFile : 'Welchen Anmeldeweg soll ich zuerst prüfen?'
          }
    record({ kind: 'requested', request })
    fake.answer(native.answer, (input) => {
      if (input.requestId !== request.requestId || input.subject !== request.subject) return { reason: 'wrong-request' }
      const { decision, requestId, actionId } = input
      record({ kind: 'resolved', decision, requestId, actionId }, true)
      record({ kind: 'completed' }, true)
      return { value: true }
    })
  }
  fake.answer(native.interrupt, () => {
    record({ kind: 'interrupted' }, true)
    return { value: true }
  })
}

/** Eine Session ohne Laufzeit für den Tastatur- und Split-Test unter /?view=native. */
export function showNativeChat(fake: FakeTransport) {
  const sessionId = '0b2bcfa8-161a-4896-ae95-df56a14b722f'
  const config = { model: 'demo', cwd: '/nordlicht', effort: null, profile: 'read-only' }
  const value = v.parse(conversation, {
    snapshot: {
      phase: 'free',
      sequence: 0,
      lastRun: { runId: 'demo', config, result: { kind: 'completed' } },
      contextUsage: { used: 48640, limit: 128000 },
      providerId: 'fake',
      accountId: 'local',
      threadId: 'demo',
      sessionId
    },
    history: []
  })
  const query = new URLSearchParams(location.search)
  const reviewMode = query.has('review')
  const sidebar = query.get('sidebar')
  function add(prompt: string, answer: string) {
    const run = reviewMode ? repair.runs[value.history.length] : undefined
    const runId = String(value.history.length + 1)
    const event = () => ({ sessionId, runId, sequence: ++value.snapshot.sequence })
    const turn = v.parse(conversation.entries.history.item, {
      commandId: runId,
      prompt,
      events: [
        { ...event(), kind: 'started', config },
        { ...event(), kind: 'text-delta', text: answer },
        ...(run?.exitCode === 0
          ? [
              {
                ...event(),
                kind: 'tool',
                tool: {
                  actionId: 'edit',
                  action: 'file',
                  status: 'completed',
                  provenance: 'provider',
                  target: repair.entry,
                  diff: { text: repair.patch, coverage: 'unknown', base: null }
                }
              }
            ]
          : []),
        {
          ...event(),
          kind: 'tool',
          tool: {
            actionId: 'test',
            action: 'command',
            status: run?.status ?? 'completed',
            provenance: 'observed',
            target: 'npm test',
            output: run ? { text: run.output, truncated: false } : undefined,
            exitCode: run?.exitCode ?? 0
          }
        },
        { ...event(), kind: 'completed' }
      ]
    })
    value.history.push(turn)
  }
  if (sidebar) {
    sidebarRun(fake, value, sidebar)
  } else if (reviewMode) {
    add('Teste die Anmeldung.', 'Ein Test schlägt fehl.')
    add('Korrigiere den Rückgabewert und prüfe die Änderung.', 'Die Änderung ist im Arbeitsordner.')
    fake.answer(native.review, () => ({
      value: v.parse(nativeReview, {
        entry: repair.entry,
        cwd: config.cwd,
        source: repair.after,
        state: 'text',
        base: repair.base,
        version: repair.version,
        diff: comparedLines(repair.before, repair.after),
        patch: repair.patch,
        partial: false
      })
    }))
  } else {
    add(
      'Wie funktioniert die Anmeldung?',
      'Der Browser bestätigt die Anmeldung. Die App prüft anschließend das Konto und öffnet die Session im Projektordner.'
    )
    add(
      'Was passiert, wenn ich das Fenster schließe?',
      'Der Auftrag läuft weiter. Beim nächsten Öffnen lädt die App den aktuellen Stand und ergänzt die fehlenden Nachrichten.'
    )
  }
  fake.answer(native.saveDraft, ({ draft }) => {
    if (sidebar === 'steer') sessionStorage.setItem('test-draft', JSON.stringify(draft))
    return { value: true }
  })
  fake.answer(native.snapshot, () => {
    const raw = sidebar === 'steer' && sessionStorage.getItem('test-draft')
    return { value: raw ? { ...value, draft: v.parse(savedDraft, JSON.parse(raw)) } : value }
  })
  let staged = false
  let restored = false
  fake.answer(native.changes, ({ scope, commandId }) => {
    const workspace = scope === 'worktree'
    const actions = workspace ? [staged ? 'unstage' : 'stage'] : ['revert']
    const show = reviewMode && !restored && (scope !== 'turn' || commandId !== '1')
    return {
      value: v.parse(nativeChangesResult, {
        cwd: config.cwd,
        partial: false,
        turns: value.history.map(({ commandId, prompt }) => ({ commandId, prompt })),
        files: show
          ? [
              {
                entry: repair.entry,
                version: repair.version,
                sequence: 7,
                state: 'modified',
                origin: workspace ? 'workspace' : 'agent',
                actions,
                before: repair.before,
                after: repair.after,
                hunks: [{ start: 3, removed: ['  return !active'], added: ['  return active'] }]
              }
            ]
          : []
      })
    }
  })
  fake.answer(native.changeFile, ({ action }) => {
    if (action === 'revert') restored = true
    else staged = action === 'stage'
    return { value: true }
  })
  fake.answer(native.files, () => ({
    value: v.parse(v.array(filledEntry), sidebar ? [sidebarFile] : ['src/main.ts', 'src/index.ts', 'README.md'])
  }))
  fake.answer(native.skills, () => ({ value: ['review', 'commit'] }))
  fake.answer(native.capabilities, () => ({
    value: {
      version: '1',
      models: [
        { id: 'demo', efforts: ['low', 'medium', 'high'], defaultEffort: null, images: true },
        { id: 'compact', efforts: ['low', 'medium'], defaultEffort: 'low', images: false }
      ],
      profiles: sidebar === 'approval' || sidebar === 'claude' ? ['read-only', 'approval'] : ['read-only'],
      features: {
        stream: 'confirmed',
        references: 'confirmed',
        steer: sidebar === 'steer' ? 'confirmed' : 'unsupported',
        skills: sidebar === 'claude' ? 'unsupported' : 'confirmed',
        attachments: 'confirmed',
        ...(sidebar === 'approval' || sidebar === 'claude'
          ? ({ sandbox: 'confirmed', 'file-approval': 'confirmed', 'command-approval': 'confirmed' } as const)
          : {})
      }
    }
  }))
  fake.answer(native.start, ({ prompt, references }) => {
    add(prompt, 'Nachricht im Testfenster empfangen.')
    value.history.at(-1)!.references = references
    return { value }
  })
  fake.answer(clipboard.writeText, () => ({ ok: true }))
  setLanguage(query.get('lang') === 'en' ? 'en' : 'de')
  const style = sidebar ? 'height:100dvh;width:380px' : 'height:100dvh'
  createApp(NativeChat, { sessionId: value.snapshot.sessionId, title: 'Anmeldung prüfen', cwd: config.cwd, style })
    .use(createPinia())
    .mount('#app')
}
