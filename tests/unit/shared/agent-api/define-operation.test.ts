import { describe, expect, expectTypeOf, it } from 'vitest'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import {
  AGENT_API_REASONS,
  AGENT_API_VERSION,
  defineOperation,
  findOperation,
  isCall,
  isMcpTool,
  isStream,
  REASON_EXIT_CODES,
  reasonClass,
  traitsOf,
  type AgentOperation,
  type OperationIdOf,
  type ReasonOf
} from '@src/shared/agent-api/define-operation'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { ACCESS_REASONS } from '@src/shared/agent-api/access'
import { echo, EXAMPLE_OPERATIONS, follow, peek } from '@tests/support/agent-api-example'

describe('defineOperation (agenten-zugriff/14)', () => {
  it('nimmt eine Operation mit allen Angaben und gibt sie unverändert zurück', () => {
    expect(peek).toMatchObject({ id: 'demo.peek', access: 'see', effect: 'navigate', needsApp: false })
    expect(peek.reasons).toEqual({ 'no-window': 'absent' })
    expect(findOperation(EXAMPLE_OPERATIONS, 'demo.peek')).toBe(peek)
    expect(findOperation(EXAMPLE_OPERATIONS, 'demo.nichts')).toBeUndefined()
  })

  it('jede Kennung im Katalog ist <bereich>.<verb>, klein geschrieben', () => {
    const operationId = /^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/
    for (const operation of [...AGENT_OPERATIONS, ...EXAMPLE_OPERATIONS]) expect(operation.id).toMatch(operationId)
    expect('View.Show').not.toMatch(operationId)
    expect('view.show.more').not.toMatch(operationId)
  })

  it('Typen: Kennungen und Gründe kommen aus dem Katalog', () => {
    expectTypeOf<OperationIdOf<typeof EXAMPLE_OPERATIONS>>().toEqualTypeOf<'demo.echo' | 'demo.peek'>()
    expectTypeOf<'no-window'>().toExtend<ReasonOf<typeof peek>>()
    expectTypeOf<'access-pending'>().toExtend<ReasonOf<typeof peek>>()
    // @ts-expect-error Ansicht, Sehen oder Steuern: „Aus“ verlangt keine Operation
    defineOperation({ ...peek, id: 'demo.off', access: 'off' })
  })

  it('der Kern hat Anwendungsfall 1, 2, das ECS (studio-ecs/33, 35), die Autopiloten (workflows/78), core.status (agenten-zugriff/34), catalog.* (agenten-zugriff/39), board.* (workflow-board/67, 71) und den eigenen Chat (remote-control/127, 138, 139, 143, 211), die Fassung Hauptnummer.Nebennummer', () => {
    // Bewusst wörtlich: Eine neue Operation fällt hier auf, auch eine, die einschaltet oder Rechte erweitert.
    expect(KERNEL_OPERATIONS.map(({ id }) => id)).toEqual([
      'view.windows',
      'view.show',
      'view.capture',
      'open.view',
      'open.file',
      'open.session',
      'open.ticket',
      'go.back',
      'view.highlight',
      'ecs.list',
      'ecs.inspect',
      'ecs.edit',
      'ecs.simulate',
      'ecs.explain',
      'ecs.replay',
      'autopilots.events',
      'autopilots.list',
      'autopilots.propose',
      'autopilots.withdraw',
      'chat.rename',
      'chat.branch',
      'chat.subscribe',
      'chat.subscriptions',
      'chat.unsubscribe',
      'chat.schedule',
      'chat.scheduled',
      'chat.unschedule',
      'chat.request-pages',
      'chat.links',
      'core.status',
      'core.start-recording',
      'core.stop-recording',
      'core.recording',
      'catalog.list',
      'catalog.describe',
      'board.show',
      'board.create-ticket',
      'board.move-ticket',
      'board.watch',
      'board.watch-config',
      'board.watch-templates',
      'board.watch-map',
      'board.check-root',
      'board.ticket-image',
      'board.plan-templates',
      'board.check-files',
      'board.feature-plans',
      'board.review-history',
      'board.point-evidence',
      'board.point-asset',
      'board.extra-choices',
      'board.return-history',
      'board.recheck-files',
      'board.independent-review',
      'board.runbook',
      'board.review-notes',
      'board.review-design',
      'board.assignment',
      'board.check-criterion',
      'board.remove-criterion',
      'board.plan-criterion',
      'board.add-criterion',
      'board.resolve-ticket',
      'board.reopen-ticket',
      'board.archive-ticket',
      'board.restore-ticket',
      'board.add-reference',
      'board.remove-reference',
      'board.link-session',
      'board.unlink-session',
      'board.set-status',
      'board.create-feature',
      'board.edit-feature',
      'board.assign-epic',
      'board.sunset-feature',
      'board.revive-feature',
      'board.link-feature-session',
      'board.unlink-feature-session',
      'board.link-epic-session',
      'board.set-review-history',
      'board.save-config',
      'board.store-config-in-repo',
      'board.save-template',
      'board.delete-template',
      'board.seed-templates',
      'board.save-local-template',
      'board.delete-local-template',
      'board.seed-local-templates',
      'board.undo-quick-acceptance',
      'board.report-bug',
      'board.write-point-text',
      'board.add-point-asset',
      'board.remove-point-asset',
      'board.choose-extra',
      'board.save-runbook',
      'board.begin-assignment',
      'board.begin-review-notes',
      'board.correct-review-notes',
      'board.add-review-note',
      'board.edit-review-note',
      'board.publish-review-note',
      'board.withdraw-objection',
      'board.remove-review-note',
      'board.hand-off-review-notes',
      'board.confirm-review-notes',
      'board.reopen-confirmed-notes',
      'board.decide-ticket',
      'board.quick-accept-ticket',
      'board.adopt-independent-review',
      'board.set-feature-autopilot',
      'board.set-feature-fastlane',
      'board.set-independent-review',
      'board.open-import-source',
      'board.survey-import',
      'board.preview-import',
      'board.run-import',
      'board.ticket-copy',
      'board.show-ticket-copy',
      'workflows.list',
      'workflows.open',
      'workflows.version',
      'workflows.inspect',
      'workflows.export-file',
      'workflows.skill-state',
      'workflows.watch-runs',
      'workflows.watch-triggers',
      'workflows.watch-stack',
      'workflows.list-runs',
      'workflows.show-run',
      'workflows.list-triggers',
      'workflows.startable-agents',
      'workflows.effect-plan',
      'workflows.run-basis',
      'workflows.grant',
      'workflows.revoke',
      'workflows.save-secret',
      'workflows.activate',
      'workflows.request-grant',
      'workflows.list-grant-requests',
      'workflows.withdraw-grant-request',
      'workflows.pending-grant-requests',
      'workflows.decide-grant-request',
      'remote.grants',
      'remote.decide-grant',
      'workflows.start',
      'workflows.repeat',
      'workflows.test-service',
      'workflows.deactivate',
      'workflows.catch-up',
      'workflows.pause',
      'workflows.resume',
      'workflows.stop',
      'workflows.cancel',
      'workflows.restart',
      'workflows.fork',
      'workflows.compensate',
      'workflows.answer',
      'workflows.retry',
      'workflows.reconcile',
      'workflows.intercept',
      'workflows.ask-assistant',
      'workflows.create',
      'workflows.save',
      'workflows.copy',
      'workflows.rename',
      'workflows.archive',
      'workflows.remove',
      'workflows.publish',
      'workflows.restore',
      'workflows.import-draft',
      'workflows.skill-write',
      'workflows.skill-rename',
      'workflows.skill-remove',
      'access.journal',
      'access.grant',
      'access.pre-grant',
      'client-tokens.create',
      'client-tokens.revoke',
      'devices.set-rights',
      'devices.revoke',
      'devices.revoke-all',
      'devices.accept-certificate',
      'devices.activity',
      'feedback.list',
      'feedback.read',
      'feedback.save',
      'feedback.remove',
      'feedback.prepare-restart',
      'feedback.restart',
      'feedback.preview',
      'feedback.publish',
      'feedback.reconcile',
      'events.subscribe',
      'project-kit.status',
      'project-kit.preview',
      'project-kit.write',
      'project-kit.remove',
      'sessions.list',
      'sessions.get',
      'sessions.read',
      'sessions.watch',
      'sessions.start',
      'sessions.end',
      'sessions.send',
      'sessions.steer',
      'sessions.interrupt',
      'sessions.timeline',
      'sessions.answer',
      'providers.connection',
      'providers.runtime',
      'providers.capabilities',
      'native.discover',
      'native.folder-files',
      'native.folder-skills',
      'native.folders',
      'sessions.rename',
      'remote.screen',
      'remote.input',
      'remote.projects',
      'remote.arrange-pull',
      'remote.change-pull-check',
      'remote.rank-backlog',
      'remote.report-view',
      'remote.mark-read',
      'remote.answer-question',
      'remote.checks',
      'remote.check-content',
      'remote.check-document',
      'remote.order-check',
      'remote.access-requests',
      'remote.decide-access'
    ])
    expect(AGENT_API_VERSION).toMatch(/^\d+\.\d+$/)
  })

  it('nur der Katalog selbst löst ohne Stufe keine Anfrage an den Nutzer aus (E184)', () => {
    // Bewusst wörtlich: Wer still ablehnt, dem kann niemand Zugriff geben, denn der Nutzer erfährt nichts davon.
    expect(AGENT_OPERATIONS.filter(({ asksForAccess }) => asksForAccess === false).map(({ id }) => id)).toEqual([
      'catalog.list',
      'catalog.describe'
    ])
  })

  it('nur core.status, der Katalog, die gekoppelten Geräte, Feedback, offene Projekte und die Installation von Git (git/08) gelten für das ganze Profil (E80, E148)', () => {
    // Bewusst wörtlich: Jede antwortet auch, wenn die Umgebung des Aufrufers nicht offen ist.
    expect(AGENT_OPERATIONS.filter(({ wholeProfile }) => wholeProfile).map(({ id }) => id)).toEqual([
      'core.status',
      'catalog.list',
      'catalog.describe',
      'devices.set-rights',
      'devices.revoke',
      'devices.revoke-all',
      'devices.accept-certificate',
      'devices.activity',
      'feedback.list',
      'feedback.read',
      'feedback.save',
      'feedback.remove',
      'feedback.prepare-restart',
      'feedback.restart',
      'feedback.preview',
      'feedback.publish',
      'feedback.reconcile',
      'remote.projects',
      'remote.report-view',
      'git.watch-requirement'
    ])
    expect(REASON_EXIT_CODES[reasonClass(AGENT_OPERATIONS, 'environment-not-open')]).toBe(4)
  })

  it('jeder allgemeine Grund hat eine Klasse; Zugriff ist 3, Eingabe 2, App 5, Sonst 1', () => {
    expect(reasonClass(AGENT_OPERATIONS, 'invalid-input')).toBe('input')
    expect(reasonClass(AGENT_OPERATIONS, 'unknown-operation')).toBe('input')
    for (const reason of [...ACCESS_REASONS, 'no-caller', 'human-only'])
      expect(reasonClass(AGENT_OPERATIONS, reason)).toBe('access')
    expect(reasonClass(AGENT_OPERATIONS, 'no-window')).toBe('absent')
    expect(reasonClass(AGENT_OPERATIONS, 'app-not-running')).toBe('app')
    expect(reasonClass(AGENT_OPERATIONS, 'api-version-mismatch')).toBe('app')
    expect(reasonClass(AGENT_OPERATIONS, 'extension-off')).toBe('app')
    expect(reasonClass(AGENT_OPERATIONS, 'reply-too-large')).toBe('other')
    expect(AGENT_API_REASONS).toContain('too-many-streams')
    expect(reasonClass(AGENT_OPERATIONS, 'too-many-streams')).toBe('other')
    expect(reasonClass(AGENT_OPERATIONS, 'operation-failed')).toBe('other')
    expect(AGENT_API_REASONS.map((reason) => REASON_EXIT_CODES[reasonClass(AGENT_OPERATIONS, reason)])).not.toContain(0)
  })

  it('revision-changed, ein Grund des Fachs, ist ein Konflikt mit Exitcode 6', () => {
    expect(reasonClass(AGENT_OPERATIONS, 'revision-changed')).toBe('conflict')
    expect(REASON_EXIT_CODES.conflict).toBe(6)
    expect(new Set(Object.values(REASON_EXIT_CODES)).size).toBe(Object.keys(REASON_EXIT_CODES).length)
  })
})

