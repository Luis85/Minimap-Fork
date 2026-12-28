/**
 * Die Zusagen aller Fenster für genau einen Abschaltversuch. Die erste Frage je Fenster bleibt bis zur
 * Annahme der Einstellung widerrufbar, auch während andere Fenster antworten oder speichern.
 */
import { app } from '../../../shared/contract/app'
import type { ConnectionScope, ScopeOf } from '../../page/connection-scope'
import { publish } from '../../page/publish'
import { QUESTION_TIMEOUT_MS, readyToAsk, type windowQuestions } from '../../page/window-question'
import type { WindowConnection } from '../../ports/connection'
import type { WindowRegistry } from '../../ports/window-registry'

interface Participant {
  page: WindowConnection
  scope: ConnectionScope
  first?: number
  reply?: 'waiting' | 'prepared' | 'plain'
}

type Questions = ReturnType<typeof windowQuestions<boolean | 'closed'>>

export function switchOffRound(
  plugin: string,
  sender: WindowConnection,
  registry: Pick<WindowRegistry, 'environmentPages'>,
  scopeOf: ScopeOf,
  questions: Questions,
  release: () => void
) {
  const owner = scopeOf(sender)
  const pages = registry.environmentPages()
  const roots = new Map(pages.map(({ page, environment }) => [page.id, environment?.path]))
  const members: Participant[] = pages
    .map(({ page }) => ({ page, scope: scopeOf(page) }))
    .sort((a, b) => Number(b.page.id === sender.id) - Number(a.page.id === sender.id))
  const scopes = new Set([owner, ...members.map(({ scope }) => scope)])
  let pending: { member: Participant; requestId: number } | undefined
  let permission: number | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let workConfirmed: (() => boolean) | undefined
  let marked = false
  let ended = false
  let cancelWork: (() => void) | undefined
  const stop = { dispose: () => end('abort') }

  function live({ page, scope }: Participant): boolean {
    return scope.alive && readyToAsk(page) && scopeOf(page) === scope
  }

  function current(): boolean {
    if (ended || !live({ page: sender, scope: owner }) || !members.every(live)) return false
    const now = registry.environmentPages()
    return (
      workConfirmed?.() !== false &&
      now.length === roots.size &&
      now.every(({ page, environment }) => roots.has(page.id) && roots.get(page.id) === environment?.path)
    )
  }

  function end(kind: 'abort' | 'finish'): void {
    if (ended) return
    ended = true
    clearTimeout(timer)
    for (const scope of scopes) scope.disown(stop)
    if (pending) questions.answer(pending.requestId, false, pending.member.page)
    cancelWork?.()
    for (const member of members) {
      const first = member.first
      if (first === undefined || member.reply === 'plain') continue
      try {
        if (live(member)) publish(member.page, app.pluginLeaving, { requestId: first, plugin, step: { kind, first } })
      } catch {
        // Ein unerreichbares Fenster darf die Freigabe der anderen nicht verhindern.
      }
    }
    release()
  }

  function mark(): void {
    if (marked) return
    if (members.some(({ reply }) => reply === 'plain') || ![...scopes].every((scope) => scope.alive))
      return end('abort')
    marked = true
    for (const scope of scopes) scope.own(stop)
  }

  function confirm(member: Participant, requestId: number, allowed: boolean, phase?: 'waiting' | 'prepared'): boolean {
    if (phase) mark()
    if (ended) return false
    if (phase === 'waiting' && !allowed) {
      member.reply = phase
      questions.acknowledged(requestId, member.page)
      return false
    }
    if (!allowed || (marked && phase !== 'prepared')) {
      end('abort')
      return false
    }
    member.reply = phase ?? 'plain'
    return true
  }

  function answer(
    requestId: number,
    allowed: boolean,
    from: WindowConnection,
    phase?: 'waiting' | 'prepared' | 'save-question'
  ): void {
    const member = members.find(({ page }) => page.id === from.id)
    if (!member || ended || !member.scope.alive || scopeOf(from) !== member.scope) return
    if (requestId === member.first && !allowed && !phase) return end('abort')
    if (pending?.requestId !== requestId || pending.member !== member) return
    // Nach einer langsamen Sicherung kann die Datei noch einmal nachfragen. Die vorige Quittung
    // gilt dafür nicht. Auch diese neue Quittung ersetzt keine Antwort.
    if (phase === 'save-question') {
      if (!allowed && member.first !== requestId && member.reply === 'prepared') questions.acknowledged(requestId, from)
      return
    }
    if (member.first === requestId) {
      if (!confirm(member, requestId, allowed, phase)) return
    } else if (phase) return
    pending = undefined
    questions.answer(requestId, allowed, from)
  }

  async function ask(member: Participant): Promise<boolean> {
    if (!live(member) || ended) return false
    const first = member.first
    const result = await questions.ask(
      member.page,
      scopeOf,
      (requestId) => {
        pending = { member, requestId }
        member.first ??= requestId
        const step = first === undefined ? { kind: 'ask' as const } : { kind: 'save' as const, first }
        publish(member.page, app.pluginLeaving, { requestId, plugin, step })
      },
      async () => false
    )
    pending = undefined
    // Ohne vorgemerkten Plan galt ein geschlossenes Fenster als erledigt. Sobald ein Fenster einen
    // Plan meldet, zählt nur die vollständige Runde mit denselben, noch lebenden Bereichen.
    if (!marked) return result !== false
    return result === true && member.reply === 'prepared' && current()
  }

  async function askAll(): Promise<boolean> {
    for (const member of members) if (!(await ask(member))) return false
    return true
  }

  async function prepare(work: () => Promise<false | (() => boolean)>): Promise<boolean | { round: number }> {
    try {
      if (!current()) return false
      if (!roots.has(sender.id)) owner.own(stop)
      if (!(await askAll())) return false
      if (members.length && !members.some((member) => member.reply)) return false
      const cancelled = new Promise<false>((resolve) => {
        cancelWork = () => resolve(false)
      })
      if (ended) return false
      const confirmed = await Promise.race([work(), cancelled])
      if (!confirmed || ended) return false
      if (!marked) return confirmed() && (members.length > 0 || current())
      // Vor dem ersten Speichern, nach jeder Antwort und unmittelbar vor der Übernahme erneut prüfen.
      workConfirmed = confirmed
      if (!current() || !(await askAll())) return false
      const round = members[0]?.first
      if (!round || !current()) return false
      permission = round
      timer = setTimeout(stop.dispose, QUESTION_TIMEOUT_MS)
      return { round }
    } finally {
      if (permission === undefined) end('abort')
    }
  }

  function take(round: number, from: WindowConnection): boolean {
    if (ended || permission === undefined || round !== permission || from.id !== sender.id) return false
    permission = undefined
    return true
  }

  return { prepare, answer, take, current, end }
}
