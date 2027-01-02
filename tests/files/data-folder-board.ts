/**
 * Die Zeilen der Operationen `board.*` für die Suite über Minimaps Datenordner (`data-folder-operations.ts`,
 * workflow-board/71 und 79): wie jede fragt und woran die Probe sieht, dass sie etwas aus dem Ordner nennt.
 */
import { dirname, join } from 'node:path'
import { nodeMarkdownSource } from '../../src/main/adapters/node-files/markdown-source'
import { sha256OfText } from '../../src/main/adapters/node-hash'
import type { AgentApiGate } from '../../src/main/agent-api'
import { pathPlatform } from '../../src/main/adapters/platform'
import { agentView } from '../../src/main/ports/data-folder'
import type { EnvironmentServices } from '../../src/main/ports/environment-services'
import type { TicketCopyViews } from '../../src/main/ports/ticket-copy-views'
import { workflowDefaults } from '../../src/main/workflow/config-store'
import { revisedConfig } from '../../src/main/workflow/follow'
import { createReviewNotes } from '../../src/main/workflow'
import { defaultImportFields } from '../../src/shared/workflow/import/mapping'
import type { AbsolutePath } from '../../src/shared/brands'
import { DRAFT_QUESTION, draftReply, fakeAssistant } from '../fakes/assistant-runtime'
import { boardParts, boardPartsAt, boardServicesOver, servicesOf } from '../fakes/agent-board'
import { codex, ownAgent } from '../support/agent-api-example'
import { HEAD, LOG_ID, RETURN_ID, reviewedTicket, reviewSources } from '../support/reviewed-ticket'
import type { OperationRow } from './data-folder-operations'
import { SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from './data-folder-world'

type Reviewed = ReturnType<typeof reviewedTicket>
/** Eine Notiz, die der Nutzer schon übergeben hat; damit darf ein Agent weiterarbeiten. */
const HANDED = { id: '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9f77', version: 2 }

const GATE_CALLERS = ['minimap-agent', 'external'] as const
/** Liegt der Ordner an einem festen Ort der Umgebung, kann der Datenordner nicht darunter liegen. */
const FIXED_PLACE = ['inside', 'link'] as const
const NO_LINKS = ['inside'] as const

/** Das Tor dieser Welt mit den Diensten eines Falls. */
type GateOver = (
  world: DataFolderWorld,
  more: { services: EnvironmentServices; ticketCopies?: TicketCopyViews }
) => {
  answer(operation: string, input: unknown, kind: (typeof GATE_CALLERS)[number]): Promise<{ answer: object }>
  gate: Pick<AgentApiGate, 'subscribe'>
}

export const TICKET = `.scratch/bereich/issues/01-${SECRET_NAME}.md`
export const TICKET_TEXT = `# 01: ${SECRET_NAME} ${SECRET_TEXT}\n\n**What to build:** ${SECRET_TEXT}\n\n**Type:** task\n\n**Status:** ready-for-agent\n`

/** Dasselbe mit einem abgehakten Kriterium. */
const CLOSABLE = `${TICKET_TEXT}\n## Abnahmekriterien\n\n- [x] a\n`

/**
 * Dieselben Dienste, nachdem der Besitzer das Board gelesen hat (agenten-zugriff/78): Ihr gemeinsames Gedächtnis kennt
 * dann jedes Ticket, auch die gesperrten.
 */
async function seenByOwner(services: EnvironmentServices, environment: AbsolutePath): Promise<EnvironmentServices> {
  await services.use('board', { caller: { kind: 'owner' }, environment }, (board) => board.read(environment))
  return services
}

/**
 * Eine Operation des Boards. Sein Ordner ist eine Einstellung und darf auch über dem Datenordner in ihn zeigen. `inputOf` bekommt das abgelegte Ticket und seinen Stand, wie ihn der Besitzer liest.
 */
const onBoard = (
  gateOver: GateOver,
  operation: string,
  inputOf: (path: string, revision: string) => object,
  beside: Readonly<Record<string, string>> = {},
  said: (answer: unknown) => unknown = (answer) => answer
): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored: { [TICKET]: TICKET_TEXT, ...beside },
    callers: GATE_CALLERS,
    async call(world, caller) {
      const { environment, files } = world
      const path = world.entry(TICKET)
      const root = path.slice(0, path.indexOf('/bereich/'))
      const parts = boardPartsAt(files, { root, environment })
      const services = await seenByOwner(servicesOf(boardServicesOver(parts)), environment)
      const { dataFolder: _rule, ...raw } = files
      const read = await raw.readText(environment, path)
      const input = inputOf(path, 'version' in read ? read.version : '')
      const told = await gateOver(world, { services }).answer(operation, input, caller as (typeof GATE_CALLERS)[number])
      return said(told.answer)
    }
  })
})

