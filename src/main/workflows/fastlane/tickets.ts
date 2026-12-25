/**
 * Was die Fastlane dem Ticket-Autopiloten sagt (workflows/89): welche Session ruht und welches Ticket startet. Anhalten und
 * fortsetzen tut er selbst; hier entsteht nur die Antwort, aus demselben Stand wie für die Läufe der Workflows.
 */
import type { LaneForTickets, LaneTicket } from '../../ports/ticket-lane'
import type { Lane } from './lanes'
import { featureOfTicket, type createSurvey, type Member } from './survey'

/** So lange wartet ein Start höchstens darauf, dass eine neue Umgebung einmal durchgesehen ist. */
const UNKNOWN = 60_000

interface Standing {
  /** Die Fastlane, die jetzt hält; ohne Marke steht nicht fest, ob es eine ist. */
  first(): Lane | undefined
  /** Wer hält oder als Nächstes dran ist. */
  holder(): string | undefined
  /** Nach dem Start der App ist noch offen, wofür etwas angehalten ist. */
  starting(): boolean
  /** Wer als Nächstes dran ist, solange niemand hält. */
  next(): string | undefined
  /** Fastlanes, an denen es nicht weitergeht: Sie halten niemanden mehr auf. */
  stuck: ReadonlySet<string>
}

export function ticketTurns(survey: ReturnType<typeof createSurvey>, standing: Standing, now: () => number) {
  const isOn = (member: Member, one: LaneTicket, key: string | undefined) =>
    survey.worksOfTicket(member, one).some((work) => work.key === key)

  function turnOf(member: Member, one: LaneTicket): ReturnType<LaneForTickets['turnOf']> {
    if (!survey.knows(member, one)) return now() - member.since < UNKNOWN ? 'later' : 'free'
    const holder = standing.holder()
    if (isOn(member, one, holder ?? standing.next())) return 'first'
    if (holder !== undefined || standing.starting()) return 'later'
    const marked = survey.worksOfTicket(member, one).some((work) => work.marked && !standing.stuck.has(work.key))
    return marked ? 'later' : 'free'
  }

  function rests(member: Member, one: LaneTicket): boolean | undefined {
    if (!survey.knows(member, one)) return undefined
    const lane = standing.first()
    if (lane ? !lane.marked : standing.starting()) return undefined
    const holder = standing.holder()
    return holder !== undefined && !isOn(member, one, holder)
  }

  /** Die zuletzt gegebenen Antworten je Umgebung. */
  const told = new WeakMap<Member, string>()
  return {
    turnOf,
    rests,
    /** Ist eine Antwort anders als zuletzt, fragt der Ticket-Autopilot neu. */
    tell(): void {
      for (const member of survey.members()) {
        const { runs, ready } = member.work
        const answers = JSON.stringify([
          runs.map((run) => [run.ticket, rests(member, run)]),
          ready.map((one) => [one.ticket, turnOf(member, one)])
        ])
        if (told.get(member) === answers) continue
        told.set(member, answers)
        member.place.tickets?.touch()
      }
    },
    /** Für die Ansicht: das Ticket, an dem die Fastlane arbeitet, was für sie ruht und was starten könnte. */
    overview() {
      const entry = (member: Member, { ticket }: LaneTicket) => ({
        environment: member.place.environment,
        ticket,
        feature: featureOfTicket(ticket)
      })
      const all = survey.members().flatMap((member) => member.work.runs.map((run) => ({ member, run })))
      const holder = standing.holder()
      const lead = all.find(
        ({ member, run }) => holder !== undefined && run.standing === 'working' && isOn(member, run, holder)
      )
      return {
        fastlane: lead && entry(lead.member, lead.run),
        halted: survey.haltedTickets().map(({ member, run }) => entry(member, run)),
        waiting: survey
          .members()
          .flatMap((member) =>
            member.work.ready.map((one) => ({ one, member, first: turnOf(member, one) === 'first' }))
          )
          .toSorted((a, b) => Number(b.first) - Number(a.first))
          .map(({ member, one }) => entry(member, one))
      }
    }
  }
}