describe('die Merkmale (agenten-zugriff/40)', () => {
  it('ohne Angabe: nicht nur der Mensch, kein MCP-Werkzeug, experimentell, nicht zerstörend', () => {
    const { mcpTool: _, ...bare } = echo
    const none = { humanOnly: false, mcpTool: false, stability: 'experimental', destructive: false }
    expect(traitsOf(defineOperation(bare))).toEqual(none)
    expect(traitsOf(follow)).toEqual(none)
    expect(traitsOf({ ...bare, callers: 'own-runs' })).toEqual(none)
  })

  it('jedes steht als Feld am Eintrag', () => {
    const full = defineOperation({
      ...echo,
      callers: 'human',
      mcpTool: true,
      stability: 'stable',
      destructive: true
    })
    expect(traitsOf(full)).toEqual({ humanOnly: true, mcpTool: true, stability: 'stable', destructive: true })
  })

  it('Typen: „nur der Mensch“ und „nur eigene Läufe“ schließen einander aus, ein Strom ist nie ein Werkzeug', () => {
    // @ts-expect-error Beides zugleich geht nicht (E145)
    defineOperation({ ...echo, callers: ['own-runs', 'human'] })
    // @ts-expect-error Ein Strom ist nie ein MCP-Werkzeug
    const stream: AgentOperation = { ...follow, mcpTool: true }
    expect(isMcpTool(stream)).toBe(false)
  })

  it('nur der Mensch darf auf den direkten Aufruf aus dem Fenster beschränkt werden (release/08)', () => {
    const direct = defineOperation({ ...peek, callers: 'human', directWindow: true })
    const stream = defineOperation({ ...follow, callers: 'human', directWindow: true })
    expect(direct.directWindow).toBe(true)
    expect(stream.directWindow).toBe(true)
    expectTypeOf({ ...peek, directWindow: true as const }).not.toMatchTypeOf<AgentOperation>()
    expectTypeOf({ ...peek, directWindow: true, callers: 'device' } as const).not.toMatchTypeOf<AgentOperation>()
    expectTypeOf({ ...follow, directWindow: true, callers: 'own-runs' } as const).not.toMatchTypeOf<AgentOperation>()
  })

  it('im Katalog löschen nur Vorlagen, Prüfverlauf, Entwürfe von Notizen und von Workflows (workflow-board/85), Skill-Ordner (87) und lokale Rückmeldungen (release/08) endgültig, und nur für den Menschen sind, wer Zugriff hat und bekommt (agenten-zugriff/44), wontfix (workflow-board/72), Vorlagen im Profil (workflow-board/81), die Prüfnotizen des Menschen und Zusatzänderungen (82), was Workflows dürfen (workflow-board/89), Freigaben in Läufen (91), Workflows als Skill (87), Abnahme, Marken und unabhängige Prüfung (86) und das Projekt-Kit (geteilte-domaene/11)', () => {
    // Bewusst wörtlich: Wer eins der Merkmale vergibt, trägt die Kennung hier ein.
    expect(AGENT_OPERATIONS.filter((one) => traitsOf(one).destructive).map(({ id }) => id)).toEqual([
      'board.set-review-history',
      'board.delete-template',
      'board.delete-local-template',
      'board.remove-review-note',
      'workflows.remove',
      'workflows.skill-write',
      'workflows.skill-rename',
      'workflows.skill-remove',
      'feedback.remove',
      // Die Datei eines Checks (checks/09); Skript und Läufe bleiben.
      'checks.remove'
    ])
    expect(AGENT_OPERATIONS.filter((one) => traitsOf(one).humanOnly).map(({ id }) => id)).toEqual([
      'board.set-status',
      'board.save-local-template',
      'board.delete-local-template',
      'board.seed-local-templates',
      'board.choose-extra',
      'board.add-review-note',
      'board.edit-review-note',
      'board.publish-review-note',
      'board.withdraw-objection',
      'board.remove-review-note',
      'board.hand-off-review-notes',
      'board.confirm-review-notes',
      'board.reopen-confirmed-notes',
      'board.decide-ticket',
      'board.quick-accept-ticket',
      'board.adopt-independent-review',
      'board.set-feature-autopilot',
      'board.set-feature-fastlane',
      'board.set-independent-review',
      'workflows.grant',
      'workflows.revoke',
      'workflows.save-secret',
      'workflows.activate',
      'workflows.pending-grant-requests',
      'workflows.decide-grant-request',
      'workflows.answer',
      'workflows.skill-write',
      'workflows.skill-rename',
      'workflows.skill-remove',
      'access.journal',
      'access.grant',
      'access.pre-grant',
      'client-tokens.create',
      'client-tokens.revoke',
      'devices.set-rights',
      'devices.revoke',
      'devices.revoke-all',
      'devices.accept-certificate',
      'devices.activity',
      'feedback.list',
      'feedback.read',
      'feedback.save',
      'feedback.remove',
      'feedback.prepare-restart',
      'feedback.restart',
      'feedback.preview',
      'feedback.publish',
      'feedback.reconcile',
      'project-kit.preview',
      'project-kit.write',
      'project-kit.remove'
    ])
  })
})

