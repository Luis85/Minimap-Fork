/**
 * Eine Rückfrage vor dem Abschalten. Die erste Nummer bleibt bis zum Wirken beim Hauptprozess
 * widerrufbar. Ein fremder oder verspäteter Schritt erhält nie die Antworten einer anderen Frage.
 */
import { api } from '../app/api'
import type { PreparedLeave } from './leaving'

export interface SwitchQuestion {
  readonly signal: AbortSignal
  current(): boolean
  asking(): void
  revoke(): void
  decide(plan: PreparedLeave): Promise<boolean>
}

type Ask = (plugin: string, question: SwitchQuestion) => Promise<boolean>
type WatchReady = (ready: () => boolean, changed: (valid: boolean) => void) => () => void
type Listen = Parameters<typeof api.app.onPluginLeaving>[0]

/** Mehrere Fenster können den Schalter gleichzeitig betätigen. Pro Fenster bleibt nur eine Runde offen. */
export function listenForSwitchOff(ask: Ask, watchReady: WatchReady): () => void {
  let active: ReturnType<typeof begin> | undefined
  const pending = new Set<() => void>()
  const answer = (requestId: number, allowed: boolean) => api.app.answerPluginLeaving({ requestId, allowed })

  function begin(plugin: string, first: number, marked: boolean) {
    const prompts = new AbortController()
    let open = true
    let waiting: number | undefined
    let saving: number | undefined
    let plan: PreparedLeave | undefined
    let stop: (() => void) | undefined
    let release: ((allowed: boolean) => void) | undefined

    function end(finish: boolean) {
      if (!open) return
      stop?.()
      pending.delete(revoke)
      if (active?.first === first) active = undefined
      // Noch während der Zustimmung prüfen. Erst danach endet die Gültigkeit dieser Runde.
      let accepted = false
      try {
        accepted = finish && !!plan?.finish()
      } finally {
        open = false
        prompts.abort()
        release?.(accepted)
      }
    }

    function revoke() {
      if (!open) return
      end(false)
      answer(first, false)
    }

    async function save(requestId: number) {
      if (!plan || saving !== undefined || requestId === first) return answer(requestId, false)
      saving = requestId
      try {
        const saved = await plan.save()
        if (!open) return
        if (!saved || !plan.ready()) {
          end(false)
          return answer(requestId, false)
        }
        // Auch beim Warten auf andere Fenster oder die Übernahme der Einstellung zählt eine neue Eingabe.
        stop = watchReady(plan.ready, (valid) => {
          if (!valid) revoke()
        })
        answer(requestId, true)
      } catch {
        revoke()
      }
    }

    const question: SwitchQuestion = {
      signal: prompts.signal,
      current: () => open,
      revoke,
      asking() {
        const requestId = saving ?? first
        if (!marked || !open || waiting === requestId || (plan && saving === undefined)) return
        waiting = requestId
        api.app.answerPluginLeaving({
          requestId,
          allowed: false,
          phase: saving === undefined ? 'waiting' : 'save-question'
        })
      },
      async decide(prepared) {
        if (!open) return false
        if (!marked) return (await prepared.save()) && open && prepared.finish()
        plan = prepared
        const finished = new Promise<boolean>((resolve) => (release = resolve))
        api.app.answerPluginLeaving({ requestId: first, allowed: true, phase: 'prepared' })
        return finished
      }
    }
    pending.add(revoke)
    return {
      plugin,
      first,
      save,
      end,
      start() {
        void ask(plugin, question).then((allowed) => {
          if (!open) return
          end(false)
          answer(first, allowed)
        }, revoke)
      }
    }
  }

  const receive: Listen = ({ plugin, requestId, step }) => {
    if (!step || step.kind === 'ask') {
      if (active) return answer(requestId, false)
      const next = begin(plugin, requestId, !!step)
      if (step) active = next
      next.start()
      return
    }
    const round = active
    if (!round || round.first !== step.first || round.plugin !== plugin) {
      if (step.kind === 'save') answer(requestId, false)
      return
    }
    if (step.kind === 'save') void round.save(requestId)
    else if (requestId === step.first) round.end(step.kind === 'finish')
  }

  const off = api.app.onPluginLeaving(receive)
  return () => {
    off()
    for (const revoke of pending) revoke()
  }
}
