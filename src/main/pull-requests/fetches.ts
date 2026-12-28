/**
 * Abrufe bei der Plattform für alle Aufrufer einer Umgebung (git/14): Nur wenige laufen zugleich, und wer dasselbe fragt,
 * wartet auf denselben Abruf. Das Fenster wartet nie hinter Agenten: Sein Abruf kommt vor ihren, und ein Platz ist
 * immer für ihn da, gleich wie viele von ihnen laufen. Fragt es, worauf schon ein Agent wartet, rückt dieser Abruf mit vor.
 *
 * Geteilt wird, was die Plattform sagt. Was ein Aufrufer davon sehen darf, lässt erst danach jeder für sich weg.
 */
import { untilAborted } from '../../shared/util/until-aborted'

/** So viele Abrufe laufen je Umgebung zugleich; einer startet selbst mehrere Programme der Plattform. */
export const AT_ONCE = 4
/** So viele davon höchstens für andere als den Menschen. */
export const AT_ONCE_FOR_OTHERS = 3

export interface FetchCall {
  /** Nennt alles, wovon die Antwort abhängt: Zwei Abrufe mit demselben Schlüssel ergeben dasselbe. */
  key: string
  /** Der Mensch wartet darauf. */
  first: boolean
  signal: AbortSignal
  /** Das Repository, das er bei der Plattform fragt; mehrere Umgebungen können daran arbeiten. */
  repository?: string | undefined
}

interface Fetch {
  repository: string | undefined
  readers: Set<Pick<FetchCall, 'first'>>
  controller: AbortController
  answer: Promise<unknown>
  /** Beginnt den Abruf; er endet immer, auch mit einem Fehler. */
  start(): Promise<void>
}

/** Die Abrufe einer Umgebung: `open` nimmt noch Aufrufer auf, `running` belegt einen Platz, auch nach dem Abbruch. */
interface Line {
  open: Map<string, Fetch>
  running: Set<Fetch>
}

const isFirst = ({ readers }: Fetch): boolean => [...readers].some(({ first }) => first)

/** Dasselbe Repository, gleich wie es geschrieben ist: Die Plattformen unterscheiden Groß- und Kleinschreibung nicht. */
const plain = (repository: string | undefined): string | undefined => repository?.toLowerCase()

function createFetch(repository: string | undefined, work: (signal: AbortSignal) => Promise<unknown>): Fetch {
  const controller = new AbortController()
  let answered: (answer: unknown) => void
  const answer = new Promise<unknown>((resolve) => (answered = resolve))
  return {
    repository: plain(repository),
    readers: new Set(),
    controller,
    answer,
    start: () => work(controller.signal).then(answered!, () => answered(undefined))
  }
}

export function createFetches() {
  const lines = new Map<string, Line>()

  /**
   * Der nächste wartende Abruf, für den ein Platz frei ist. Verließ der Mensch geteilte Abrufe, können andere auch mehr
   * als alle Plätze halten; dann bekommt er einen zusätzlichen.
   */
  function next({ open, running }: Line): Fetch | undefined {
    const others = [...running].filter((fetch) => !isFirst(fetch)).length
    const room = Math.max(AT_ONCE, others + 1)
    if (running.size >= room) return undefined
    const waiting = [...open.values()].filter((fetch) => !running.has(fetch))
    return waiting.find(isFirst) ?? (others < AT_ONCE_FOR_OTHERS ? waiting[0] : undefined)
  }

  function close(line: Line, fetch: Fetch): void {
    for (const [key, one] of line.open) if (one === fetch) line.open.delete(key)
  }

  function advance(environment: string, line: Line): void {
    for (let fetch = next(line); fetch; fetch = next(line)) {
      const started = fetch
      line.running.add(started)
      void started.start().then(() => {
        line.running.delete(started)
        close(line, started)
        advance(environment, line)
      })
    }
    if (line.open.size === 0 && line.running.size === 0 && lines.get(environment) === line) lines.delete(environment)
  }

  return {
    /**
     * Die Antwort von `work`, sobald ein Platz frei ist, oder die eines gleichen Abrufs. `undefined` nach einem Fehler und
     * sobald `signal` endet, auch beim Warten; der Abruf selbst endet erst, wenn niemand mehr auf ihn wartet.
     */
    async run<T>(
      environment: string,
      { key, first, signal, repository }: FetchCall,
      work: (signal: AbortSignal) => Promise<T>
    ): Promise<T | undefined> {
      if (signal.aborted) return undefined
      const line: Line = lines.get(environment) ?? { open: new Map(), running: new Set() }
      lines.set(environment, line)
      const fetch = line.open.get(key) ?? createFetch(repository, work)
      line.open.set(key, fetch)
      const reader = { first }
      fetch.readers.add(reader)
      advance(environment, line)
      // Der Schlüssel steht für die Form der Antwort: Unter demselben fragt jeder mit demselben `work`.
      const answer = await untilAborted(fetch.answer as Promise<T>, signal, undefined)
      fetch.readers.delete(reader)
      if (fetch.readers.size === 0) {
        close(line, fetch)
        fetch.controller.abort()
      }
      advance(environment, line)
      return answer
    },
    /**
     * Bei der Plattform wurde geschrieben: Auf einen Abruf von davor wartet niemand Neues mehr, auch nicht in einer
     * anderen Umgebung am selben `repository`. Ohne Angabe gilt es nur für `environment`.
     */
    written(environment: string, repository?: string): void {
      const about = plain(repository)
      for (const [name, line] of lines)
        for (const fetch of line.running)
          if (name === environment || (about !== undefined && fetch.repository === about)) close(line, fetch)
    }
  }
}

export type Fetches = ReturnType<typeof createFetches>