/**
 * Eine Operation des Boards, deren Antwort keinen Namen nennt oder nur den aus der Eingabe: `found` sagt, ob sie die
 * abgelegten Dateien sah.
 */
const askedOnBoard = (
  gateOver: GateOver,
  operation: string,
  stored: Readonly<Record<string, string>>,
  inputOf: (world: DataFolderWorld) => object,
  found: (value: Record<string, unknown>) => boolean,
  situations?: typeof FIXED_PLACE
): OperationRow => ({
  files: 'rule',
  probe: () => ({
    ...{ stored, callers: GATE_CALLERS },
    ...(situations && { situations }),
    async call(world, caller) {
      const services = await seenByOwner(servicesOf(boardServicesOver(boardParts(world.files))), world.environment)
      const kind = caller as (typeof GATE_CALLERS)[number]
      const { answer } = await gateOver(world, { services }).answer(operation, inputOf(world), kind)
      if ('reason' in answer) return answer
      return 'value' in answer && found(answer.value as Record<string, unknown>) ? SECRET_NAME : ''
    }
  })
})

/**
 * Eine Operation über die Prüfung eines Tickets (workflow-board/79). Was sie nennt, liegt im Profil; ob ein Aufrufer es
 * lesen darf, sagt der Ort des Tickets. `found`: Die Antwort nennt keinen Namen, sagt aber, dass sie gelang.
 */
const onReview = (
  gateOver: GateOver,
  operation: string,
  inputOf: (ticket: Reviewed, environment: string) => object = ({ path }) => ({ ticket: path }),
  found?: (value: Record<string, unknown>) => boolean,
  situations?: typeof NO_LINKS
): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored: Object.fromEntries(
      Object.entries(reviewedTicket(TICKET, SECRET_TEXT).files).flatMap(([path, content]) =>
        // Die Dateien der Probe sind Text; das Bild braucht keine der Fragen.
        path.endsWith('.png') ? [] : [[path, typeof content === 'string' ? content : new TextDecoder().decode(content)]]
      )
    ),
    callers: GATE_CALLERS,
    ...(situations && { situations }),
    async call(world, caller) {
      const { environment, files } = world
      const ticket = reviewedTicket(world.entry(TICKET), SECRET_TEXT)
      const parts = boardPartsAt(files, { environment, root: ticket.path.slice(0, ticket.path.indexOf('/bereich/')) })
      ticket.save(parts.reviewProfile, environment)
      const notes = createReviewNotes(parts.reviewProfile)
      const note = { kind: 'note', revision: 'r1', anchor: { kind: 'ticket' }, text: SECRET_TEXT } as const
      notes.change(environment, ticket.path, { kind: 'create', id: HANDED.id, note }, 'human')
      notes.change(environment, ticket.path, { kind: 'handoff', targets: [{ ...HANDED, version: 1 }] }, 'human')
      const given = servicesOf(boardServicesOver({ ...parts, review: reviewSources() }))
      const services = await seenByOwner(given, environment)
      const kind = caller as (typeof GATE_CALLERS)[number]
      const { answer } = await gateOver(world, { services }).answer(operation, inputOf(ticket, environment), kind)
      if (!found || !('value' in answer)) return answer
      return found(answer.value as Record<string, unknown>) ? SECRET_NAME : answer
    }
  })
})

