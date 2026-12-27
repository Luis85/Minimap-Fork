/** Dieselbe Kennung, derselbe Auftrag: Wer die Antwort verlor, fragt noch einmal und stößt nichts Neues an. */

/** So viele Aufträge behält der Rechner mit ihrem Ergebnis. */
const REMEMBERED = 100

export function answeredOnce<Input extends { request: string }, Result>(
  work: (input: Input, authorized: () => boolean) => Promise<Result>
) {
  const requests = new Map<string, Promise<Result>>()
  return (input: Input, authorized: () => boolean): Promise<Result> => {
    const known = requests.get(input.request)
    if (known) return known
    const done = work(input, authorized)
    requests.set(input.request, done)
    const [oldest] = requests.keys()
    if (requests.size > REMEMBERED && oldest !== undefined) requests.delete(oldest)
    return done
  }
}