describe('die Art „Strom“ (agenten-zugriff/38)', () => {
  it('trägt je ein Schema für Momentaufnahme und Änderung; ohne Angabe ist eine Operation ein Aufruf', () => {
    expect(follow).toMatchObject({ kind: 'stream', snapshot: expect.anything(), change: expect.anything() })
    expect([echo, peek, follow].map(isStream)).toEqual([false, false, true])
    expect([echo, peek, follow].map(isCall)).toEqual([true, true, false])
  })

  it('die übrigen Felder gelten für beide Arten: Gründe mit Klasse, eigenes Schema, eigene Läufe', () => {
    const own = defineOperation({ ...follow, publishedInput: { type: 'object' }, callers: 'own-runs' })
    expect(own).toMatchObject({ publishedInput: { type: 'object' }, callers: 'own-runs' })
    expect(reasonClass([own], 'no-window')).toBe('absent')
    expectTypeOf<'no-window'>().toExtend<ReasonOf<typeof follow>>()
    expectTypeOf<OperationIdOf<readonly [typeof follow]>>().toEqualTypeOf<'demo.follow'>()
    expectTypeOf(follow).toExtend<AgentOperation>()
  })

  it('Typen: ein Strom ohne beide Schemas oder mit Ausgabe, ein Aufruf mit Momentaufnahme gehen nicht', () => {
    const { snapshot, change, ...bare } = follow
    // @ts-expect-error Ohne Änderung ist es kein Strom
    defineOperation({ ...bare, snapshot })
    // @ts-expect-error Ohne Momentaufnahme ist es kein Strom
    defineOperation({ ...bare, change })
    // @ts-expect-error Ein Strom hat keine Ausgabe
    defineOperation({ ...follow, output: snapshot })
    // @ts-expect-error Ein Aufruf hat keine Momentaufnahme
    defineOperation({ ...echo, snapshot })
    expect(bare).not.toHaveProperty('snapshot')
  })
})