/** Schreiben zur Prüfung (workflow-board/82): Die Antwort nennt keinen Namen; dass es einen Wert gibt, genügt. */
const written = () => true
const onNote = ({ path }: Reviewed) => ({ ticket: path, targets: [HANDED] })
const onPoint =
  (more: object) =>
  ({ path }: Reviewed) => ({
    ...{ ticket: path, pointId: 'criterion:0', revision: 'r1', anchorKey: 'Eins', target: 'point', ...more }
  })
/** Der Stand des Prüfablaufs, wie `board.runbook` ihn nennt. */
const runbookVersion = ({ files }: Reviewed, environment: string) => {
  const [entry, content] = Object.entries(files).find(([path]) => path.endsWith('.json'))!
  return sha256OfText(JSON.stringify([environment, entry, sha256OfText(String(content))]))
}

/** Die Rücknahme einer Abnahme, die der Besitzer am abgelegten Ticket machte (workflow-board/82). */
const undoing = (gateOver: GateOver): OperationRow => ({
  files: 'rule',
  probe: () => ({
    ...{ stored: { [TICKET]: `---\nstage: verify\n---\n\n${TICKET_TEXT}` }, callers: GATE_CALLERS },
    async call(world, caller) {
      const { environment, files } = world
      const path = world.entry(TICKET)
      const parts = boardPartsAt(files, { environment, root: path.slice(0, path.indexOf('/bereich/')) })
      const services = servicesOf(boardServicesOver(parts), () => [environment], pathPlatform)
      try {
        const target = { caller: { kind: 'owner' } as const, environment }
        const read = await files.readText(environment, path)
        const accepted = await services.use('quickAcceptance', target, (quick) =>
          quick.accept(path, 'version' in read ? read.version : '', async () => true)
        )
        if (!('token' in accepted)) throw new Error(`Nicht abgenommen: ${accepted.reason}`)
        const kind = caller as (typeof GATE_CALLERS)[number]
        const { answer } = await gateOver(world, { services }).answer(
          'board.undo-quick-acceptance',
          { token: accepted.token },
          kind
        )
        // Der Besitzer nimmt seine eigene Änderung zurück: Das Token gilt noch, und übrig bleibt nur, was der andere tat.
        if ('reason' in answer) {
          const undone = await services.use('quickAcceptance', target, (quick) => quick.undo(accepted.token))
          if (!('ticket' in undone)) throw new Error(`Token verbraucht: ${undone.reason}`)
        }
        return answer
      } finally {
        services.dispose()
      }
    }
  })
})

/** Die Kopie eines Tickets in einem Feld, das sie schon zeigt (workflow-board/83); das Feld selbst ist nachgebaut. */
const showingCopy = (gateOver: GateOver): OperationRow =>
  onBoard(
    (world, more) =>
      gateOver(world, {
        ...more,
        ticketCopies: {
          field: () => ({
            included: true,
            copyOf: () => world.environment,
            begin: () => () => true,
            show: () => {},
            showAgain: () => {}
          })
        }
      }),
    'board.show-ticket-copy',
    (ticket) => ({ ticket, slot: 'p1' }),
    {},
    (answer) => ('value' in (answer as object) ? SECRET_NAME : answer)
  )

const askingAssistant = (gateOver: GateOver): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored: { [`.claude/skills/${SECRET_NAME}/SKILL.md`]: SECRET_TEXT },
    ...{ callers: GATE_CALLERS, situations: FIXED_PLACE },
    async call(world, caller) {
      const { runtime } = fakeAssistant(draftReply(SECRET_NAME))
      const services = servicesOf(boardServicesOver({ ...boardParts(world.files), assistant: runtime }))
      const kind = caller as (typeof GATE_CALLERS)[number]
      const { answer } = await gateOver(world, { services }).answer('workflows.ask-assistant', DRAFT_QUESTION, kind)
      if (!('value' in answer)) throw new Error(JSON.stringify(answer))
      const { changes } = answer.value as { changes: { unresolved: string[] }[] }
      return changes[0]!.unresolved.length === 0 ? SECRET_NAME : ''
    }
  })
})

/**
 * Eine Operation, die das Board einrichtet (workflow-board/81): Was sie schreibt, liegt unter `.minimap/`. `inputOf`
 * bekommt den Stand, den derselbe Aufrufer an der Konfiguration liest.
 */
const settingUp = (
  gateOver: GateOver,
  operation: string,
  stored: Readonly<Record<string, string>>,
  inputOf: (revision: string) => object
): OperationRow => ({
  files: 'rule',
  probe: () => ({
    ...{ stored, callers: GATE_CALLERS, situations: FIXED_PLACE },
    async call(world, caller) {
      const kind = caller as (typeof GATE_CALLERS)[number]
      const parts = boardParts(world.files)
      const services = servicesOf(boardServicesOver(parts))
      const files = agentView(world.files, { kind })
      const { revision } = await revisedConfig({ ...parts, files }, world.environment)
      const { answer } = await gateOver(world, { services }).answer(operation, inputOf(revision), kind)
      return answer
    }
  })
})
const ORDER = '.minimap/ticket-order.json'
const orderOf = (area: string) => JSON.stringify({ version: 1, tickets: [`${area}/01`] })
const TEMPLATE = `---\nname: ${SECRET_TEXT}\nentries: [ticket]\n---\n\n${SECRET_TEXT}\n`
const NEW_TEMPLATE = { name: 'Neu', description: '', entries: ['ticket'], defaults: [], prompt: 'Neu' }

/** Eine Änderung am abgelegten Ticket (workflow-board/72); es hat ein Kriterium und ist damit zu schließen. */
const changing = (gateOver: GateOver, verb: string, more: object): OperationRow =>
  onBoard(gateOver, `board.${verb}`, (ticket, revision) => ({ ticket, revision, ...more }), { [TICKET]: CLOSABLE })

/** Eine Änderung am abgelegten Feature (workflow-board/80), mit oder ohne `spec.md`. */
const onFeature = (gateOver: GateOver, verb: string, more: object, spec?: string): OperationRow =>
  onBoard(
    gateOver,
    `board.${verb}`,
    () => ({ feature: 'bereich', ...more }),
    spec === undefined ? {} : { '.scratch/bereich/spec.md': `${spec}\n${SECRET_TEXT}\n` }
  )

/** Der Import von Anforderungen, die im Datenordner liegen (workflow-board/84); geschrieben würde daneben. */
const REQUIREMENT = `anforderungen/${SECRET_NAME}.md`
const importing = (gateOver: GateOver, verb: string, more: object = {}): OperationRow => ({
  files: 'rule',
  probe: () => ({
    stored: { [REQUIREMENT]: `---\ntype: ${SECRET_NAME}\n---\n\n${SECRET_TEXT}\n` },
    callers: GATE_CALLERS,
    async call(world, caller) {
      const { environment, files } = world
      const parts = boardPartsAt(files, { environment, root: 'plan' })
      // Mit den Pfadregeln des Systems: Nach denen von Linux läge unter Windows jede Quelle draußen.
      const services = servicesOf(boardServicesOver({ ...parts, pathPlatform, markdownSource: nodeMarkdownSource }))
      const source = join(environment, dirname(world.entry(REQUIREMENT)))
      const kind = caller as (typeof GATE_CALLERS)[number]
      const { answer, gate } = gateOver(world, { services })
      const operation = `board.${verb}`
      const input = { source, ...more }
      if (verb !== 'run-import') return (await answer(operation, input, kind)).answer
      // Der Import endet von selbst; erst dann steht, was er schrieb.
      const by = { ...(kind === 'external' ? codex : ownAgent), environment }
      const stream = await gate.subscribe({ operation, caller: by, input })
      if ('reason' in stream) return stream
      const all: unknown[] = []
      for await (const element of stream) all.push(element)
      return all
    }
  })
})
const MAPPING = { fields: defaultImportFields, types: { [SECRET_NAME]: { level: 'feature' } }, statuses: {} }

export const boardRows = (gateOver: GateOver) =>
  ({
    'board.show': onBoard(gateOver, 'board.show', () => ({})),
    'board.create-ticket': onBoard(gateOver, 'board.create-ticket', () => ({
      ...{ feature: 'bereich', title: 'Neu', type: 'task', description: 'Neu' }
    })),
    'board.move-ticket': onBoard(gateOver, 'board.move-ticket', (ticket, revision) => ({
      ticket,
      revision,
      status: 'ready-for-human'
    })),
    'board.check-criterion': changing(gateOver, 'check-criterion', { index: 0, label: 'a', checked: true }),
    'board.remove-criterion': changing(gateOver, 'remove-criterion', { index: 0, label: 'a' }),
    'board.plan-criterion': changing(gateOver, 'plan-criterion', { index: 0, label: 'a', plan: null }),
    'board.add-criterion': changing(gateOver, 'add-criterion', { label: 'Neu' }),
    'board.resolve-ticket': changing(gateOver, 'resolve-ticket', {}),
    'board.reopen-ticket': changing(gateOver, 'reopen-ticket', {}),
    'board.archive-ticket': changing(gateOver, 'archive-ticket', {}),
    'board.restore-ticket': changing(gateOver, 'restore-ticket', {}),
    'board.add-reference': changing(gateOver, 'add-reference', { path: 'README.md' }),
    'board.remove-reference': changing(gateOver, 'remove-reference', { path: 'README.md' }),
    'board.link-session': changing(gateOver, 'link-session', { session: 's1' }),
    'board.unlink-session': changing(gateOver, 'unlink-session', { sessions: ['s1'] }),
    'board.set-status': { files: 'human' },
    'board.create-feature': onFeature(gateOver, 'create-feature', { feature: 'neu', title: 'Neu', description: '' }),
    'board.edit-feature': onFeature(gateOver, 'edit-feature', { revision: '', title: 'Neu', description: '' }),
    'board.assign-epic': onBoard(gateOver, 'board.assign-epic', () => ({
      ...{ epic: 'welt', features: [{ feature: 'bereich', revision: '' }] }
    })),
    'board.sunset-feature': onFeature(gateOver, 'sunset-feature', {}),
    'board.revive-feature': onFeature(gateOver, 'revive-feature', {}, '# A\n\n**Status:** sunset'),
    'board.link-feature-session': onFeature(gateOver, 'link-feature-session', { session: 's1' }),
    'board.unlink-feature-session': onFeature(
      ...([gateOver, 'unlink-feature-session', { sessions: ['s1'] }] as const),
      '---\nsessions: ["s1"]\n---\n\n# A'
    ),
    'board.set-review-history': { files: 'none', input: { enabled: true } },
    'board.save-config': settingUp(
      gateOver,
      'board.save-config',
      { '.minimap/workflow.json': JSON.stringify({ version: 1, root: SECRET_NAME }) },
      (revision) => ({ config: { ...workflowDefaults('de'), root: 'docs' }, revision })
    ),
    'board.ticket-order': settingUp(gateOver, 'board.ticket-order', { [ORDER]: orderOf(SECRET_NAME) }, () => ({})),
    'board.order-tickets': settingUp(gateOver, 'board.order-tickets', { [ORDER]: orderOf(SECRET_NAME) }, () => ({
      tickets: ['bereich/01'],
      revision: sha256OfText(orderOf(SECRET_NAME))
    })),
    'board.store-config-in-repo': settingUp(
      ...([gateOver, 'board.store-config-in-repo', { '.minimap/notiz.md': SECRET_TEXT }, () => ({})] as const)
    ),
    'board.save-template': settingUp(
      gateOver,
      'board.save-template',
      { '.minimap/templates/review.md': TEMPLATE },
      () => ({ id: 'neu', template: NEW_TEMPLATE })
    ),
    'board.delete-template': settingUp(
      gateOver,
      'board.delete-template',
      { '.minimap/templates/review.md': TEMPLATE },
      () => ({ id: 'review', revision: sha256OfText(TEMPLATE) })
    ),
    'board.seed-templates': settingUp(
      ...([gateOver, 'board.seed-templates', { '.minimap/templates/review.md': TEMPLATE }, () => ({})] as const)
    ),
    'board.save-local-template': { files: 'human' },
    'board.delete-local-template': { files: 'human' },
    'board.seed-local-templates': { files: 'human' },
    'board.open-import-source': importing(gateOver, 'open-import-source'),
    'board.survey-import': importing(gateOver, 'survey-import', { fields: defaultImportFields }),
    'board.preview-import': importing(gateOver, 'preview-import', { mapping: { ...MAPPING, types: {} } }),
    'board.run-import': importing(gateOver, 'run-import', { mapping: MAPPING }),
    'board.ticket-copy': onBoard(gateOver, 'board.ticket-copy', (ticket) => ({ ticket })),
    'board.show-ticket-copy': showingCopy(gateOver),
    // Ob es einen Skill gibt, sagt die Antwort nur über `unresolved`.
    'workflows.ask-assistant': askingAssistant(gateOver),
    'board.undo-quick-acceptance': undoing(gateOver),
    'board.report-bug': onReview(
      gateOver,
      'board.report-bug',
      ({ path, files }) => ({
        ...{ ticket: path, ticketRevision: sha256OfText(String(files[path])), requestId: LOG_ID, title: 'Neu' },
        ...{ pointId: 'p', pointTitle: 'Punkt', revision: 'r', anchorKey: 'a', actual: 'A', expected: '', steps: '' }
      }),
      ({ ticket }) => typeof ticket === 'string'
    ),
    'board.write-point-text': onReview(gateOver, 'board.write-point-text', onPoint({ text: 'Neu' }), written, NO_LINKS),
    // Durch einen Verweis führt kein Weg zum Ordner der Belege, gleich wohin er zeigt.
    'board.add-point-asset': onReview(
      ...([gateOver, 'board.add-point-asset', onPoint({ name: 'a.log', data: 'T0s=' }), written, NO_LINKS] as const)
    ),
    'board.remove-point-asset': onReview(
      gateOver,
      'board.remove-point-asset',
      onPoint({ id: LOG_ID }),
      written,
      NO_LINKS
    ),
    'board.choose-extra': { files: 'human' },
    'board.save-runbook': onReview(
      gateOver,
      'board.save-runbook',
      (ticket, environment) => ({ ticket: ticket.path, version: runbookVersion(ticket, environment), steps: [] }),
      written
    ),
    'board.begin-assignment': onReview(
      gateOver,
      'board.begin-assignment',
      ({ path, files }) => ({ ticket: path, revision: sha256OfText(String(files[path])) }),
      ({ recorded }) => recorded === true
    ),
    'board.begin-review-notes': onReview(...([gateOver, 'board.begin-review-notes', onNote, written] as const)),
    'board.correct-review-notes': onReview(...([gateOver, 'board.correct-review-notes', onNote, written] as const)),
    'board.add-review-note': { files: 'human' },
    'board.edit-review-note': { files: 'human' },
    'board.publish-review-note': { files: 'human' },
    'board.withdraw-objection': { files: 'human' },
    'board.remove-review-note': { files: 'human' },
    'board.hand-off-review-notes': { files: 'human' },
    'board.confirm-review-notes': { files: 'human' },
    'board.reopen-confirmed-notes': { files: 'human' },
    'board.decide-ticket': { files: 'human' },
    'board.quick-accept-ticket': { files: 'human' },
    'board.adopt-independent-review': { files: 'human' },
    'board.set-feature-autopilot': { files: 'human' },
    'board.set-feature-fastlane': { files: 'human' },
    'board.set-independent-review': { files: 'human' },
    'board.link-epic-session': { files: 'none', input: { epic: 'welt', session: 's1' } },
    'board.watch': onBoard(gateOver, 'board.watch', () => ({})),
    'board.watch-map': onBoard(gateOver, 'board.watch-map', () => ({ days: 30 })),
    'board.check-root': askedOnBoard(
      gateOver,
      'board.check-root',
      { [TICKET]: TICKET_TEXT },
      (world) => ({ root: world.entry(TICKET).slice(0, -`/issues/01-${SECRET_NAME}.md`.length) }),
      ({ problem }) => problem === null
    ),
    'board.ticket-image': askedOnBoard(
      gateOver,
      'board.ticket-image',
      { [TICKET]: TICKET_TEXT, [`.scratch/bereich/issues/assets/01-${SECRET_NAME}-1.gif`]: `GIF89a${SECRET_TEXT}` },
      (world) => ({ ticket: world.entry(TICKET), src: `assets/01-${SECRET_NAME}-1.gif` }),
      ({ mimeType }) => mimeType === 'image/gif'
    ),
    'board.plan-templates': askedOnBoard(
      gateOver,
      'board.plan-templates',
      { '.minimap/templates/review.md': SECRET_TEXT },
      () => ({ origin: 'repo' }),
      ({ entries }) => (entries as { reason?: string }[]).some(({ reason }) => reason === 'exists'),
      FIXED_PLACE
    ),
    'board.check-files': askedOnBoard(
      gateOver,
      'board.check-files',
      { [TICKET]: TICKET_TEXT },
      (world) => ({ paths: [world.entry(TICKET)] }),
      ({ files }) => (files as { exists: boolean }[]).some(({ exists }) => exists)
    ),
    'board.feature-plans': onBoard(gateOver, 'board.feature-plans', () => ({ feature: 'bereich' }), {
      [`.scratch/bereich/specs/${SECRET_NAME}.md`]: `# ${SECRET_TEXT}\n\n## Anforderungen\n\n- **A1** · muss · ${SECRET_TEXT}\n`
    }),
    'board.review-history': { files: 'none', input: {} },
    'board.point-evidence': onReview(gateOver, 'board.point-evidence'),
    // Durch einen Verweis führt kein Weg zu einem Beleg, gleich wohin er zeigt.
    'board.point-asset': onReview(
      gateOver,
      'board.point-asset',
      ({ path }) => ({ ticket: path, id: LOG_ID }),
      ({ data }) => typeof data === 'string',
      NO_LINKS
    ),
    'board.extra-choices': onReview(gateOver, 'board.extra-choices', ({ scope }) => scope),
    'board.return-history': onReview(gateOver, 'board.return-history'),
    'board.recheck-files': onReview(
      gateOver,
      'board.recheck-files',
      ({ path }) => ({ ticket: path, id: RETURN_ID, head: HEAD }),
      ({ files }) => files !== null
    ),
    'board.independent-review': onReview(
      gateOver,
      'board.independent-review',
      undefined,
      ({ state }) => state === 'running'
    ),
    'board.runbook': onReview(gateOver, 'board.runbook'),
    'board.review-notes': onReview(gateOver, 'board.review-notes'),
    'board.review-design': onReview(gateOver, 'board.review-design', undefined, ({ design }) => design !== null),
    'board.assignment': onReview(gateOver, 'board.assignment')
  }) satisfies Readonly<Record<string, OperationRow>>
